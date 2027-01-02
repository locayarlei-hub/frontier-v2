import { resolve } from 'node:path';
import { Readable } from 'node:stream';
import { spec } from 'node:test/reporters';

// Na execução completa, uma pendência ou um grupo ausente também impede a publicação.
const minimos = new Map([
  ['scripts/dev.test.mjs', 2],
  ['tests/acessibilidade.test.mjs', 7],
  ['tests/calculos.test.mjs', 11],
  ['tests/financas.test.cjs', 60],
  ['tests/modulos.test.mjs', 19],
  ['tests/painel-dividas.test.mjs', 7],
  ['tests/painel-financas.test.mjs', 6],
  ['tests/pwa.test.mjs', 3],
  ['tests/publicacao.test.mjs', 5],
  ['tests/push.test.mjs', 9],
  ['tests/senhas.test.mjs', 8],
  ['tests/skills.test.mjs', 2],
  ['tests/visao-geral.test.mjs', 5],
]);

export default async function* relatorio(eventos) {
  yield* conferir(eventos, minimos);
}

export async function* conferir(eventos, limites) {
  const aprovados = new Map();
  let total;
  async function* acompanhar() {
    for await (const evento of eventos) {
      if (evento.type === 'test:summary') {
        const { file, counts } = evento.data;
        if (file) aprovados.set(file, counts.passed);
        else total = counts;
      }
      yield evento;
    }
  }
  yield* Readable.from(acompanhar()).compose(new spec());
  if (!total || total.tests !== total.passed || total.skipped || total.todo || total.cancelled) {
    process.exitCode = 1;
    yield 'Verificação incompleta. Confira falhas, cancelamentos e pendências.\n';
  }
  for (const [arquivo, minimo] of limites) {
    if ((aprovados.get(resolve(arquivo)) ?? 0) < minimo) {
      process.exitCode = 1;
      yield `A suíte exige pelo menos ${minimo} aprovações em ${arquivo}.\n`;
    }
  }
}
