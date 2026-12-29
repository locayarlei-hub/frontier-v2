module.exports = async function ({
  run,
  click,
  input,
  p,
  finance,
  get,
  add,
  a,
  fail,
  confirmBtn,
  assert,
  writes,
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

  const f = await add({
    fType: 'reserve',
    fAmount: '500',
    fDescription: 'Reserva pendente',
    fAccount: a,
    fCategory: 'Projeto',
    fSourceId: proj.id,
    fStatus: 'planned',
    fDate: '2026-05-26',
  });
  await fail({ pause: true, error: null });
  await click(confirmBtn(f.id));
  await p.waitForFunction(() => typeof window.resumeWrite === 'function');
  assert.equal((await writes())[0].table, 'finance_entries');
  await run('changeProjectStatus', proj.id, 'Concluído');
  assert.equal((await get('projects'))[0].status, 'Concluído');
  await p.evaluate(() => window.resumeWrite());
  await p.waitForFunction(
    () =>
      window.calls.some((c) => c.table === 'projects' && c.op === 'upsert') &&
      JSON.parse(localStorage.getItem('db')).projects[0].payload.progressHistory.at(-1).progress ===
        25,
  );
  log('Status após resposta', (await get('projects'))[0].status);
  assert.equal((await get('projects'))[0].status, 'Concluído');
  assert.equal(await progress(), 25);
  log('Mudança no projeto preservada durante confirmação com rede lenta');
};
