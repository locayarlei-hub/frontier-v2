module.exports = async function ({
  db,
  useReserve,
  tally,
  fail,
  confirmEntry,
  ep,
  finance,
  assertUnchanged,
  assert,
  entry,
  p,
  del,
  reopen,
  log,
}) {
  const original = await db();
  const future = await useReserve({ fAmount: '200', fDate: '2026-05-30', fStatus: 'planned' }),
    base = await db(),
    before = await tally();
  await fail({ error: { code: 'PGRST301', message: 'JWT expired' } });
  await confirmEntry(future.id);
  await ep(/Sessão expirada/);
  await finance();
  await assertUnchanged(base, before);
  assert.equal((await entry(future.id)).date, '2026-05-30');
  await fail({ after: true });
  await confirmEntry(future.id);
  assert.equal((await entry(future.id)).status, 'completed');
  assert.equal((await entry(future.id)).date, '2026-05-20');
  assert.equal(await p.locator('#toastStack .toast.error').count(), 0);
  const paid = await db(),
    after = await tally();
  await fail();
  await del(future.id);
  await ep(/Não foi possível excluir/);
  await finance();
  await assertUnchanged(paid, after);
  await del(future.id);
  await reopen();
  await assertUnchanged(original, before);
  log('Confirmação com sessão expirada, perda de resposta e exclusão com falha e nova tentativa');
};
