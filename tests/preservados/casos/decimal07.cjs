module.exports = async function ({
  useReserve,
  protegerAporte,
  reserve,
  change,
  assert,
  tally,
  log,
}) {
  await useReserve({ fAmount: '0,10' });
  await useReserve({ fAmount: '0,20', fDescription: 'Outra compra' });
  await protegerAporte(reserve.id, { fAmount: '0,29' }, '0,30', '0,30');
  await change(reserve.id, { fAmount: '0,30' });
  assert.equal((await tally())[1], 'R$ 0,00');
  await protegerAporte(reserve.id, null, '0,30', '0,30');
  log('R$ 0,10 + R$ 0,20 = limite de R$ 0,30');
};
