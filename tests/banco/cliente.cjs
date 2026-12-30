// Executado dentro do contêiner Node sem acesso externo. O PostgREST substitui
// o gateway do Supabase e valida tokens efêmeros para as duas identidades fictícias.
const assert = require('node:assert/strict');
const { createHmac } = require('node:crypto');
const { setTimeout: aguardar } = require('node:timers/promises');
const { runInNewContext } = require('node:vm');

const origem = 'http://127.0.0.1:3000';
function sessao(sub) {
  const codificar = (objeto) => Buffer.from(JSON.stringify(objeto)).toString('base64url');
  const cabecalho = codificar({ alg: 'HS256', typ: 'JWT' });
  const corpo = codificar({ sub, role: 'authenticated', exp: Math.floor(Date.now() / 1000) + 300 });
  const dados = cabecalho + '.' + corpo;
  return (
    dados + '.' + createHmac('sha256', process.env.CHAVE_DE_TESTE).update(dados).digest('base64url')
  );
}

module.exports = async function preparar(sdk, codigo) {
  for (let tentativa = 0; ; tentativa++) {
    const resposta = await fetch(origem + '/').catch(() => null);
    if (resposta?.ok) break;
    if (tentativa >= 40) throw Error('PostgREST indisponível');
    await aguardar(250);
  }
  function abrir(id) {
    const token = sessao(id);
    const window = {
      FRONTIER_CONFIG: { SUPABASE_URL: origem, SUPABASE_ANON_KEY: 'teste' },
      supabase: {
        createClient: (url, chave) =>
          sdk.createClient(url, chave, {
            accessToken: async () => token,
            global: {
              fetch: (recurso, opcoes) => {
                const destino = new URL(recurso);
                assert.equal(destino.origin, origem);
                assert.ok(destino.pathname.startsWith('/rest/v1/'));
                destino.pathname = destino.pathname.slice('/rest/v1'.length);
                return fetch(destino, opcoes);
              },
            },
          }),
      },
    };
    runInNewContext(codigo, { window });
    assert.equal(window.FrontierBackend.mode, 'supabase');
    return window.FrontierBackend;
  }
  return { abrir, origem };
};
