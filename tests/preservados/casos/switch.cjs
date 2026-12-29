module.exports = async function ({
  useReserve,
  add,
  b,
  edit,
  checkSelected,
  p,
  assert,
  val,
  save,
  reopen,
  entry,
  tally,
  unlink,
  input,
  verifyUnlinked,
  assertTotals,
  reserve,
  log,
}) {
  const expense = await useReserve();
  const second = await add({
    fType: 'reserve',
    fCategory: 'Outro',
    fReserveTarget: 'Curso',
    fAccount: b,
    fDescription: 'Curso B',
    fAmount: '500',
  });
  await edit(expense.id);
  await checkSelected(expense);
  const target = await p
    .locator('#fUseReserveTarget option')
    .filter({ hasText: '(B)' })
    .getAttribute('value');
  await p.selectOption('#fUseReserveTarget', target);
  assert.equal(await val('fAccount'), b);
  await save();
  await reopen();
  const moved = await entry(expense.id);
  assert.equal(moved.reserveAccountId, b);
  assert.equal(moved.reserveKey, target);
  assert.equal(moved.accountId, b);
  assert.equal((await tally())[1], 'R$ 900,00');
  await edit(moved.id);
  await unlink();
  await input({ fCategory: 'Alimentação' });
  assert.equal(await val('fUseReserveTarget'), '');
  await save();
  await reopen();
  await verifyUnlinked({ ...moved, category: 'Alimentação' });
  await assertTotals(['R$ 2.600,00', 'R$ 1.300,00', 'R$ 1.300,00', 'R$ 400,00']);
  assert.deepEqual(await entry(second.id), second);
  assert.deepEqual(await entry(reserve.id), reserve);
  log('Troca de reservas homônimas com contas diferentes e nova categoria sem reativar vínculo OK');
};
