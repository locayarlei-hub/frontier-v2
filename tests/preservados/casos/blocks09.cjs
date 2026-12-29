module.exports = async function ({
  useReserve,
  p,
  reopen,
  assert,
  tally,
  open,
  options,
  closeForm,
  protegerSaldo,
  log,
  newReserve,
  confirmEntry,
  entry,
  get,
  run,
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

  const empty = ['R$ 2.200,00', 'R$ 0,00', 'R$ 2.200,00', 'R$ 800,00'];
  assert.deepEqual(await tally(), empty);
  await open();
  assert.deepEqual(await options(), ['']);
  await closeForm();
  await protegerSaldo(spent.id, { fAmount: '800,01' }, /800,00/);
  await protegerSaldo(planned.id);
  await protegerSaldo(planned.id, { fStatus: 'completed', fDate: '2026-05-20' });
  log('Saldo zero recusa nova seleção, aumento, edição para paga e confirmação normal');
  await tamper(planned.id, {}, ['reserveKey']);
  await protegerSaldo(planned.id);
  await tamper(planned.id, {}, ['reserveUse']);
  await protegerSaldo(planned.id);
  log('Antigas bloqueadas sem gravações');
  await newReserve({ fAmount: '0,01' });
  assert.equal((await tally())[1], 'R$ 0,01');
  await confirmEntry(planned.id);
  await reopen();
  assert.equal((await entry(planned.id)).status, 'completed');
  assert.equal((await entry(planned.id)).date, '2026-05-20');
  assert.deepEqual(await tally(), ['R$ 2.199,99', 'R$ 0,00', 'R$ 2.199,99', 'R$ 800,01']);
  assert.equal((await get('finance')).filter((x) => x.type === 'expense').length, 2);
  await run('realizeFinance', planned.id);
  assert.deepEqual(await tally(), ['R$ 2.199,99', 'R$ 0,00', 'R$ 2.199,99', 'R$ 800,01']);
  log('Reposição e novo clique com 1 centavo, débito único');
};
