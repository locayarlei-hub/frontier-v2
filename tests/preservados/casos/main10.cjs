module.exports = async function ({
  db,
  tally,
  openExpense,
  fail,
  submit,
  ep,
  connection,
  assertUnchanged,
  assert,
  val,
  description,
  p,
  closeForm,
  finance,
  rejected,
  save,
  get,
  edit,
  unlink,
  input,
  reopen,
  entry,
  log,
}) {
  const base = await db(),
    totals = await tally();
  await openExpense();
  await fail({ throw: true });
  await submit();
  await ep(connection);
  await assertUnchanged(base, totals);
  assert.equal(await val('fDescription'), description);
  assert.ok(await p.isVisible('#financeModal'));
  assert.equal(await p.locator('#financeModal').evaluate((x) => x.inert), false);
  await closeForm();
  await finance();
  await assertUnchanged(base, totals);
  assert.equal(await p.locator('#financeRows [data-entry-id]').count(), 2);
  await openExpense();
  await fail({ error: rejected });
  await submit();
  await ep(connection);
  await assertUnchanged(base, totals);
  await save();
  const expense = (await get('finance'))[0];
  assert.equal(expense.amount, 100);
  const saved = await db(),
    after = await tally();
  await edit(expense.id);
  await unlink();
  await input({ fAmount: '250' });
  await fail();
  await submit();
  await ep(connection);
  await closeForm();
  await finance();
  await assertUnchanged(saved, after);
  await edit(expense.id);
  assert.equal(await val('fUseReserveTarget'), expense.reserveKey);
  await input({ fAmount: '250' });
  await save();
  await reopen();
  assert.equal((await entry(expense.id)).amount, 250);
  assert.equal((await tally())[1], 'R$ 550,00');
  log(
    'Criação e edição recusadas sem efeitos em tela ou armazenamento. Nova tentativa preserva vínculo',
  );
};
