// Mantém o atalho histórico "npm test -- main08 mobile".
if (process.argv.length > 2) {
  require('../financas.test.cjs');
} else {
  const { spawnSync } = require('node:child_process');
  const resultado = spawnSync(
    process.execPath,
    [
      '--test',
      '--test-concurrency=1',
      '--test-reporter=./scripts/relatorio.mjs',
      'scripts/dev.test.mjs',
      'tests/*.test.*',
    ],
    { stdio: 'inherit', cwd: require('node:path').resolve(__dirname, '../..') },
  );
  if (resultado.error) throw resultado.error;
  process.exitCode = resultado.status ?? 1;
}
