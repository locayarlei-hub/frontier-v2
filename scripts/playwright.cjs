const path = require('node:path');
const { spawnSync } = require('node:child_process');

// Instalação e testes compartilham o mesmo cache local, também no Windows.
process.env.PLAYWRIGHT_BROWSERS_PATH ||= path.resolve(__dirname, '../.playwright');

if (require.main === module) {
  const pasta = path.dirname(require.resolve('playwright/package.json'));
  const cli = path.join(pasta, require('playwright/package.json').bin.playwright);
  const resultado = spawnSync(process.execPath, [cli, 'install', 'chromium', '--only-shell'], {
    stdio: 'inherit',
  });
  if (resultado.error) throw resultado.error;
  process.exitCode = resultado.status ?? 1;
} else {
  const { chromium } = require('playwright');
  module.exports = async function abrirChromium() {
    const executablePath = process.env.CHROMIUM_PATH || undefined;
    try {
      return await chromium.launch({
        executablePath,
        headless: true,
        args: ['--disable-dev-shm-usage'],
      });
    } catch (erro) {
      // A sugestão genérica do Playwright instalaria o navegador fora do projeto.
      if (!/executable doesn't exist/i.test(erro.message)) throw erro;
      const dica = executablePath
        ? 'Confira CHROMIUM_PATH ou remova essa variável e rode npm run browser:install.'
        : 'Rode npm run browser:install na raiz do projeto e repita o teste.';
      throw new Error(`Chromium não encontrado. ${dica}`, { cause: erro });
    }
  };
}
