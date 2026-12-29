module.exports = async function ({
  setSeries,
  refused,
  input,
  save,
  seriesStatuses,
  assert,
  tally,
  log,
}) {
  await setSeries({ fAmount: '266,67', fRepeatCount: '4', fDate: '2026-01-31' });
  await refused('1.066,68', '800,00');
  await input({ fAmount: '200,00' });
  await save();
  const rows = await seriesStatuses(Array(4).fill('completed'));
  assert.deepEqual(
    rows.map((x) => x.date),
    ['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30'],
  );
  assert.equal((await tally())[1], 'R$ 0,00');
  log('Vencimentos de fim de mês preservados e limite exato atingido');
};
