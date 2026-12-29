module.exports = async function ({
  useReserve,
  change,
  assert,
  entry,
  tally,
  snapshot,
  advance,
  protegerSaldo,
  log,
  del,
  confirmEntry,
  reopen,
}) {
  const paid = await useReserve({ fAmount: '800' });
  await change(paid.id, { fDate: '2026-05-25' });
  assert.equal((await entry(paid.id)).status, 'planned');
  assert.equal((await tally())[1], 'R$ 800,00');
  const paid2 = await useReserve({ fAmount: '800' });
  const before = await snapshot();
  await advance();
  assert.deepEqual(await snapshot(), before);
  assert.equal((await entry(paid.id)).status, 'planned');
  await protegerSaldo(paid.id);
  assert.deepEqual(await tally(), ['R$ 2.200,00', 'R$ 0,00', 'R$ 2.200,00', 'R$ 800,00']);
  log('Data futura mantida como prevista após vencimento e recarga, sem gastar duas vezes');
  await del(paid2.id);
  await confirmEntry(paid.id);
  await reopen();
  assert.equal((await entry(paid.id)).status, 'completed');
  assert.equal((await entry(paid.id)).date, '2026-05-25');
  assert.equal((await tally())[1], 'R$ 0,00');
  log('Recupera após exclusão');
};
