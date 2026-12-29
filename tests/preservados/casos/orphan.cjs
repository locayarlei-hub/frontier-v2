module.exports = async function ({
  useReserve,
  p,
  reserve,
  reopen,
  edit,
  checkSelected,
  assert,
  txt,
  click,
  entry,
  unlink,
  save,
  verifyUnlinked,
  log,
}) {
  const expense = await useReserve({ fDate: '2026-05-23', fStatus: 'planned' });
  await p.evaluate((id) => {
    const k = Object.keys(localStorage).find((k) => k.startsWith('frontier_data_')),
      s = JSON.parse(localStorage.getItem(k));
    s.finance = s.finance.filter((x) => x.id !== id);
    localStorage.setItem(k, JSON.stringify(s));
  }, reserve.id);
  await reopen();
  await edit(expense.id);
  await checkSelected(expense);
  assert.match(await txt('#fUseReserveTarget'), /indisponível/);
  await click('#financeSubmitBtn');
  assert.equal(await p.isVisible('#financeModal'), true);
  assert.deepEqual(await entry(expense.id), expense);
  await unlink();
  await save();
  await reopen();
  await verifyUnlinked(expense);
  log('Reserva ausente em previsão antiga, vínculo só removido com opção explícita');
};
