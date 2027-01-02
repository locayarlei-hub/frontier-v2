import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import { abrir, iniciar, aba, dados, recarregar } from './apoio/navegador.mjs';

let ambiente;
before(async (t) => {
  ambiente = await iniciar(t);
});
const hoje = '2026-05-20';
const painel = {
  projects: [
    {
      id: 'p1',
      name: 'Reforma',
      category: 'Casa',
      status: 'Em andamento',
      deadline: hoje,
      tasks: [
        { text: 'Cotação', done: true },
        { text: 'Receber entrega', done: false },
      ],
    },
  ],
  debts: [
    {
      id: 'd1',
      name: 'Notebook',
      creditor: 'Loja',
      balance: 900,
      installmentAmount: 150,
      nextDueDate: hoje,
    },
  ],
  habits: [{ id: 'h1', name: 'Caminhar', active: true }],
  calendar: [
    { id: 'c1', title: 'Consulta', date: hoje, type: 'Pessoal' },
    { id: 'c2', title: 'Reunião', date: '2026-06-03' },
  ],
  accounts: [{ id: 'a', name: 'Principal', initial: 100 }],
  finance: [
    ['income', 4000, 'Salário', 'Trabalho'],
    ['expense', 1250, 'Aluguel', 'Moradia'],
    ['reserve', 650, 'Férias', 'Viagem'],
    ['expense', 120, 'Internet', 'Moradia'],
  ].map(([type, amount, description, category], i) => ({
    id: 'f' + i,
    type,
    amount,
    description,
    category,
    accountId: 'a',
    sourceType: 'manual',
    date: i === 3 ? '2026-05-22' : hoje,
    status: i === 3 ? 'planned' : 'paid',
    ...(type === 'reserve' ? { reserveTarget: 'Férias' } : {}),
  })),
};

async function carregar(p, exemplo = painel) {
  const estado = { ...(await dados(p)), ...exemplo };
  await p.evaluate(async (d) => {
    const backend = globalThis.FrontierBackend;
    await backend.saveState(await backend.getCurrentUser(), d);
  }, estado);
  await recarregar(p);
  await p.waitForSelector('#dashboardContent');
  await p.evaluate(async () => {
    await globalThis.document.fonts.ready;
  });
  return estado;
}

test('Visão Geral · disponível, total, reservas, previsões e fluxo têm bases distintas', async (t) => {
  const p = await abrir(t, ambiente);
  const estado = await carregar(p);
  for (const [id, valor] of [
    ['dashAvailable', '2.200,00'],
    ['dashBalance', '2.850,00'],
    ['dashReserved', '650,00'],
  ]) {
    assert.equal((await p.innerText('#' + id)).replaceAll('\u00a0', ' '), 'R$ ' + valor);
  }
  assert.match(await p.innerText('#dashboardReview'), /2\.750,00/);
  assert.match(await p.innerText('#dashboardCalendar'), /Previsão · R\$\s120,00/);
  assert.match(await p.innerText('#dashExpenseChart'), /Moradia · 100%/);
  assert.deepEqual(
    await p
      .locator('#dashCashChart .overview-track span')
      .evaluateAll((barras) => barras.map((el) => el.style.width)),
    ['100%', '31.25%'],
  );
  const cartao = p.locator('#dashboard .overview-balance');
  const tamanho = await cartao.boundingBox();
  await p.getByRole('button', { name: 'Ocultar saldo' }).press('Enter');
  assert.equal(await p.isVisible('#overviewAmounts'), false);
  assert.ok(await p.isVisible('#balanceHidden'));
  assert.deepEqual(await cartao.boundingBox(), tamanho);
  const foco = await p.locator('#toggleBalance:focus-visible').evaluate((el) => {
    const estilo = globalThis.getComputedStyle(el);
    return (
      estilo.outlineStyle !== 'none' &&
      parseFloat(estilo.outlineOffset) + parseFloat(estilo.outlineWidth) <= 0
    );
  });
  assert.ok(foco, 'O foco deve ficar dentro do botão, sem cobrir o título.');
  await p.getByRole('button', { name: 'Mostrar saldo' }).press('Space');
  assert.ok(await p.isVisible('#overviewAmounts'));
  await recarregar(p);
  assert.deepEqual(await dados(p), estado);
});

