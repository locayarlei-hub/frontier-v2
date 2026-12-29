module.exports = async function ({
  run,
  click,
  input,
  p,
  get,
  snapshot,
  open,
  assert,
  errorMsg,
  closeForm,
  finance,
  txt,
  setSeries,
  save,
  del,
  series,
  reopen,
  log,
}) {
  await run('openFinanceSection', 'debts');
  await click('[data-open-debt]:visible');
  await input({
    debtCreditor: 'Teste',
    debtName: 'Acordo',
    debtOriginal: '500',
    debtBalance: '500',
    debtInstallmentAmount: '100',
    debtInstallments: '5',
    debtNextDate: '2026-05-20',
  });
  await click('#debtSubmitBtn');
  await p.waitForSelector('#debtModal', { state: 'hidden' });
  let id = (await get('debts'))[0].id;
  await run('openFinanceSection', 'movements');

  const failLocal = async () =>
    p.evaluate(() => {
      window.calls = [];
      document.querySelector('#toastStack').replaceChildren();
      const backend = window.FrontierBackend;
      const save = backend.saveState;
      backend.saveState = async () => {
        window.calls.push(1);
        backend.saveState = save;
        throw new DOMException('quota', 'QuotaExceededError');
      };
    });
  const base = await snapshot();
  await open();
  await input({
    fDescription: 'Pagamento',
    fCategory: 'Dívidas',
    fSourceId: id,
    fUseReserveTarget: 1,
    fAmount: '100',
  });
  await failLocal();
  await click('#financeSubmitBtn');
  assert.match(await errorMsg(), /espaço/);
  assert.deepEqual(await snapshot(), base);
  await closeForm();
  await finance();
  assert.deepEqual(await snapshot(), base);
  assert.equal(await txt('#debtOutstanding'), 'R$ 500,00');
  await p.evaluate(() => {
    const backend = window.FrontierBackend,
      save = backend.saveState;
    window.calls = [];
    backend.saveState = async (...args) => {
      window.calls.push(1);
      return save(...args);
    };
  });
  await setSeries({ fAmount: '100', fCategory: 'Dívidas', fSourceId: id });
  await save();
  assert.equal(await p.evaluate(() => window.calls.length), 1);
  assert.equal((await get('debts'))[0].balance, 300);
  const after = await snapshot();
  await failLocal();
  await del((await series())[0].id);
  assert.match(await errorMsg(), /espaço/);
  await finance();
  assert.deepEqual(await snapshot(), after);
  await reopen();
  assert.deepEqual(await snapshot(), after);
  log(
    'Falha no armazenamento local não alterou a reserva, a dívida nem a série. Uma única gravação conjunta',
  );
};
