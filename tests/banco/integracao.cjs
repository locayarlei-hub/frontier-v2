const assert = require('node:assert/strict');

module.exports = async function testar({ abrir, origem }) {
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
