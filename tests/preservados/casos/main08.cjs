module.exports = async function ({
  snapshot,
  setSeries,
  refused,
  assert,
  val,
  ensureUnchanged,
  input,
  save,
  reopen,
  seriesStatuses,
  tally,
  log,
  watch,
  confirmEntry,
  errorMsg,
  p,
  newReserve,
}) {
  const before = await snapshot();
  await setSeries();
  await refused('1.000,00', '800,00');
  assert.equal(await val('fRepeatCount'), '2');
  await ensureUnchanged(before);
  await setSeries({ fAmount: '400,01', fRepeatCount: '4' });
  await refused('800,02', '800,00');
  await input({ fAmount: '400,00' });
  await save();
  await reopen();
  const rows = await seriesStatuses(['completed', 'completed', 'planned', 'planned']);
  assert.deepEqual(
    rows.map((x) => x.date),
    ['2026-04-20', '2026-05-20', '2026-06-20', '2026-07-20'],
  );
  assert.deepEqual(await tally(), ['R$ 2.200,00', 'R$ 0,00', 'R$ 2.200,00', 'R$ 800,00']);
  log('Limite exato e duas previsões sem consumo. Total de registros', rows.length);
  const after = await snapshot();
  await watch();
  await confirmEntry(rows[2].id);
  assert.match(await errorMsg(), /apenas R\$ 0,00/);
  assert.deepEqual(await p.evaluate(() => window.writes), []);
  await ensureUnchanged(after);
  log('Sem saldo, confirmação recusada e data preservada');
  await newReserve({ fAmount: '400,00' });
  await confirmEntry(rows[2].id);
  await reopen();
  await seriesStatuses(['completed', 'completed', 'completed', 'planned']);
  assert.deepEqual(await tally(), ['R$ 1.800,00', 'R$ 0,00', 'R$ 1.800,00', 'R$ 1.200,00']);
  log('Confirmação após novo aporte descontada uma vez');
};
