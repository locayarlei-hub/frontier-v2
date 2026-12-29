module.exports = async function ({
  useReserve,
  assert,
  tally,
  setSeries,
  refused,
  input,
  save,
  reopen,
  seriesStatuses,
  entry,
  log,
  edit,
  watch,
  click,
  p,
  errorMsg,
  series,
}) {
  const expense = await useReserve({ fAmount: '0,01' });
  assert.equal((await tally())[1], 'R$ 799,99');
  await setSeries({ fAmount: '400', fDate: '2026-05-13', fRecurring: 'weekly' });
  await refused('800,00', '799,99');
  await input({ fAmount: '399,99' });
  await save();
  await reopen();
  const rows = await seriesStatuses(['completed', 'completed']);
  assert.equal((await tally())[1], 'R$ 0,01');
  assert.deepEqual(await entry(expense.id), expense);
  log('Recorrência semanal e centavo restante', await tally());
  await edit(rows[0].id);
  await input({ fAmount: '400,01' });
  await watch();
  await click('#financeSubmitBtn');
  assert.equal(await p.isVisible('#financeModal'), true);
  assert.deepEqual(await p.evaluate(() => window.writes), []);
  assert.match(await errorMsg(), /400,00/);
  await input({ fAmount: '400,00' });
  await save();
  await reopen();
  assert.equal((await tally())[1], 'R$ 0,00');
  assert.equal((await series()).length, 2);
  log('Edição individual sem duplicar ou descontar a própria ocorrência duas vezes');
};
