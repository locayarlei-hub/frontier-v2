module.exports = async function ({
  p,
  reopen,
  run,
  click,
  input,
  get,
  useReserve,
  protegerSaldo,
  assert,
  newReserve,
  confirmEntry,
  tally,
  log,
}) {
  const tamper = async (id, fields, remove = []) => {
    await p.evaluate(
      ({ id, fields, remove }) => {
        const k = Object.keys(localStorage).find((k) => k.startsWith('frontier_data_')),
          s = JSON.parse(localStorage.getItem(k));
        const f = s.finance.find((x) => x.id === id);
        for (const key of remove) delete f[key];
        Object.assign(f, fields);
        localStorage.setItem(k, JSON.stringify(s));
      },
      { id, fields, remove },
    );
    await reopen();
  };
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

  const plan = await useReserve({
    fStatus: 'planned',
    fCategory: 'Dívidas',
    fSourceId: id,
    fAmount: '500',
    fDescription: 'Pagamento futuro',
  });
  await useReserve({ fAmount: '800' });
  await tamper(plan.id, {}, ['reserveKey', 'reserveUse']);
  await protegerSaldo(plan.id);
  assert.notEqual((await get('debts'))[0].status, 'Quitada');
  await newReserve({ fAmount: '500' });
  await confirmEntry(plan.id);
  await reopen();
  assert.equal((await get('debts'))[0].status, 'Quitada');
  assert.equal((await tally())[1], 'R$ 0,00');
  assert.equal((await get('finance')).filter((f) => f.sourceId === id).length, 1);
  log('Confirmação recusada preserva dívida e reserva, quitação após depósito');
};