test('Visão Geral · atalhos de teclado abrem a data, o projeto e a dívida corretos', async (t) => {
  const p = await abrir(t, ambiente);
  const estado = await carregar(p);
  await p.emulateMedia({ reducedMotion: 'reduce' });
  for (const origem of ['#dashboardToday [data-overview=project]', '#dashProjectChart button']) {
    await p.press(origem, 'Enter');
    assert.equal(await p.innerText('#projectDetailTitle'), 'Reforma');
    await p.keyboard.press('Escape');
    assert.equal(await p.locator(origem + ':focus').count(), 1);
  }
  await p.locator('#dashboardCalendar button').filter({ hasText: 'Reunião' }).press('Enter');
  assert.match(await p.innerText('#calendarMonthTitle'), /junho de 2026/);
  assert.match(await p.innerText('#calendarSelectedEvents'), /Reunião/);
  await aba(p, 'dashboard');
  await p.press('#dashboardToday [data-overview=calendar]', 'Enter');
  assert.match(await p.innerText('#calendarSelectedEvents'), /Consulta/);
  await aba(p, 'dashboard');
  await p.click('.overview-balance [data-page-link=finance]');
  await p.click('[data-finance-section=debts]');
  await p.click('#showDebtFilters');
  await p.fill('#debtSearch', 'outra dívida');
  await aba(p, 'dashboard');
  await p.press('#dashboardToday [data-overview=debt]', 'Enter');
  assert.ok(await p.isVisible('#financeDebtsPanel'));
  assert.equal(await p.locator('#debt-card-d1:focus').count(), 1);
  assert.deepEqual(await dados(p), estado);
});

test('Visão Geral · quatro temas, prioridades do dia e largura no celular e no computador', async (t) => {
  const p = await abrir(t, ambiente, { celular: true });
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await carregar(p);
  for (const tema of ['dark', 'light', 'barbie', 'kuromi']) {
    await aba(p, 'settings');
    await p.selectOption('#settingsTheme', tema);
    await p.click('#settingsForm button[type=submit]');
    await p.getByText('Preferências salvas.', { exact: true }).last().waitFor();
    await aba(p, 'dashboard');
    for (const [width, height] of [
      [390, 844],
      [768, 1024],
      [1440, 900],
    ]) {
      await p.setViewportSize({ width, height });
      const boxes = await p
        .locator('#dashboardToday .today-item')
        .evaluateAll((rows) => rows.map((row) => row.getBoundingClientRect().toJSON()));
      const saldo = await p.locator('#dashboard .overview-balance').boundingBox();
      const rodape = await p.locator('#mobileNav').boundingBox();
      assert.equal(boxes.length, 4);
      assert.ok(boxes.at(-1).bottom <= (rodape?.y ?? height), tema + ' ' + width);
      if (width === 1440) assert.ok(saldo.x > boxes[0].right);
      else assert.ok(saldo.y + saldo.height < boxes[0].top);
      assert.equal(await p.locator('html').evaluate((el) => el.scrollWidth), width);
    }
    await p.setViewportSize({ width: 390, height: 844 });
  }
});

test('Visão Geral · estado inicial, saldo de abertura e texto longo a 200% em 320 px', async (t) => {
  const p = await abrir(t, ambiente, { celular: true });
  await p.setViewportSize({ width: 320, height: 640 });
  assert.ok(await p.isVisible('#dashboardEmpty'));
  await p.click('#dashboardEmpty .primary');
  assert.ok(await p.isVisible('#projectModal'));
  await p.keyboard.press('Escape');
  await carregar(p, { accounts: [{ id: 'a', name: 'Principal', initial: -1234567.89 }] });
  assert.match(await p.innerText('#dashAvailable'), /-R\$\s1\.234\.567,89/);
  assert.equal(await p.innerText('#todaySummaryBadge'), 'Tudo em ordem');
  const title = '<b>Compra</b> ' + 'M'.repeat(80);
  await carregar(p, { calendar: [{ id: 'c1', title, date: hoje }] });
  assert.equal(await p.innerText('#todaySummaryBadge'), '1 item');
  assert.equal(await p.innerText('#dashboardToday b'), title);
  await p.locator('html').evaluate((el) => {
    el.style.fontSize = '200%';
  });
  assert.equal(await p.locator('html').evaluate((el) => el.scrollWidth), 320);
  assert.ok(
    await p
      .locator('#dashboard article')
      .evaluateAll((items) => items.every((el) => el.scrollWidth <= el.clientWidth + 1)),
  );
});

test('Visão Geral · mais de dez itens, conclusão pelo teclado e retorno ao hábito', async (t) => {
  const p = await abrir(t, ambiente);
  const calendar = Array.from({ length: 11 }, (_, i) => ({
    id: 'c' + i,
    title: 'Leitura ' + i,
    date: hoje,
  }));
  await carregar(p, { calendar, habits: painel.habits });
  assert.equal(await p.innerText('#todaySummaryBadge'), '12 itens');
  assert.equal(await p.locator('#dashboardToday button').count(), 12);
  await p.press('#dashboardToday .action', 'Enter');
  // O último item saiu da lista. O foco fica no vizinho em vez de saltar para outra seção.
  await p.waitForSelector('#dashboardToday button:last-child:focus');
  assert.match(await p.innerText('#dashboardToday button:focus'), /Leitura 10/);
  assert.equal(await p.innerText('#todaySummaryBadge'), '11 itens');
  await p.press('#dashboardHabits .done', 'Space');
  await p.waitForSelector('#dashboardHabits [aria-pressed=false]:focus');
  assert.equal(await p.locator('#dashboardToday button').count(), 12);
});
