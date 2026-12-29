module.exports = async function ({
  useReserve,
  newReserve,
  assert,
  protegerAporte,
  reserve,
  change,
  tally,
  del,
  entry,
  log,
}) {
  const paid = await useReserve();
  const intended = await useReserve({
    fDescription: 'Prevista',
    fStatus: 'planned',
    fAmount: '200,00',
    fDate: '2026-06-20',
  });
  const deposit = await newReserve({ fDescription: 'Futuro', fAmount: '500', fDate: '2026-06-20' });
  assert.equal(deposit.status, 'planned');
  await protegerAporte(reserve.id, null, '400,00');
  await change(reserve.id, { fAmount: '400,00' });
  assert.equal((await tally())[1], 'R$ 0,00');
  await del(deposit.id);
  assert.equal(await entry(deposit.id), undefined);
  assert.deepEqual(await entry(intended.id), intended);
  assert.deepEqual(await entry(paid.id), paid);
  log('Previsões de entrada na reserva e saídas futuras não alteram o limite');
  await del(paid.id);
  await del(reserve.id);
  assert.equal(await entry(reserve.id), undefined);
  assert.equal((await entry(intended.id)).status, 'planned');
  log('Reserva sem uso efetivo pode ser excluída');
};
