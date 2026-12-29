const { suite, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { readdirSync } = require('node:fs');
const path = require('node:path');
const abrirChromium = require('../scripts/playwright.cjs');
const executar = require('./preservados/ambiente.cjs');
const plano = require('./preservados/plano.json');

// Falhe antes de executar se algum roteiro sair do plano ou for duplicado.
const arquivos = readdirSync(path.join(__dirname, 'preservados/casos')).filter((f) =>
  f.endsWith('.cjs'),
);
assert.deepEqual(plano.map((c) => c.nome + '.cjs').sort(), arquivos.sort());
assert.equal(plano.length, 41);
assert.equal(plano.filter((c) => c.celular).length, 19);
const [nome, modo] = process.argv.slice(2);
const casos = plano.filter((c) => !nome || c.nome === nome);
if (!casos.length || (modo && modo !== 'mobile') || process.argv.length > 4) {
  throw new Error('Use npm run test:financas -- [nome do caso] [mobile]');
}

suite('Finanças e dívidas', { concurrency: 3 }, () => {
  let browser;
  before(async () => {
    browser = await abrirChromium();
    console.log(
      'Chromium',
      browser.version(),
      process.env.CHROMIUM_PATH ? '(CHROMIUM_PATH)' : '(Playwright)',
    );
  });
  after(async () => {
    await browser?.close();
  });
  for (const caso of casos) {
    const telas = modo ? [true] : !nome && caso.celular ? [false, true] : [false];
    for (const mobile of telas) {
      const id = [
        caso.nome,
        mobile ? 'mobile' : 'desktop',
        caso.simulado ? 'Supabase simulado' : 'local',
      ].join(' ');
      test(id, { timeout: 90000 }, async (t) => executar(browser, caso, mobile, t));
    }
  }
});
