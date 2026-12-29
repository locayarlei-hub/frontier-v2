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
  newReserve,
  snapshot,
  protegerAporte,
  reopen,
  change,
  edit,
  unlink,
  del,
  entry,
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
  const separate = await newReserve({ fReserveTarget: 'Meta notebook', fAmount: '600' });
  const before = await snapshot();
  await protegerAporte(funding.id, { fAmount: '199,99' }, '200,00', '200,00');
  await protegerAporte(funding.id, null, '200,00', '200,00');
  await protegerAporte(
    funding.id,
    { fCategory: 'Outro', fReserveTarget: 'Meta notebook' },
    '200,00',
    '200,00',
  );
  await reopen();
  assert.deepEqual(await snapshot(), before);
  assert.equal(await progress(), 15);
  await change(funding.id, { fAmount: '200,00' });
  assert.equal(await progress(), 0);
  await edit(expense.id);
  await unlink();
  await save();
  assert.equal(await progress(), 10);
  await del(funding.id);
  await reopen();
  assert.equal(await progress(), 0);
  assert.equal(await entry(funding.id), undefined);
  assert.deepEqual(await entry(separate.id), separate);
  log('Projeto isolado da reserva de mesmo nome. Progresso e desvinculação OK');
};
