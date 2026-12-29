module.exports = async function ({
  setSeries,
  refused,
  input,
  save,
  reopen,
  seriesStatuses,
  assert,
  tally,
  log,
}) {
  await setSeries({ fAmount: '13,34', fRepeatCount: '60', fDate: '2021-06-20' });
  await refused('800,40', '800,00');
  await input({ fAmount: '13,33' });
  await save();
  await reopen();
  const rows = await seriesStatuses(Array(60).fill('completed'));
  assert.equal(rows.length, 60);
  assert.equal((await tally())[1], 'R$ 0,20');
  log('Limite de 60 ocorrências aplicado corretamente');
};
