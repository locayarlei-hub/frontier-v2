module.exports = async function ({
  useReserve,
  p,
  reopen,
  edit,
  checkSelected,
  unlink,
  save,
  verifyUnlinked,
  assertTotals,
  log,
}) {
  const expense = await useReserve();
  await p.evaluate((id) => {
    const k = Object.keys(localStorage).find((k) => k.startsWith('frontier_data_')),
      s = JSON.parse(localStorage.getItem(k));
    const e = s.finance.find((x) => x.id === id);
    delete e.reserveKey;
    delete e.reserveUse;
    localStorage.setItem(k, JSON.stringify(s));
  }, expense.id);
  await reopen();
  await edit(expense.id);
  await checkSelected(expense);
  await unlink();
  await save();
  await reopen();
  await verifyUnlinked(expense);
  await assertTotals(['R$ 2.600,00', 'R$ 800,00', 'R$ 1.800,00', 'R$ 400,00']);
  log('Vínculo antigo sem reserveUse e reserveKey OK');
};
