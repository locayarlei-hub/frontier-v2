// Executado no Node isolado junto do PostgREST e da cópia restaurada.
const assert = require('node:assert/strict');

module.exports = async function conferir({ abrir, origem }, { novo, antigo, controle, tabelas }) {
  const pessoa = { id: novo };
  const api = abrir(novo);
  // Cada sessão usa outra VM. Normalize os protótipos antes da comparação estrita.
  const estado = structuredClone(await api.loadState(pessoa));
  const perfil = await api.client.from('profiles').select('id,display_name').single();
  assert.ifError(perfil.error);
  assert.equal(perfil.data.id, novo);
  assert.equal(perfil.data.display_name, "Lia D'Água");
  assert.equal(estado.debts.length, 0);

  for (const t of [...tabelas, 'profiles', 'debts']) {
    const res = await fetch(origem + '/' + t + '?select=id');
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), []);
  }
  // Mesmo com uma sessão simulada no destino, o identificador antigo não é titular.
  for (const id of [antigo, controle]) {
    const outro = abrir(id);
    const alheio = await outro.loadState({ id });
    assert.equal(Object.keys(alheio).length, 14);
    assert.equal(Object.values(alheio).flat().length, 0);
    await assert.rejects(outro.upsertEntity(pessoa, 'notes', { id: 'nota1', title: 'Alterada' }), {
      code: '42501',
    });
  }

  // As gravações de prova ficam apenas na cópia restaurada.
  await api.upsertEntity(pessoa, 'debts', { id: 'teste', balance: 123.45 });
  const recarga = structuredClone(await abrir(novo).loadState(pessoa));
  assert.equal(recarga.debts.length, 1);
  assert.equal(recarga.debts[0].balance, 123.45);
  assert.equal((await abrir(controle).loadState({ id: controle })).debts.length, 0);
  const porId = (a, b) => a.id.localeCompare(b.id);
  for (const [nome, itens] of Object.entries(estado)) {
    if (nome !== 'debts') assert.deepEqual(recarga[nome].sort(porId), itens.sort(porId));
  }
  console.log(JSON.stringify(estado));
};
