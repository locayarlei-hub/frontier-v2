module.exports = async function ({
  run,
  click,
  input,
  p,
  get,
  db,
  tally,
  startPay,
  fail,
  submit,
  payBtn,
  ep,
  connection,
  assert,
  assertUnchanged,
  expectPay,
  reopen,
  writes,
  history,
  rejected,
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

  const base = await db(),
    before = await tally();
  await startPay(id);
  await fail();
  await submit(payBtn);
  await ep(connection);
  assert.ok(await p.isVisible('#debtPaymentModal'));
  await assertUnchanged(base, before);
  await expectPay(id, 500, 0);
  await fail({ table: 'debts' });
  await submit(payBtn);
  await ep(/salva.*sem repetir/);
  assert.ok(!(await p.isVisible('#debtPaymentModal')));
  assert.equal((await get('debts'))[0].balance, 500);
  await expectPay(id, 400, 1);
  await reopen();
  await expectPay(id, 400, 1);
  await startPay(id);
  await input({ debtPaymentAmount: '400,01' });
  await fail({ table: 'other' });
  await submit(payBtn);
  await ep(/maior que o saldo/);
  assert.equal((await writes()).length, 0);
  await input({ debtPaymentAmount: '400' });
  await submit(payBtn);
  await p.locator('#debtPaymentModal').waitFor({ state: 'hidden' });
  await expectPay(id, 0, 2);
  assert.equal((await get('debts'))[0].status, 'Quitada');
  await history(id);
  const btn = '#debtHistoryBody [data-delete-payment]';
  await fail({ error: rejected });
  await submit(btn);
  await ep(/excluir/);
  await expectPay(id, 0, 2);
  assert.equal(await p.locator(btn).first().isEnabled(), true);
  await fail({ table: 'debts' });
  await submit(btn);
  await ep(/excluída.*sem repetir/);
  await expectPay(id, 400, 1);
  await reopen();
  await expectPay(id, 400, 1);
  log(
    'Pagamento direto e exclusão pelo histórico, falhas na saída e na dívida, recálculo e quitação',
  );
};
