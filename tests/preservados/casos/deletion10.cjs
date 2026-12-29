module.exports = async function ({
  useReserve,
  db,
  tally,
  fail,
  del,
  ep,
  assertUnchanged,
  assert,
  get,
  writes,
  reopen,
  log,
}) {
  const spent = await useReserve();
  const before = await db(),
    totals = await tally();
  await fail({ op: 'delete', noop: true, error: null });
  await del(spent.id);
  await ep(/excluir/);
  await assertUnchanged(before, totals);
  await fail({ op: 'delete', after: true });
  await del(spent.id);
  await ep(/Sem confirmação/);
  assert.equal((await get('finance')).length, 2);
  await del(spent.id);
  assert.equal((await writes()).length, 1);
  await reopen();
  assert.equal((await tally())[1], 'R$ 800,00');
  log('Exclusão sem linhas afetadas ou sem resposta não informou sucesso indevido');
};
