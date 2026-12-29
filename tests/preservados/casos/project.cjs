module.exports = async function ({
  run,
  click,
  input,
  p,
  finance,
  get,
  add,
  a,
  assert,
  open,
  save,
  edit,
  checkSelected,
  unlink,
  reopen,
  verifyUnlinked,
  entry,
  assertTotals,
  log,
}) {
  await run('openProjectWizard', 'purchase');
  await click('#projectNextBtn');
  await input({ wpName: 'Meta notebook', wpDeadline: '2026-12-01' });
  await click('#projectNextBtn');
  await input({ wpTarget: '2000', wpCurrent: '0' });
  await click('#projectNextBtn');
  await click('#projectNextBtn');
  await p.waitForSelector('#projectModal', { state: 'hidden' });
  await finance();
  const proj = (await get('projects'))[0],
    progress = async () => (await get('projects'))[0].progressHistory.at(-1).progress;
  const funding = await add({
    fType: 'reserve',
    fAmount: '500',
    fDescription: 'Reserva do projeto',
    fAccount: a,
    fCategory: 'Projeto',
    fSourceId: proj.id,
  });
  assert.equal(funding.sourceId, proj.id);
  assert.equal(await progress(), 25);
  await open();
  await input({ fDescription: 'Despesa do notebook', fAccount: a, fAmount: '200' });
  const key = await p
    .locator('#fUseReserveTarget option')
    .filter({ hasText: 'Meta notebook' })
    .getAttribute('value');
  await p.selectOption('#fUseReserveTarget', key);
  await save();
  const expense = (await get('finance'))[0];
  assert.equal(expense.reserveSourceId, proj.id);
  assert.equal(await progress(), 15);
  await edit(expense.id);
  await checkSelected(expense);
  await unlink();
  await save();
  await reopen();
  await verifyUnlinked(expense);
  assert.equal(await progress(), 25);
  assert.deepEqual(await entry(funding.id), funding);
  await assertTotals(['R$ 2.800,00', 'R$ 1.300,00', 'R$ 1.500,00', 'R$ 200,00']);
  log('Reserva de projeto, progresso 25% → 15% → 25%');
};
