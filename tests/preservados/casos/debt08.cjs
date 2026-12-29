module.exports = async function ({
  run,
  click,
  input,
  p,
  get,
  setSeries,
  snapshot,
  watch,
  assert,
  errorMsg,
  save,
  reopen,
  seriesStatuses,
  tally,
  log,
}) {
  await run('openFinanceSection', 'debts');
  await click('[data-open-debt]:visible');
  await input({
    debtCreditor: 'Teste',
    debtName: 'Acordo',
    debtOriginal: '500',
    debtBalance: '500',
    debtInstallmentAmount: '100',
    debtInstallments: '5',
    debtNextDate: '2026-05-20',
  });
  await click('#debtSubmitBtn');
  await p.waitForSelector('#debtModal', { state: 'hidden' });
  let id = (await get('debts'))[0].id;
  await run('openFinanceSection', 'movements');
  await setSeries({ fAmount: '300', fCategory: 'Dívidas', fSourceId: id });
  const before = await snapshot();
  await watch();
  await click('#financeSubmitBtn');
  assert.match(await errorMsg(), /saldo da dívida/);
  assert.deepEqual(await snapshot(), before);
  assert.deepEqual(await p.evaluate(() => window.writes), []);
  await input({ fAmount: '250' });
  await save();
  await reopen();
  const rows = await seriesStatuses(['completed', 'completed']);
  assert.ok(rows.every((r) => r.sourceId === id));
  assert.equal((await get('debts'))[0].status, 'Quitada');
  assert.equal((await tally())[1], 'R$ 300,00');
  log('Proteção de dívida continua valendo se o saldo da reserva for maior, quitação exata OK');
};
