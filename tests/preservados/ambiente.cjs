const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const apoio = require('./apoio.cjs');
const raiz = path.resolve(__dirname, '../..');
const origem = 'https://frontier.test';
const tipos = {
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.html': 'text/html',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
};

// A configuração da instalação fica fora dos dois modos de teste.
async function isolar(contexto, simulado) {
  const config = simulado
    ? fs.readFileSync(path.join(__dirname, 'supabase-simulado.js'))
    : 'window.FRONTIER_CONFIG = { SUPABASE_URL: "", SUPABASE_ANON_KEY: "" };';
  await contexto.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== origem) return route.abort();
    const nome = url.pathname.slice(1) || 'index.html';
    if (nome === 'js/config.js') {
      return route.fulfill({ contentType: tipos['.js'], body: config });
    }
    if (
      !/^(index\.html|manifest\.webmanifest|(?:css|js|icons)\/[\w.-]+|css\/fonts\/[\w-]+\.woff2)$/.test(
        nome,
      )
    ) {
      return route.abort();
    }
    const arquivo = path.join(raiz, nome);
    const contentType = tipos[path.extname(nome)];
    if (!contentType || !fs.existsSync(arquivo)) return route.abort();
    return route.fulfill({ contentType, body: fs.readFileSync(arquivo) });
  });
}

async function preparar(p, simulado, log) {
  await p.clock.setFixedTime(new Date('2026-05-20T12:00:00Z'));
  await p.goto(origem + '/');
  await p.waitForFunction(
    (modo) => window.FrontierBackend?.mode === modo,
    simulado ? 'supabase' : 'local',
  );

  const click = (s) => p.locator(s).first().click();
  const txt = async (s) => (await p.locator(s).first().textContent()).replace(/\s+/g, ' ');
  const val = (id) => p.inputValue('#' + id);
  const run = (fn, ...args) => p.evaluate(([fn, args]) => window.Frontier[fn](...args), [fn, args]);
  const state = () =>
    p.evaluate((simulado) => {
      if (simulado) {
        const db = JSON.parse(localStorage.getItem('db') || '{}');
        return Object.fromEntries(
          Object.entries(db).map(([k, v]) => [
            k === 'finance_entries' ? 'finance' : k,
            v.map((r) => r.payload),
          ]),
        );
      }
      const key = Object.keys(localStorage).find((k) => k.startsWith('frontier_data_'));
      return JSON.parse(localStorage.getItem(key));
    }, simulado);
  const get = async (k) => (await state())[k];
  const entry = async (id) => (await get('finance')).find((f) => f.id === id);
  const tally = () =>
    Promise.all(
      ['finBalance', 'finReserve', 'finAvailable', 'finExpense'].map((k) => txt('#' + k)),
    );
  const finance = async () => {
    await run('openPagePublic', 'finance');
    await run('openFinanceSection', 'movements');
  };
  const reopen = async () => {
    await p.reload();
    await p.waitForSelector('#appShell');
    await finance();
  };
  const input = async (fields) => {
    for (const [key, value] of Object.entries(fields)) {
      const el = p.locator('#' + key);
      if (await el.evaluate((e) => e.tagName === 'SELECT')) {
        await el.selectOption(typeof value === 'number' ? { index: value } : value);
      } else await el.fill(String(value));
    }
  };
  const acaoExtrato = async (id, acao) => {
    const item = p.locator(`#financeRows [data-entry-id="${id}"]`);
    if (!(await item.locator('details[open]').count())) await item.locator('summary').click();
    await item.locator(`[data-entry-action="${acao}"]`).click();
  };
  const edit = async (id) => {
    await acaoExtrato(id, 'edit');
    await p.waitForSelector('#financeModal');
  };
  const save = async () => {
    await click('#financeSubmitBtn');
    await p.locator('#financeModal').waitFor({ state: 'hidden' });
    assert.equal(await p.isVisible('#financeModal'), false, await txt('#toastStack'));
  };
  const open = () => click('#finance button:has-text("+ Movimentação")');
  const add = async (fields) => {
    await open();
    await input(fields);
    await save();
    return (await get('finance'))[0];
  };
  const account = async (name) => {
    await run('openAccountModal');
    await input({ aName: name, aInitial: '0' });
    await click('#accountForm .primary');
    await p.waitForSelector('#accountModal', { state: 'hidden' });
    return (await get('accounts')).find((x) => x.name === name).id;
  };

  if (!simulado) {
    await click('[data-auth-tab=register]');
    await input({
      registerName: 'Teste',
      registerEmail: 'example@frontier.test',
      registerPassword: 'demo123',
      registerPassword2: 'demo123',
    });
    await click('#registerForm button[type=submit]');
  }
  await p.waitForSelector('#appShell');
  await finance();
  const a = await account('A'),
    b = await account('B');
  const income = await add({
    fType: 'income',
    fAccount: a,
    fDescription: 'Salário teste',
    fAmount: '3000',
  });
  const reserve = await add({
    fType: 'reserve',
    fAccount: a,
    fCategory: 'Outro',
    fReserveTarget: 'Curso',
    fDescription: 'Reserva curso',
    fAmount: '800',
  });
  assert.equal(reserve.reserveTarget, 'Curso');
  assert.equal(reserve.amount, 800);
  assert.equal(reserve.accountId, a);
  const useReserve = (opts = {}) =>
    add({
      fDescription: 'Saída do curso',
      fAmount: '400',
      fAccount: a,
      fUseReserveTarget: 1,
      ...opts,
    });
  const unlink = async () => {
    await p.selectOption('#fUseReserveTarget', { label: 'Não usar reserva' });
    assert.equal(await val('fUseReserveTarget'), '');
  };
  return {
    assert,
    p,
    log,
    click,
    txt,
    val,
    run,
    state,
    get,
    entry,
    finance,
    reopen,
    tally,
    input,
    acaoExtrato,
    edit,
    save,
    open,
    add,
    account,
    a,
    b,
    income,
    reserve,
    useReserve,
    unlink,
  };
}

module.exports = async function executar(browser, caso, mobile, t) {
  const contexto = await browser.newContext({
    serviceWorkers: 'block',
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    ...(mobile ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : {}),
  });
  try {
    await isolar(contexto, caso.simulado);
    const p = await contexto.newPage();
    p.setDefaultTimeout(8000);
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));

    const verificar = require('./casos/' + caso.nome + '.cjs');
    const passos = [];
    const dados = await preparar(p, caso.simulado, (...args) => passos.push(args.join(' ')));
    try {
      await verificar({ ...dados, ...apoio(dados) });
      assert.deepEqual(errors, []);
    } catch (erro) {
      for (const passo of passos) t.diagnostic(passo);
      throw erro;
    }
  } finally {
    await contexto.close();
  }
};
