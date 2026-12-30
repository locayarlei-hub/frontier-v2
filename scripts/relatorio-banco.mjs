import { conferir } from './relatorio.mjs';

export default async function* relatorioBanco(eventos) {
  yield* conferir(eventos, [
    ['tests/banco/banco.test.mjs', 11],
    ['tests/banco/separacao.test.mjs', 8],
  ]);
}
