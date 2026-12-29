module.exports = async function ({
  openExpense,
  fail,
  p,
  submit,
  ep,
  assert,
  get,
  writes,
  reopen,
  tally,
  log,
}) {
  await openExpense();
  await fail({ after: true });
  await p.evaluate(() => (window.failRead = true));
  await submit();
  await ep(/Sem confirmação/);
  assert.equal((await get('finance')).length, 3);
  assert.equal((await writes()).length, 1);
  assert.ok(await p.isVisible('#financeModal'));
  await submit();
  await ep(/Recarregue/);
  assert.equal((await writes()).length, 1);
  await reopen();
  assert.equal((await tally())[1], 'R$ 700,00');
  await openExpense({ fDescription: 'Clique duplo' });
  await fail({ error: null, pause: true });
  await p.evaluate(() => {
    const f = document.querySelector('#financeForm');
    f.requestSubmit();
    f.requestSubmit();
  });
  await p.waitForFunction(() => typeof window.resumeWrite === 'function');
  assert.equal((await writes()).length, 1);
  assert.equal((await tally())[1], 'R$ 700,00');
  assert.ok(await p.locator('#financeModal').evaluate((el) => el.inert));
  await p.evaluate(() => window.resumeWrite());
  await p.waitForSelector('#financeModal', { state: 'hidden' });
  assert.equal((await writes()).length, 1);
  assert.equal((await tally())[1], 'R$ 600,00');
  await reopen();
  assert.equal((await get('finance')).filter((f) => f.description === 'Clique duplo').length, 1);
  log('Servidor gravou, resposta e consulta falharam. Reenvio bloqueado e envio duplo evitado');
};
