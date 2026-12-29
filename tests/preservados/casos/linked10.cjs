module.exports = async function ({
  tally,
  run,
  input,
  fail,
  submit,
  assert,
  txt,
  get,
  finance,
  reopen,
  p,
  log,
}) {
  const original = await tally();
  await run('openPagePublic', 'books');
  await run('openBookModal');
  await input({ bookTitle: 'Teste falha', bookPrice: '80' });
  await fail();
  await submit('#bookSubmitBtn');
  assert.match(await txt('#toastStack'), /registro de origem foi salvo/);
  assert.equal((await get('books')).length, 1);
  assert.equal((await get('finance')).length, 2);
  await finance();
  assert.deepEqual(await tally(), original);
  await reopen();
  assert.deepEqual(await tally(), original);
  await run('openBookModal');
  await input({ bookTitle: 'Teste confirmação', bookPrice: '90' });
  await fail({ after: true, error: { code: 'ECONNRESET', message: 'Connection reset' } });
  await submit('#bookSubmitBtn');
  assert.equal(await p.locator('#toastStack .toast.error').count(), 0);
  assert.equal((await get('books')).length, 2);
  assert.equal((await get('finance')).length, 3);
  assert.equal((await tally())[3], 'R$ 90,00');
  log('Livro salvo com falha na despesa e compra confirmada sem duplicação após perda da resposta');
};
