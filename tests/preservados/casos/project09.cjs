module.exports = async function ({
  p,
  reopen,
  run,
  click,
  input,
  finance,
  get,
  add,
  a,
  assert,
  open,
  save,
  useReserve,
  confirmEntry,
  tally,
  newReserve,
  options,
  closeForm,
  edit,
  val,
  protegerSaldo,
  unlink,
  log,
}) {
  const tamper = async (id, fields, remove = []) => {
    await p.evaluate(
      ({ id, fields, remove }) => {
        const k = Object.keys(localStorage).find((k) => k.startsWith('frontier_data_')),
          s = JSON.parse(localStorage.getItem(k));
        const f = s.finance.find((x) => x.id === id);
        for (const key of remove) delete f[key];
        Object.assign(f, fields);
        localStorage.setItem(k, JSON.stringify(s));
      },
      { id, fields, remove },
    );
    await reopen();
  };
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

  assert.ok((await get('finance'))[0]);
  assert.equal(await progress(), 15);
  const plan = await useReserve({
    fUseReserveTarget: key,
    fStatus: 'planned',
    fAmount: '300',
    fDate: '2026-05-22',
    fDescription: 'Antiga',
  });
  await tamper(plan.id, {}, ['reserveUse', 'reserveKey']);
  await confirmEntry(plan.id);
  await reopen();
  assert.equal(await progress(), 0);
  assert.equal((await tally())[1], 'R$ 800,00');
  await newReserve({ fReserveTarget: 'Meta notebook', fAmount: '900' });
  await open();
  assert.ok(!(await options()).includes(key));
  await closeForm();
  await edit(plan.id);
  assert.equal(await val('fUseReserveTarget'), key);
  await closeForm();
  await protegerSaldo(plan.id, { fAmount: '300,01' }, /300,00/);
  assert.equal(await progress(), 0);
  await edit(plan.id);
  await unlink();
  await save();
  await reopen();
  assert.equal(await progress(), 15);
  log('Projeto com lançamento antigo, reserva homônima isolada, gasto e progresso conferidos');
};
