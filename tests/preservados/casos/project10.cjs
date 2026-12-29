module.exports = async function ({
  run,
  click,
  input,
  p,
  finance,
  get,
  open,
  a,
  db,
  tally,
  fail,
  submit,
  ep,
  connection,
  assertUnchanged,
  save,
  assert,
  reopen,
  txt,
  change,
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

  await open();
  await input({
    fType: 'reserve',
    fAmount: '500',
    fDescription: 'Fundo do projeto',
    fAccount: a,
    fCategory: 'Projeto',
    fSourceId: proj.id,
  });
  const base = await db(),
    before = await tally();
  await fail();
  await submit();
  await ep(connection);
  await assertUnchanged(base, before);
  await save();
  assert.equal(await progress(), 25);
  await open();
  const key = await p
    .locator('#fUseReserveTarget option')
    .filter({ hasText: 'Meta notebook' })
    .getAttribute('value');
  await input({
    fDescription: 'Saída para projeto',
    fAccount: a,
    fUseReserveTarget: key,
    fAmount: '200',
  });
  await fail({ table: 'projects' });
  await submit();
  await ep(/salva.*sem repetir/);
  assert.ok(!(await p.isVisible('#financeModal')));
  assert.equal(await progress(), 25);
  assert.equal((await tally())[1], 'R$ 1.100,00');
  await reopen();
  await run('openPagePublic', 'projects');
  assert.match(await txt('#projectsGrid'), /15%/);
  await finance();
  const original = (await get('finance'))[0];
  await change(original.id, { fNote: 'Revisado' });
  assert.equal(await progress(), 15);
  assert.equal((await get('finance')).filter((f) => f.id === original.id).length, 1);
  log(
    'Falha no projeto separada do lançamento. Saldo da reserva, progresso e histórico verificados',
  );
};
