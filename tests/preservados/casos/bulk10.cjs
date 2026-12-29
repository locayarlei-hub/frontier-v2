module.exports = async function ({
  db,
  tally,
  setSeries,
  fail,
  submit,
  ep,
  connection,
  assertUnchanged,
  assert,
  writes,
  save,
  reopen,
  series,
  openExpense,
  rejected,
  get,
  log,
}) {
  const base = await db(),
    before = await tally();
  await setSeries({ fAmount: '100', fDate: '2026-03-20', fRepeatCount: '3' });
  await fail();
  await submit();
  await ep(connection);
  await assertUnchanged(base, before);
  assert.equal((await writes()).length, 1);
  assert.equal((await writes())[0].ids.length, 3);
  await fail({ after: true });
  await save();
  assert.equal((await writes()).length, 1);
  await reopen();
  assert.equal((await series()).length, 3);
  assert.equal((await tally())[1], 'R$ 500,00');
  await openExpense({ fInstallments: '3', fAmount: '100,01', fDate: '2026-03-20' });
  await fail({ error: rejected });
  await submit();
  await ep(connection);
  assert.equal((await writes())[0].ids.length, 3);
  assert.equal((await get('finance')).length, 5);
  await fail({ skip: 1 });
  await save();
  const rows = (await get('finance')).filter((f) => f.installment);
  assert.deepEqual(
    rows.map((f) => f.amount),
    [33.34, 33.34, 33.33],
  );
  assert.equal((await writes()).length, 1);
  await reopen();
  assert.equal((await tally())[1], 'R$ 399,99');
  log('Recorrências e parcelas em pedido único. Recusa total, resposta perdida e valores exatos');
};
