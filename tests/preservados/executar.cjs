const abrirChromium = require('../../scripts/playwright.cjs');
const plano = require('./plano.json');
const executar = require('./ambiente.cjs');

async function main() {
  const [nome, modo] = process.argv.slice(2);
  const casos = plano.filter((caso) => !nome || caso.nome === nome);
  if (!casos.length || (modo && modo !== 'mobile') || process.argv.length > 4) {
    throw new Error('Use npm test -- [nome do caso] [mobile]');
  }
  const pendentes = [];
  for (const caso of casos) {
    if (!modo) pendentes.push([caso, false]);
    if (modo || (!nome && caso.celular)) pendentes.push([caso, true]);
  }
  const total = pendentes.length;
  const falhas = [];
  const browser = await abrirChromium();
  console.log(
    'Chromium',
    browser.version(),
    process.env.CHROMIUM_PATH ? '(CHROMIUM_PATH)' : '(Playwright)',
  );
  async function proximo() {
    while (pendentes.length) {
      const [caso, mobile] = pendentes.shift();
      const id = caso.nome + (mobile ? ' mobile' : ' desktop');
      try {
        await executar(browser, caso, mobile);
        console.log('OK', id);
      } catch (error) {
        falhas.push(id);
        console.error('FALHA', id, error);
      }
    }
  }
  try {
    await Promise.all([proximo(), proximo(), proximo()]);
  } finally {
    await browser.close();
  }
  console.log(`${total - falhas.length}/${total} execuções aprovadas.`);
  if (falhas.length) {
    console.error('Rever', falhas);
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error.stack ?? error);
  process.exitCode = 1;
});
