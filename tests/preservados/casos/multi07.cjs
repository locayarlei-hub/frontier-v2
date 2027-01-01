module.exports = async function ({
  useReserve,
  newReserve,
  b,
  protegerAporte,
  reserve,
  change,
  assert,
  tally,
  del,
  dialogs,
  reopen,
  entry,
  log,
}) {
  const expense = await useReserve({ fAmount: '400,01' });
  const additional = await newReserve({ fReserveTarget: ' CURSO ', fAmount: '150,01' });
  const otherAccount = await newReserve({ fDescription: 'Curso B', fAccount: b, fAmount: '900' });
  const otherTarget = await newReserve({
    fDescription: 'Seguro',
    fReserveTarget: 'Seguro',
    fAmount: '800',
  });
  await protegerAporte(reserve.id, { fAmount: '249,99' }, '250,00', '400,01');
  await protegerAporte(reserve.id, null, '250,00', '400,01');
  await change(reserve.id, { fAmount: '250,00' });
  assert.equal((await tally())[1], 'R$ 1.700,00');
  await protegerAporte(additional.id, null, '150,01', '400,01');
  await newReserve({ fDescription: 'Outros aportes', fAmount: '250,00' });
  // Cada edição bloqueada foi descartada pelo botão Cancelar.
  const descartes = Array(1).fill('Descartar as alterações não salvas?');
  assert.deepEqual(dialogs, descartes);
  await del(reserve.id);
  assert.deepEqual(dialogs, [...descartes, 'Excluir esta movimentação?']);
  await reopen();
  assert.equal(await entry(reserve.id), undefined);
  assert.deepEqual(await entry(expense.id), expense);
  assert.equal((await tally())[1], 'R$ 1.700,00');
  assert.deepEqual(await entry(otherAccount.id), otherAccount);
  assert.deepEqual(await entry(otherTarget.id), otherTarget);
  log(
    'Aportes na mesma reserva somados até o centavo. Excluiu um deles com cobertura exata e preservou as demais reservas',
  );
};
