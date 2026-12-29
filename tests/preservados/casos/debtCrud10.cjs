module.exports = async function ({
  run,
  input,
  fail,
  submit,
  ep,
  connection,
  assert,
  get,
  click,
  p,
  txt,
  expectPay,
  rejected,
  reopen,
  log,
}) {
  await run('openAccountModal');
  await input({ aName: 'Banco C', aInitial: '100' });
  await fail({ table: 'accounts', throw: true });
  await submit('#accountForm .primary');
  await ep(connection);
  assert.equal((await get('accounts')).length, 2);
  await submit('#accountForm .primary');
  assert.equal((await get('accounts')).length, 3);
  await run('openFinanceSection', 'debts');
  await click('[data-open-debt]:visible');
  await input({
    debtCreditor: 'Teste',
    debtName: 'Conta',
    debtOriginal: '500',
    debtBalance: '500',
    debtInstallmentAmount: '100',
    debtInstallments: '5',
    debtNextDate: '2026-05-20',
  });
  await fail({ table: 'debts' });
  await submit('#debtSubmitBtn');
  await ep(connection);
  assert.ok(await p.isVisible('#debtModal'));
  assert.equal(await txt('#debtOutstanding'), 'R$ 0,00');
  await submit('#debtSubmitBtn');
  const debt = (await get('debts'))[0];
  assert.equal((await get('debts')).length, 1);
  await run('editDebt', debt.id);
  await input({ debtBalance: '250' });
  await fail({ table: 'debts' });
  await submit('#debtSubmitBtn');
  await ep(connection);
  assert.deepEqual((await get('debts'))[0], debt);
  await submit('#debtSubmitBtn');
  await expectPay(debt.id, 250, 0);
  await fail({ table: 'debts', error: rejected });
  await run('deleteDebt', debt.id);
  await ep(/excluir/);
  await expectPay(debt.id, 250, 0);
  await run('deleteDebt', debt.id);
  await reopen();
  assert.equal((await get('debts')).length, 0);
  log('Cadastro de conta, criação, edição e exclusão de dívida recusados e repetidos sem duplicar');
};
