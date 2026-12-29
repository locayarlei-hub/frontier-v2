module.exports = async function ({
  useReserve,
  p,
  reopen,
  newReserve,
  b,
  open,
  closeForm,
  protegerSaldo,
  edit,
  unlink,
  save,
  confirmEntry,
  assert,
  entry,
  tally,
  log,
}) {
  const planned = await useReserve({
    fAmount: '0,01',
    fStatus: 'planned',
    fDate: '2026-05-25',
    fDescription: 'Futuro',
  });
  const spent = await useReserve({ fAmount: '800' });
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

  await newReserve({ fAccount: b, fAmount: '100' });
  await open();
  const bKey = await p
    .locator('#fUseReserveTarget option')
    .filter({ hasText: '(B)' })
    .getAttribute('value');
  await closeForm();
  await tamper(planned.id, { reserveKey: bKey });
  await protegerSaldo(planned.id);
  await protegerSaldo(planned.id, { fDate: '2026-05-20', fStatus: 'completed' });
  await tamper(planned.id, { reserveKey: spent.reserveKey }, ['reserveTarget']);
  await protegerSaldo(planned.id, null, /incompleta/);
  await edit(planned.id);
  await unlink();
  await save();
  await confirmEntry(planned.id);
  await reopen();
  assert.equal((await entry(planned.id)).status, 'completed');
  assert.equal((await tally())[1], 'R$ 100,00');
  log('Chave divergente, vínculo incompleto e desvinculação explícita');
};
