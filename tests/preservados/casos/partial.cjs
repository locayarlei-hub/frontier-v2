module.exports = async function ({
  useReserve,
  assert,
  tally,
  log,
  assertTotals,
  edit,
  checkSelected,
  unlink,
  closeForm,
  entry,
  txt,
  save,
  verifyUnlinked,
  get,
  reserve,
  reopen,
  val,
  p,
}) {
  const expense = await useReserve({ fNote: 'Recibo' });
  assert.equal(expense.reserveUse, true);
  const before = await tally();
  log('Antes', before);
  await assertTotals(['R$ 2.600,00', 'R$ 400,00', 'R$ 2.200,00', 'R$ 400,00']);
  await edit(expense.id);
  await checkSelected(expense);
  await unlink();
  await closeForm();
  assert.deepEqual(await entry(expense.id), expense);
  assert.deepEqual(await tally(), before);
  log('Cancelamento OK');
  await edit(expense.id);
  await checkSelected(expense);
  await unlink();
  assert.doesNotMatch(await txt('#financeDynamicHint'), /usando a reserva/);
  await save();
  const validate = async () => {
    await verifyUnlinked(expense);
    await assertTotals(['R$ 2.600,00', 'R$ 800,00', 'R$ 1.800,00', 'R$ 400,00']);
    assert.equal((await get('finance')).length, 3);
    assert.deepEqual(await entry(reserve.id), reserve);
    assert.doesNotMatch(
      await txt('#financeRows [data-entry-id]:has-text("Saída do curso")'),
      /Reserva:|• Curso/,
    );
  };
  await validate();
  await reopen();
  await validate();
  log('Após desvincular e reabrir', await tally(), await txt('#accountsStrip'));
  await edit(expense.id);
  assert.equal(await val('fUseReserveTarget'), '');
  await p.selectOption('#fUseReserveTarget', expense.reserveKey);
  await save();
  assert.deepEqual(await tally(), before);
  assert.equal((await entry(expense.id)).reserveKey, expense.reserveKey);
  log('Vínculo refeito uma vez');
};
