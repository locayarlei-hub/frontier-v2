module.exports = async function ({
  useReserve,
  assertTotals,
  open,
  assert,
  p,
  closeForm,
  edit,
  checkSelected,
  input,
  save,
  reopen,
  entry,
  tally,
  log,
  unlink,
  verifyUnlinked,
}) {
  const expense = await useReserve({ fAmount: '800' });
  await assertTotals(['R$ 2.200,00', 'R$ 0,00', 'R$ 2.200,00', 'R$ 800,00']);
  await open();
  assert.equal(await p.isVisible('#fUseReserveTarget'), false);
  await closeForm();
  await edit(expense.id);
  await checkSelected(expense);
  await input({ fNote: 'Somente descrição' });
  await save();
  await reopen();
  const saved = await entry(expense.id);
  assert.equal(saved.reserveKey, expense.reserveKey);
  assert.equal((await tally())[1], 'R$ 0,00');
  log('Manter vínculo com zero OK');
  await edit(expense.id);
  await checkSelected(saved);
  await unlink();
  await save();
  await reopen();
  await verifyUnlinked(saved);
  log('Reserva esgotada', await tally());
  await assertTotals(['R$ 2.200,00', 'R$ 800,00', 'R$ 1.400,00', 'R$ 800,00']);
};
