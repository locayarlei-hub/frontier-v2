module.exports = async function ({
  newReserve,
  b,
  open,
  p,
  closeForm,
  setSeries,
  refused,
  save,
  reopen,
  series,
  assert,
  tally,
  log,
}) {
  await newReserve({ fAccount: b, fDescription: 'Reserva de outra conta', fAmount: '2000' });
  await open();
  const key = await p
    .locator('#fUseReserveTarget option')
    .filter({ hasText: '(A)' })
    .getAttribute('value');
  await closeForm();
  await setSeries({ fUseReserveTarget: key });
  await refused('1.000,00', '800,00');
  await closeForm();
  await setSeries({ fUseReserveTarget: '' });
  await save();
  await reopen();
  const rows = await series();
  assert.equal(rows.length, 2);
  assert.ok(rows.every((r) => !r.reserveUse));
  assert.equal((await tally())[1], 'R$ 2.800,00');
  log('Reservas de mesmo nome não misturam saldos. Série sem reserva permitida');
};
