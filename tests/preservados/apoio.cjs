module.exports = function apoio({
  click,
  edit,
  input,
  save,
  add,
  a,
  get,
  tally,
  p,
  entry,
  assert,
  val,
  log,
  open,
  reopen,
  run,
  txt,
}) {
  const delBtn = (id) => '#financeRows button[onclick*="deleteFinance(\'' + id + '\')"]';
  const del = async (id) => {
    await click(delBtn(id));
  };
  const closeForm = () => click('#financeForm [data-close]');
  const change = async (id, changes) => {
    await edit(id);
    await input(changes);
    await save();
  };
  const newReserve = async (opts = {}) =>
    add({
      fType: 'reserve',
      fAccount: a,
      fCategory: 'Outro',
      fReserveTarget: 'Curso',
      fDescription: 'Aporte extra',
      fAmount: '100',
      ...opts,
    });
  const snapshot = async () => ({
    finance: await get('finance'),
    projects: await get('projects'),
    debt: await get('debts'),
    totals: await tally(),
  });

  const dialogs = [];
  const dialogo = { aceitar: true };
  p.on('dialog', async (d) => {
    dialogs.push(d.message());
    if (dialogo.aceitar) await d.accept();
    else await d.dismiss();
  });
  const watch = async () =>
    p.evaluate(() => {
      const backend = window.FrontierBackend;
      window.writes = [];
      if (!backend.observed) {
        for (const name of ['saveState', 'upsertEntity', 'deleteEntity']) {
          const fn = backend[name];
          backend[name] = async function (...xs) {
            window.writes.push(name);
            return fn.apply(this, xs);
          };
        }
        backend.observed = true;
      }
    });
  const errorMsg = async () =>
    (await p.locator('#toastStack .toast.error div').last().innerText()).replace(/\s+/g, ' ');

  const verifyUnlinked = async (old) => {
    const f = await entry(old.id);
    for (let key of [
      'reserveUse',
      'reserveKey',
      'reserveTarget',
      'reserveAccountId',
      'reserveSourceType',
      'reserveSourceId',
      'reserveGoal',
    ])
      assert.equal(Object.hasOwn(f, key), false, key + ' persisted');
    for (let key of [
      'amount',
      'accountId',
      'type',
      'sourceType',
      'sourceId',
      'date',
      'category',
      'status',
      'description',
      'note',
      'createdAt',
      'nature',
      'groupId',
      'installment',
      'installments',
    ])
      assert.deepEqual(f[key], old[key], key + ' changed');
    assert.equal((await get('finance')).filter((x) => x.id === old.id).length, 1);
  };

  const checkSelected = async (f) => {
    assert.ok(await p.isVisible('#fUseReserveTarget'));
    assert.equal(await val('fUseReserveTarget'), f.reserveKey);
  };
  const assertTotals = async (expected) => assert.deepEqual(await tally(), expected);

  const protegerAporte = async (id, fields, min, used = '400,00') => {
    const before = await snapshot(),
      n = dialogs.length;
    await watch();
    if (fields) {
      await edit(id);
      await input(fields);
      await click('#financeSubmitBtn');
      assert.equal(await p.isVisible('#financeModal'), true);
    } else await del(id);
    assert.equal(dialogs.length, n);
    assert.deepEqual(await p.evaluate(() => window.writes), []);
    assert.deepEqual(await snapshot(), before);
    const msg = await errorMsg();
    assert.ok(msg.includes('pelo menos R$ ' + min + ' neste aporte'), msg);
    assert.ok(msg.includes('R$ ' + used + ' em despesas'), msg);
    if (fields) await closeForm();
    log('Bloqueado', fields || 'exclusão', 'mínimo', min, 'sem gravações');
  };

  const setSeries = async (opts = {}) => {
    await open();
    await input({
      fDescription: 'Curso recorrente',
      fAmount: '500,00',
      fAccount: a,
      fUseReserveTarget: 1,
      fNature: 'recurring',
      fRecurring: 'monthly',
      fRepeatCount: '2',
      fDate: '2026-04-20',
      ...opts,
    });
  };
  const series = async (name = 'Curso recorrente') =>
    (await get('finance'))
      .filter((e) => e.description === name)
      .sort((x, y) => x.occurrence - y.occurrence);
  const confirmBtn = (id) => '#financeRows button[onclick*="realizeFinance(\'' + id + '\')"]';
  const confirmEntry = async (id) => {
    await click(confirmBtn(id));
  };

  const refused = async (sum, balance, caption = 'Curso') => {
    const before = await snapshot();
    await watch();
    await click('#financeSubmitBtn');
    assert.ok(await p.isVisible('#financeModal'));
    const msg = await errorMsg();
    assert.ok(
      msg.includes('R$ ' + sum) && msg.includes('R$ ' + balance) && msg.includes(caption),
      msg,
    );
    assert.deepEqual(await p.evaluate(() => window.writes), []);
    assert.deepEqual(await snapshot(), before);
    log('Série recusada sem gravar', msg);
  };
  const ensureUnchanged = async (before) => {
    await reopen();
    assert.deepEqual(await snapshot(), before);
  };
  const seriesStatuses = async (statuses) => {
    let rows = await series();
    assert.deepEqual(
      rows.map((x) => x.status),
      statuses,
    );
    assert.equal(new Set(rows.map((x) => x.id)).size, rows.length);
    assert.equal(new Set(rows.map((x) => x.groupId)).size, 1);
    assert.ok(
      rows.every(
        (f) => f.type === 'expense' && f.reserveUse && f.reserveKey === rows[0].reserveKey,
      ),
    );
    return rows;
  };

  const protegerSaldo = async (id, editFields, expected = /apenas R\$ 0,00/) => {
    const before = await snapshot();
    await watch();
    if (editFields) {
      await edit(id);
      await input(editFields);
      await click('#financeSubmitBtn');
      assert.ok(await p.isVisible('#financeModal'));
    } else await confirmEntry(id);
    assert.match(await errorMsg(), expected);
    assert.deepEqual(await p.evaluate(() => window.writes), []);
    assert.deepEqual(await snapshot(), before);
    if (editFields) await closeForm();
    await reopen();
    assert.deepEqual(await snapshot(), before);
  };
  const options = () =>
    p.locator('#fUseReserveTarget option').evaluateAll((opts) => opts.map((o) => o.value));
  const advance = async () => {
    await p.clock.setFixedTime(new Date('2026-05-26T12:00:00Z'));
    await reopen();
  };

  const fail = async (opts = {}) =>
    p.evaluate(
      (opts) => {
        window.calls.length = 0;
        document.querySelector('#toastStack').replaceChildren();
        window.fault = opts;
      },
      {
        table: 'finance_entries',
        error: { code: '', message: 'TypeError: Failed to fetch' },
        ...opts,
      },
    );
  const writes = () => p.evaluate(() => window.calls);
  const submit = async (selector = '#financeSubmitBtn') => {
    await click(selector);
  };
  const history = async (id) => {
    await run('openFinanceSection', 'debts');
    await run('openDebtHistory', id);
  };
  const payBtn = '#debtPaymentForm .primary';

  const db = async () => p.evaluate(() => JSON.parse(localStorage.getItem('db')));
  const assertUnchanged = async (before, expected) => {
    assert.deepEqual(await db(), before);
    assert.deepEqual(await tally(), expected);
  };
  const noSuccess = async () =>
    assert.equal(await p.locator('#toastStack .toast.success').count(), 0);
  const ep = async (re) => {
    assert.match(await errorMsg(), re);
    await noSuccess();
  };
  const description = 'Pagamento de teste';
  const openExpense = async (fields = {}) => {
    await open();
    await input({
      fDescription: description,
      fAmount: '100',
      fAccount: a,
      fUseReserveTarget: 1,
      ...fields,
    });
  };
  const startPay = async (id) => {
    await run('openFinanceSection', 'debts');
    await run('openDebtPayment', id);
    await p.waitForSelector('#debtPaymentModal');
  };
  const expectPay = async (id, val, count) => {
    assert.equal(await txt('#debtOutstanding'), 'R$ ' + val + ',00');
    assert.equal((await get('finance')).filter((f) => f.sourceId === id).length, count);
  };
  const connection = /Não foi possível salvar/;
  const rejected = { code: '42501', message: 'rejected' };
  return {
    db,
    openExpense,
    fail,
    submit,
    ep,
    connection,
    assertUnchanged,
    description,
    closeForm,
    rejected,
    confirmEntry,
    del,
    setSeries,
    writes,
    series,
    startPay,
    payBtn,
    expectPay,
    history,
    change,
    snapshot,
    errorMsg,
    confirmBtn,
    refused,
    ensureUnchanged,
    seriesStatuses,
    watch,
    newReserve,
    protegerAporte,
    dialogo,
    dialogs,
    assertTotals,
    checkSelected,
    verifyUnlinked,
    options,
    protegerSaldo,
    advance,
  };
};
