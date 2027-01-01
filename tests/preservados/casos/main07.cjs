module.exports = async function ({
  useReserve,
  snapshot,
  assert,
  protegerAporte,
  reserve,
  reopen,
  log,
  tally,
  change,
  entry,
  edit,
  unlink,
  save,
  dialogo,
  del,
  dialogs,
  get,
}) {
  const expense = await useReserve(),
    before = await snapshot();
  assert.deepEqual(before.totals, ['R$ 2.600,00', 'R$ 400,00', 'R$ 2.200,00', 'R$ 400,00']);
  await protegerAporte(reserve.id, { fAmount: '300,00' }, '400,00');
  await protegerAporte(reserve.id, { fAmount: '399,99' }, '400,00');
  await protegerAporte(reserve.id, null, '400,00');
  await reopen();
  assert.deepEqual(await snapshot(), before);
  log('Saldos intactos após recarregar', await tally());
  await change(reserve.id, { fAmount: '400,00' });
  await reopen();
  assert.equal((await entry(reserve.id)).amount, 400);
  assert.deepEqual(await tally(), ['R$ 2.600,00', 'R$ 0,00', 'R$ 2.600,00', 'R$ 400,00']);
  log('Redução até o limite aceita');
  await protegerAporte(reserve.id, null, '400,00');
  await change(reserve.id, { fAmount: '600' });
  assert.equal((await tally())[1], 'R$ 200,00');
  await edit(expense.id);
  await unlink();
  await save();
  assert.equal((await tally())[1], 'R$ 600,00');
  // Cada edição bloqueada foi descartada pelo botão Cancelar.
  const descartes = Array(2).fill('Descartar as alterações não salvas?');
  assert.deepEqual(dialogs, descartes);
  dialogo.aceitar = false;
  await del(reserve.id);
  assert.deepEqual(dialogs, [...descartes, 'Excluir esta movimentação?']);
  assert.equal((await entry(reserve.id)).amount, 600);
  dialogo.aceitar = true;
  await del(reserve.id);
  await reopen();
  assert.deepEqual(dialogs, [
    ...descartes,
    'Excluir esta movimentação?',
    'Excluir esta movimentação?',
  ]);
  assert.equal(await entry(reserve.id), undefined);
  assert.equal((await entry(expense.id)).amount, 400);
  assert.equal((await get('finance')).length, 2);
  assert.equal((await tally())[3], 'R$ 400,00');
  log('Desvincular, cancelar e excluir posteriormente OK');
};
