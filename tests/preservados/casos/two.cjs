module.exports = async function ({
  useReserve,
  assert,
  tally,
  edit,
  checkSelected,
  unlink,
  save,
  reopen,
  verifyUnlinked,
  entry,
  reserve,
  log,
  p,
  click,
  closeForm,
}) {
  const one = await useReserve(),
    two = await useReserve({ fDescription: 'Outro curso' });
  assert.equal((await tally())[1], 'R$ 0,00');
  await edit(two.id);
  await checkSelected(two);
  await unlink();
  await save();
  await reopen();
  await verifyUnlinked(two);
  assert.deepEqual(await entry(one.id), one);
  assert.deepEqual(await entry(reserve.id), reserve);
  assert.equal((await tally())[1], 'R$ 400,00');
  log('Duas saídas da mesma reserva, só a escolhida removida do uso', await tally());
  await edit(one.id);
  await checkSelected(one);
  await p.fill('#fAmount', '800,01');
  await click('#financeSubmitBtn');
  assert.equal(await p.isVisible('#financeModal'), true);
  assert.deepEqual(await entry(one.id), one);
  await closeForm();
  log('Validação antiga preservada para despesa ainda vinculada');
};
