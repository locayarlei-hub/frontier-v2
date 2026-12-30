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

module.exports = async function testar(sdk, codigo) {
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
  const ana = { id: '11111111-1111-4111-8111-111111111111' };
  const bia = { id: '22222222-2222-4222-8222-222222222222' };
  const a = abrir(ana.id),
    b = abrir(bia.id);
  const visitante = await fetch(origem + '/profiles?select=*');
  assert.equal(visitante.status, 200);
  assert.deepEqual(await visitante.json(), []);
  for (const [api, pessoa] of [
    [a, ana],
    [b, bia],
  ]) {
    const perfil = await api.client.from('profiles').select('*');
    assert.ifError(perfil.error);
    assert.deepEqual(
      perfil.data.map((p) => p.id),
      [pessoa.id],
    );
    const estado = await api.loadState(pessoa);
    assert.equal(Object.keys(estado).length, 14);
    for (const linhas of Object.values(estado)) {
      assert.equal(linhas.length, 1);
      assert.ok(linhas[0].id.endsWith(pessoa.id));
      assert.equal(linhas[0].amount, 123.45);
    }
  }
  const divida = { id: 'd1', balance: 250 };
  await a.upsertEntity(ana, 'debts', divida);
  await a.upsertEntity(ana, 'debts', { ...divida, balance: 200 });
  assert.equal((await a.loadState(ana)).debts.find((d) => d.id === divida.id).balance, 200);
  assert.equal((await b.loadState(bia)).debts.length, 1);
  const serie = [
    { id: 'parcela1', amount: 33.34 },
    { id: 'parcela2', amount: 33.33 },
  ];
  await a.writeFinancialRows(ana, 'finance_entries', serie);
  await assert.rejects(b.writeFinancialRows(bia, 'finance_entries', [{ id: 'outra' }, serie[0]]), {
    code: '42501',
  });
  assert.equal((await b.loadState(bia)).finance.length, 1);
  assert.equal((await a.loadState(ana)).finance.length, 3);
  await a.writeFinancialRows(ana, 'finance_entries', [], serie[1]);
  const salvas = (await a.loadState(ana)).finance;
  assert.equal(salvas.length, 2);
  assert.equal(salvas.find((f) => f.id === 'parcela1').amount, 33.34);
  const dispositivo = { endpoint: 'https://push.example.invalid/dispositivo' };
  await a.savePushSubscription(ana, dispositivo);
  await a.savePushSubscription(ana, dispositivo);
  const assinaturas = async (api) => {
    const { data, error } = await api.client
      .from('push_subscriptions')
      .select('endpoint')
      .eq('endpoint', dispositivo.endpoint);
    assert.ifError(error);
    return data.length;
  };
  assert.equal(await assinaturas(a), 1);
  assert.equal(await assinaturas(b), 0);
  await a.removePushSubscription(ana, dispositivo.endpoint);
  assert.equal(await assinaturas(a), 0);
  console.log('integração confirmada');
};
