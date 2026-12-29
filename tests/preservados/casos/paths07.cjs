module.exports = async function ({
  useReserve,
  snapshot,
  b,
  protegerAporte,
  reserve,
  reopen,
  assert,
  change,
  tally,
  entry,
  log,
}) {
  await useReserve();
  const before = await snapshot();
  for (const fields of [
    { fAccount: b },
    { fReserveTarget: 'Outro destino' },
    { fType: 'income' },
    { fStatus: 'planned' },
    { fDate: '2026-05-21' },
    { fCategory: 'Casa' },
  ])
    await protegerAporte(reserve.id, fields, '400,00');
  await reopen();
  assert.deepEqual(await snapshot(), before);
  await change(reserve.id, {
    fDescription: 'Descrição editada',
    fReserveTarget: ' CURSO ',
    fReserveGoal: '1000,00',
  });
  assert.deepEqual(await tally(), before.totals);
  assert.equal((await entry(reserve.id)).description, 'Descrição editada');
  log('Edição de dados sem alterar a cobertura permitida');
};
