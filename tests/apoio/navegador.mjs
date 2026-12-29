import assert from 'node:assert/strict';
import { once } from 'node:events';
import { criarServidor } from '../../scripts/dev.mjs';
import abrirChromium from '../../scripts/playwright.cjs';

export async function iniciar(t, opcoes) {
  const servidor = criarServidor(opcoes);
  servidor.listen(0, '127.0.0.1');
  await once(servidor, 'listening');
  t.after(() => servidor.close());
  const browser = await abrirChromium();
  t.after(() => browser.close());
  return { browser, servidor, origem: `http://127.0.0.1:${servidor.address().port}` };
}

// Uma conta, cache e armazenamento novos por teste. Nenhuma chave da instalação.
export async function abrir(t, { browser, origem }, { celular = false, cadastrar = true } = {}) {
  const contexto = await browser.newContext({
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    ...(celular ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : {}),
  });
  t.after(() => contexto.close());
  const falhas = [];
  contexto.on('weberror', (evento) => falhas.push(evento.error().message));
  await contexto.route('**/*', (rota) => {
    const url = new URL(rota.request().url());
    if (url.origin === origem) return rota.continue();
    falhas.push('Origem externa ' + url.origin);
    return rota.abort();
  });
  t.after(() => assert.deepEqual(falhas, []));
  const p = await contexto.newPage();
  p.setDefaultTimeout(7000);
  await p.clock.setFixedTime(new Date('2026-05-20T12:00:00Z'));
  await p.goto(origem);
  assert.equal(await p.evaluate(() => globalThis.FrontierBackend.mode), 'local');
  assert.equal(await p.evaluate(() => globalThis.FRONTIER_CONFIG.SUPABASE_URL), '');
  if (cadastrar) await criarConta(p);
  return p;
}

export async function preencher(p, campos) {
  for (const [id, valor] of Object.entries(campos)) await p.fill('#' + id, valor);
}
export async function criarConta(p, email = 'ana@frontier.test', confirmacao = 'exemplo123') {
  await p.click('[data-auth-tab="register"]');
  await preencher(p, {
    registerName: 'Ana',
    registerEmail: email,
    registerPassword: 'exemplo123',
    registerPassword2: confirmacao,
  });
  await p.click('#registerForm [type=submit]');
  if (confirmacao === 'exemplo123') await p.waitForSelector('#appShell');
}
export async function recarregar(p) {
  await p.reload();
  await p.waitForSelector('#appShell');
  assert.equal(await p.evaluate(() => globalThis.FrontierBackend.mode), 'local');
}
export async function aba(p, id) {
  const controle = p
    .locator(`[data-page="${id}"]:visible, [data-mobile-page="${id}"]:visible`)
    .first();
  await controle.click();
  await p.waitForSelector('#' + id + '.active');
}
export async function dados(p) {
  return p.evaluate(async () => {
    const api = globalThis.FrontierBackend;
    return api.loadState(await api.getCurrentUser());
  });
}
