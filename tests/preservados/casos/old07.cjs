module.exports = async function ({
  useReserve,
  p,
  reserve,
  reopen,
  protegerAporte,
  change,
  assert,
  entry,
  tally,
  log,
}) {
  await useReserve();
  await p.evaluate((id) => {
    const k = Object.keys(localStorage).find((k) => k.startsWith('frontier_data_')),
      s = JSON.parse(localStorage.getItem(k));
    s.finance.find((x) => x.id === id).amount = 300;
    for (let f of s.finance)
      if (f.type === 'expense') {
        delete f.reserveUse;
        delete f.reserveKey;
      }
    localStorage.setItem(k, JSON.stringify(s));
  }, reserve.id);
  await reopen();
  await protegerAporte(reserve.id, { fAmount: '290' }, '400,00');
  await protegerAporte(reserve.id, null, '400,00');
  await change(reserve.id, { fAmount: '400,00' });
  await reopen();
  assert.equal((await entry(reserve.id)).amount, 400);
  assert.equal((await tally())[1], 'R$ 0,00');
  log('Registro antigo incompatível: recusa piorar o saldo, permite reparar');
};
