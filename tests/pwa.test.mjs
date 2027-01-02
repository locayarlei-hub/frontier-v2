import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { abrir, iniciar, aba, recarregar } from './apoio/navegador.mjs';

const arquivo = (nome) => readFile(new URL('../' + nome, import.meta.url), 'utf8');
const versao = (await arquivo('VERSION.txt')).trim();
const cache = 'frontier-v' + versao;
const worker = await arquivo('service-worker.js');

async function aguardarControle(p) {
  await p.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated');
}

test(
  'PWA · instala o Service Worker e guarda os recursos do manifesto, sem configuração real',
  { timeout: 30000 },
  async (t) => {
    const site = await iniciar(t, { lerServiceWorker: () => worker });
    const p = await abrir(t, site);
    await aguardarControle(p);
    const resultado = await p.evaluate(async (nome) => {
      const { caches, document, location } = globalThis;
      const nomes = await caches.keys();
      const recursos = await (await caches.open(nome)).keys();
      const manifesto = await (
        await fetch(document.querySelector('link[rel=manifest]').href)
      ).json();
      const urls = [
        manifesto.start_url,
        './css/fonts/Lora-Bold.woff2',
        './css/fonts/WorkSans-Regular.woff2',
        './css/fonts/WorkSans-Bold.woff2',
        './index.html',
        './manifest.webmanifest',
        ...manifesto.icons.map((i) => i.src),
        ...[...document.querySelectorAll('script[src],link[rel=stylesheet]')].map(
          (e) => e.src || e.href,
        ),
      ];
      return {
        nomes,
        display: manifesto.display,
        esperadas: urls.map((url) => new URL(url, location.href).href),
        salvas: recursos.map((r) => r.url),
      };
    }, cache);
    assert.equal(resultado.display, 'standalone');
    assert.deepEqual(resultado.nomes, [cache]);
    const config = resultado.esperadas.find((url) => url.includes('/js/config.js'));
    assert.ok(config);
    assert.ok(!resultado.salvas.some((url) => url.includes('/js/config.js')));
    for (const url of resultado.esperadas.filter((u) => u !== config))
      assert.ok(resultado.salvas.includes(url), url);
  },
);

test(
  'PWA · abre a demonstração e lê uma nota sem rede e sem servidor',
  { timeout: 30000 },
  async (t) => {
    const site = await iniciar(t, { lerServiceWorker: () => worker });
    const p = await abrir(t, site);
    await aguardarControle(p);
    await aba(p, 'notes');
    await p.click('#notes [onclick*="newNote"]');
    await p.fill('#noteTitle', 'Caderno sem rede');
    await p.getByText('Salvo automaticamente', { exact: true }).waitFor();
    await p.context().setOffline(true);
    await new Promise((resolve) => site.servidor.close(resolve));
    const resposta = await p.reload({ waitUntil: 'domcontentloaded' });
    assert.ok(resposta.fromServiceWorker());
    // O arquivo de configuração exige rede. A falha da requisição comprova o isolamento.
    assert.equal(
      await p.evaluate(async () => {
        try {
          await fetch('/js/config.js', { cache: 'no-store' });
          return true;
        } catch {
          return false;
        }
      }),
      false,
    );
    await p.waitForSelector('#appShell');
    assert.equal(await p.evaluate(() => globalThis.FrontierBackend.mode), 'local');
    await aba(p, 'dashboard');
    await p.waitForSelector('#dashboardContent');
    const fontes = await p.evaluate(async () => {
      await globalThis.document.fonts.ready;
      return [...globalThis.document.fonts]
        .filter((f) => f.status === 'loaded')
        .map((f) => f.family.replaceAll('"', '') + '/' + f.weight)
        .sort();
    });
    assert.deepEqual(fontes, ['Lora/700', 'Work Sans/400', 'Work Sans/700']);
    await aba(p, 'notes');
    await p.locator('#notesList .note-list-item').filter({ hasText: 'Caderno sem rede' }).click();
    assert.equal(await p.inputValue('#noteTitle'), 'Caderno sem rede');
  },
);

test(
  'PWA · atualização troca o cache antigo e preserva a sessão local',
  { timeout: 30000 },
  async (t) => {
    // Simula uma versão anterior apenas na primeira instalação da origem descartável.
    const antigo = 'frontier-v0-teste';
    let servido = worker.replace(cache, antigo);
    assert.notEqual(servido, worker);
    const site = await iniciar(t, { lerServiceWorker: () => servido });
    const p = await abrir(t, site);
    await aguardarControle(p);
    assert.deepEqual(await p.evaluate(() => globalThis.caches.keys()), [antigo]);
    servido = worker;
    await p.evaluate(async () => {
      const registro = await navigator.serviceWorker.ready;
      globalThis.anterior = navigator.serviceWorker.controller;
      await registro.update();
    });
    await p.waitForFunction(() => navigator.serviceWorker.controller !== globalThis.anterior);
    await aguardarControle(p);
    assert.deepEqual(await p.evaluate(() => globalThis.caches.keys()), [cache]);
    await recarregar(p);
    assert.equal(await p.textContent('#sideUserEmail'), 'ana@frontier.test');
  },
);
