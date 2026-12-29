module.exports = async function ({
  newReserve,
  open,
  p,
  input,
  a,
  save,
  get,
  assert,
  tally,
  reopen,
  options,
  closeForm,
  protegerSaldo,
  del,
  entry,
  change,
  log,
  b,
  click,
  errorMsg,
  edit,
  unlink,
}) {
  const fund = await newReserve({
    fAccount: '',
    fDescription: 'Fundo sem conta',
    fReserveTarget: 'Viagem livre',
    fAmount: '100',
  });
  await open();
  const key = await p
    .locator('#fUseReserveTarget option')
    .filter({ hasText: 'Viagem livre' })
    .getAttribute('value');
  await input({ fDescription: 'Gasto', fAccount: a, fAmount: '100', fUseReserveTarget: key });
  await save();

  const expense = (await get('finance'))[0];
  assert.equal(expense.reserveAccountId, '');
  assert.equal(expense.accountId, a);
  assert.deepEqual(await tally(), ['R$ 2.900,00', 'R$ 800,00', 'R$ 2.100,00', 'R$ 100,00']);
  await reopen();
  await open();
  assert.ok(!(await options()).includes(key));
  await closeForm();
  await protegerSaldo(expense.id, { fAmount: '100,01' }, /100,00/);
  await del(fund.id);
  assert.equal((await entry(fund.id)).amount, 100);
  await change(expense.id, { fNote: 'Teste' });
  assert.equal((await entry(expense.id)).reserveKey, key);
  log('Sem conta, débito com conta, reserva zerada e proteção do aporte');
  await change(expense.id, { fAmount: '99,99' });
  await reopen();
  assert.equal((await tally())[1], 'R$ 800,01');
  await open();
  await input({ fDescription: 'Centavos', fAccount: b, fUseReserveTarget: key, fAmount: '0,02' });
  await click('#financeSubmitBtn');
  assert.match(await errorMsg(), /0,01/);
  await input({ fAmount: '0,01' });
  await save();
  await reopen();
  assert.deepEqual(await tally(), ['R$ 2.900,00', 'R$ 800,00', 'R$ 2.100,00', 'R$ 100,00']);
  await edit(expense.id);
  await unlink();
  await save();
  await reopen();
  assert.equal((await tally())[1], 'R$ 899,99');
  log('Redução de um centavo, uso em B, desvinculação');
};
