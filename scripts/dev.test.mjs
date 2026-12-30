import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import { criarServidor } from './dev.mjs';
import abrirChromium from './playwright.cjs';

async function iniciar(t) {
  const servidor = criarServidor();
  servidor.listen(0, '127.0.0.1');
  await once(servidor, 'listening');
  t.after(() => servidor.close());
  return `http://127.0.0.1:${servidor.address().port}`;
}

test('a demonstração só serve o site e substitui a configuração em memória', async (t) => {
  const origem = await iniciar(t);
  for (const caminho of ['/', '/index.html']) {
    const pagina = await fetch(origem + caminho);
    assert.equal(pagina.status, 200);
    assert.match(pagina.headers.get('content-security-policy'), /connect-src 'self'/);
    assert.doesNotMatch(await pagina.text(), /cdn\.jsdelivr\.net|supabase\.co/);
  }
  const config = await fetch(origem + '/js/config.js?v=1.5.4');
  assert.equal(config.status, 200);
  assert.equal(config.headers.get('cache-control'), 'no-store');
  assert.doesNotMatch(await config.text(), /https?:\/\//);
  for (const caminho of [
    '/.git/config',
    '/.agents/SHA256SUMS',
    '/.agents/skills/grill-me/SKILL.md',
    '/.agents/skills/ai-seo/scripts/check-ai-crawlers.mjs',
    '/.agents/skills/video-lens/template.html',
    '/.agents/skills/video-use/static/video-use-banner.png',
    '/package.json',
    '/supabase/schema.sql',
    '/node_modules/playwright/package.json',
  ]) {
    assert.equal((await fetch(origem + caminho)).status, 404, caminho);
  }
});

test('o navegador abre a demonstração sem contatar o Supabase', async (t) => {
  const origem = await iniciar(t);
  const browser = await abrirChromium();
  t.after(() => browser.close());
  const pagina = await browser.newPage();
  const falhas = [];
  pagina.on('pageerror', (erro) => falhas.push(erro.message));
  pagina.on('response', (resposta) => {
    if (resposta.status() >= 400) falhas.push(resposta.url());
  });
  await pagina.route('**/*', (rota) => {
    const url = new URL(rota.request().url());
    if (url.origin === origem) return rota.continue();
    falhas.push(url.origin);
    return rota.abort();
  });
  await pagina.goto(origem);
  assert.match(await pagina.innerText('#backendModeLabel'), /Modo demonstração local/);
  assert.equal(await pagina.evaluate(() => globalThis.FrontierBackend.mode), 'local');
  assert.deepEqual(await pagina.evaluate(() => globalThis.FRONTIER_CONFIG), {
    SUPABASE_URL: '',
    SUPABASE_ANON_KEY: '',
    VAPID_PUBLIC_KEY: '',
  });
  assert.deepEqual(falhas, []);
});
