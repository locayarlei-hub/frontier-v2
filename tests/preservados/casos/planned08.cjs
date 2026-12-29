module.exports = async function ({
  tally,
  setSeries,
  refused,
  input,
  save,
  reopen,
  seriesStatuses,
  assert,
  confirmEntry,
  snapshot,
  errorMsg,
  ensureUnchanged,
  log,
  series,
}) {
  const before = await tally();
  await setSeries({ fDate: '2025-05-20', fRecurring: 'yearly', fRepeatCount: '3' });
  await refused('1.000,00', '800,00');
  await input({ fStatus: 'planned' });
  await save();
  await reopen();
  let plans = await seriesStatuses(['planned', 'planned', 'planned']);
  assert.deepEqual(await tally(), before);
  await confirmEntry(plans[0].id);
  await reopen();
  assert.equal((await tally())[1], 'R$ 300,00');
  const paid = await snapshot();
  await confirmEntry(plans[1].id);
  assert.match(await errorMsg(), /300,00/);
  await ensureUnchanged(paid);
  log('Recorrência anual e lançamentos marcados como previstos OK');
  await setSeries({
    fDescription: 'Somente futuras',
    fAmount: '500',
    fDate: '2026-06-01',
    fRepeatCount: '3',
  });
  await save();
  assert.deepEqual(await tally(), paid.totals);
  let future = await series('Somente futuras');
  assert.equal(future.length, 3);
  assert.ok(future.every((x) => x.status === 'planned'));
  log('Série com início futuro não consome a reserva');
};
