import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import { iniciar, abrir, aba, dados, recarregar } from './apoio/navegador.mjs';

let ambiente;
before(async (t) => {
  ambiente = await iniciar(t);
});
const base = {
  id: 'd1',
  name: 'Notebook',
  creditor: 'Loja Central',
  originalAmount: 1800,
  registeredBalance: 900,
  balance: 900,
  installmentAmount: 150,
  status: 'Em dia',
  priority: 'medium',
  accountId: 'a',
  totalInstallments: 12,
  paidInstallments: 6,
  paidInstallmentsBase: 6,
  nextDueDate: '2026-05-20',
  baseNextDueDate: '2026-05-20',
};
const acao = (tipo) => '#debt-card-d1 [data-debt-action="' + tipo + '"]';
const texto = async (p, seletor) => (await p.textContent(seletor)).replace(/\s+/g, ' ').trim();
const lista = '#debtsGrid [data-debt-id]';
const historico = '#debtHistoryBody';
async function visitar(p) {
  await aba(p, 'finance');
  await p.click('[data-finance-section=debts]');
  await p.evaluate(async () => {
    await globalThis.document.fonts.ready;
  });
}
async function preparar(t, debts = [base], finance = []) {
  const p = await abrir(t, ambiente, { celular: true });
  await p.emulateMedia({ reducedMotion: 'reduce' });
  const estado = {
    ...(await dados(p)),
    accounts: [{ id: 'a', name: 'Conta principal', type: 'Corrente', initial: 2000 }],
    debts,
    finance,
  };
  await p.evaluate(async (data) => {
    const b = globalThis.FrontierBackend;
    await b.saveState(await b.getCurrentUser(), data);
  }, estado);
  await recarregar(p);
  await visitar(p);
  return { p, estado };
}
test('Dívidas · abertas por vencimento, sem data e quitadas, sem mudar a ordem gravada', async (t) => {
  const quitada = {
    ...base,
    id: 'd2',
    name: 'Curso',
    status: 'Quitada',
    balance: 0,
    registeredBalance: 0,
    nextDueDate: '',
    baseNextDueDate: '',
  };
  const atrasada = {
    ...base,
    id: 'd3',
    name: 'Oficina',
    balance: 40,
    registeredBalance: 40,
    nextDueDate: '2026-05-16',
    baseNextDueDate: '2026-05-16',
  };
  const semData = {
    ...base,
    id: 'd4',
    name: 'Acordo',
    nextDueDate: '',
    baseNextDueDate: '',
    totalInstallments: 0,
    installmentAmount: 0,
    status: 'Renegociada',
  };
  const { p, estado } = await preparar(t, [quitada, semData, base, atrasada]);
  assert.deepEqual(await p.locator(lista + ' h3').allTextContents(), [
    'Oficina',
    'Notebook',
    'Acordo',
    'Curso',
  ]);
  assert.equal(await texto(p, '#debtOutstanding'), 'R$ 1.840,00');
  assert.equal(await texto(p, '#debtMonthly'), 'R$ 300,00');
  assert.equal(await texto(p, '#debtActive'), '3');
  assert.equal(await texto(p, '#debtActiveSub'), '1 dívida em atraso');
  assert.equal(await texto(p, '#debtNextAmount'), 'R$ 40,00');
  assert.match(await p.innerText('#debt-card-d4'), /Sem vencimento/);
  assert.match(await p.innerText('#debt-card-d3'), /Em atraso/);
  assert.match(await p.innerText('#debt-card-d1'), /Vence hoje/);
  assert.equal(await p.locator('#debt-card-d2 [data-debt-action=pay]').count(), 0);
  await p.click('#debt-card-d3 [data-debt-action=pay]');
  assert.match(await p.inputValue('#debtPaymentAmount'), /40,00/);
  await p.keyboard.press('Escape');
  assert.deepEqual(await dados(p), estado);
});
test('Dívidas · filtros combinados, busca vazia, limpeza e atalho para o próximo vencimento', async (t) => {
  const { p, estado } = await preparar(t, [
    base,
    {
      ...base,
      id: 'd2',
      name: 'Curso',
      note: 'Idiomas',
      priority: 'high',
      status: 'Renegociada',
      nextDueDate: '2026-06-01',
      baseNextDueDate: '2026-06-01',
    },
  ]);
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.press('#showDebtFilters', 'Enter');
  assert.equal(await p.locator('#debtSearch:focus').count(), 1);
  await p.fill('#debtSearch', 'idiomas');
  await p.selectOption('#debtPriorityFilter', 'high');
  await p.selectOption('#debtStatusFilter', 'Quitada');
  assert.match(await p.innerText('#debtsGrid'), /Nenhuma dívida com estes filtros/);
  await p.selectOption('#debtStatusFilter', 'Renegociada');
  await p.click('#closeDebtFilters');
  assert.equal(await p.locator(lista + ' h3').innerText(), 'Curso');
  assert.match(await p.innerText('#debtApplied'), /idiomas/);
  assert.equal(await texto(p, '#debtOutstanding'), 'R$ 1.800,00');
  await p.press('#debtNext', 'Enter');
  assert.equal(await p.locator('#debt-card-d1:focus').count(), 1);
  assert.equal(await p.locator(lista).count(), 2);
  await p.click('#showDebtFilters');
  await p.fill('#debtSearch', 'Notebook');
  await p.press('#closeDebtFilters', 'Enter');
  await p.press('#removeDebtFilters', 'Space');
  assert.equal(await p.locator('#showDebtFilters:focus').count(), 1);
  assert.equal(await p.locator(lista).count(), 2);
  assert.deepEqual(await dados(p), estado);
});
test('Dívidas · pagamento parcial, parcela completa e quitação refletem no extrato após recarregar', async (t) => {
  const { p } = await preparar(t);
  for (const [valor, saldo, parcelas, vencimento] of [
    ['75', 825, 6, '2026-05-20'],
    ['75', 750, 7, '2026-06-20'],
    ['750', 0, 12, ''],
  ]) {
    await p.tap(acao('pay'));
    await p.fill('#debtPaymentAmount', valor);
    await p.tap('#debtPaymentForm [type=submit]');
    await p.waitForSelector('#debtPaymentModal', { state: 'hidden' });
    const [d] = (await dados(p)).debts;
    assert.deepEqual([d.balance, d.paidInstallments, d.nextDueDate], [saldo, parcelas, vencimento]);
  }
  await recarregar(p);
  await visitar(p);
  assert.equal(await texto(p, '#debtOutstanding'), 'R$ 0,00');
  assert.equal(await texto(p, '#debtsTitle'), 'Quitadas');
  assert.equal(await p.locator(acao('pay')).count(), 0);
  await p.tap(acao('history'));
  assert.equal(await p.locator('#debtHistoryBody [data-payment-id]').count(), 3);
  assert.match(await texto(p, historico), /100%/);
  await p.keyboard.press('Escape');
  await p.tap('[data-finance-section=movements]');
  assert.equal(await texto(p, '#finBalance'), 'R$ 1.100,00');
  assert.equal(await p.locator('#financeRows [data-entry-id]').count(), 3);
});
test('Dívidas · histórico distingue previsão e pagamento, exclusão confirmada recalcula o saldo', async (t) => {
  const finance = ['completed', 'planned'].map((status, i) => ({
    id: 'f' + i,
    type: 'expense',
    description: 'Parcela',
    sourceType: 'debt',
    sourceId: 'd1',
    category: 'Dívidas',
    date: '2026-05-20',
    amount: i ? 300 : 150,
    accountId: 'a',
    status,
  }));
  const { p } = await preparar(
    t,
    [{ ...base, balance: 750, paidInstallments: 7, nextDueDate: '2026-06-20' }],
    finance,
  );
  await p.press(acao('history'), 'Enter');
  assert.deepEqual(
    await p
      .locator(historico + ' dd')
      .evaluateAll((items) => items.map((e) => e.textContent.replace(/\s+/g, ' '))),
    ['R$ 750,00', '58% · 7/12 parcelas', 'R$ 150,00', 'R$ 300,00'],
  );
  const excluir = '[data-delete-payment=f0]';
  p.once('dialog', (d) => d.dismiss());
  await p.click(excluir);
  assert.equal((await dados(p)).finance.length, 2);
  p.once('dialog', (d) => d.accept());
  await p.click(excluir);
  await p.waitForSelector(excluir, { state: 'detached' });
  assert.equal(await texto(p, '#debtOutstanding'), 'R$ 900,00');
  assert.equal(await p.locator('#debtHistoryModal .close-btn:focus').count(), 1);
  await recarregar(p);
  await visitar(p);
  const estado = await dados(p);
  assert.deepEqual(
    estado.finance.map((f) => f.id),
    ['f1'],
  );
  assert.equal(estado.debts[0].paidInstallments, 6);
  assert.equal(await texto(p, '#debtNextDue'), '20/05/2026');
});
test('Dívidas · editar e excluir o cadastro pelo teclado preserva o pagamento em Finanças', async (t) => {
  const registro = {
    id: 'f',
    type: 'expense',
    description: 'Parcela',
    sourceType: 'debt',
    sourceId: 'd1',
    category: 'Dívidas',
    date: '2026-05-20',
    amount: 10,
    accountId: 'a',
    status: 'completed',
  };
  const { p } = await preparar(t, [{ ...base, balance: 890 }], [registro]);
  await p.press(acao('details'), 'Space');
  assert.equal(await p.getAttribute(acao('details'), 'aria-expanded'), 'true');
  await p.press(acao('edit'), 'Enter');
  await p.keyboard.press('Escape');
  assert.equal(await p.locator(acao('edit') + ':focus').count(), 1);
  await p.press(acao('edit'), 'Enter');
  await p.fill('#debtName', 'Computador');
  await p.press('#debtSubmitBtn', 'Enter');
  await p.waitForSelector('#debtModal', { state: 'hidden' });
  assert.equal(await p.innerText(lista + ' h3'), 'Computador');
  await p.press(acao('details'), 'Enter');
  p.once('dialog', (d) => d.accept());
  await p.press(acao('delete'), 'Enter');
  await p.waitForSelector(lista, { state: 'detached' });
  await recarregar(p);
  await visitar(p);
  assert.match(await p.innerText('#debtsGrid'), /Nenhuma dívida cadastrada/);
  assert.deepEqual((await dados(p)).finance, [registro]);
  await p.tap('#newDebt');
  assert.ok(await p.isVisible('#debtModal'));
});
test('Dívidas · quatro temas e cinco larguras com o pagamento visível antes de rolar', async (t) => {
  const { p } = await preparar(t);
  for (const tema of ['dark', 'light', 'barbie', 'kuromi']) {
    await aba(p, 'settings');
    await p.selectOption('#settingsTheme', tema);
    await p.click('#settingsForm button[type=submit]');
    await p.getByText('Preferências salvas.', { exact: true }).last().waitFor();
    await visitar(p);
    for (const [width, height] of [
      [320, 640],
      [390, 844],
      [768, 1024],
      [1024, 768],
      [1440, 900],
    ]) {
      await p.setViewportSize({ width, height });
      const bottom = (await p.locator('#mobileNav').boundingBox())?.y ?? height;
      const btn = await p.locator(acao('pay')).boundingBox();
      assert.ok(btn.y >= 0 && btn.y + btn.height <= bottom, tema + ' ' + width);
      assert.ok(btn.height >= 44 && btn.x >= 0 && btn.x + btn.width <= width);
      assert.equal(await p.locator('html').evaluate((el) => el.scrollWidth), width);
      if (width === 1440) assert.ok((await p.locator('#debtOutstanding').boundingBox()).x < btn.x);
    }
    await p.setViewportSize({ width: 390, height: 844 });
  }
});
test('Dívidas · nomes longos e valores grandes cabem em 320 px com texto a 200%', async (t) => {
  const name = '<b>Teste</b>' + 'A'.repeat(90);
  const { p } = await preparar(t, [
    {
      ...base,
      name,
      creditor: name,
      note: name,
      balance: 1000000.99,
      registeredBalance: 1000000.99,
    },
  ]);
  await p.setViewportSize({ width: 320, height: 640 });
  await p.locator('html').evaluate((el) => {
    el.style.fontSize = '200%';
  });
  await p.press(acao('details'), 'Enter');
  assert.equal(await p.innerText(lista + ' h3'), name);
  for (const selector of [
    '#financeDebtsPanel',
    '#debtFilters',
    '#debtHistoryModal',
    '#debtPaymentModal',
    '#debtModal',
  ]) {
    if (selector === '#debtFilters') await p.press('#showDebtFilters', 'Enter');
    if (selector === '#debtHistoryModal') await p.press(acao('history'), 'Enter');
    if (selector === '#debtPaymentModal') await p.press(acao('pay'), 'Enter');
    if (selector === '#debtModal') await p.press(acao('edit'), 'Enter');
    const el = p.locator(selector.endsWith('Modal') ? selector + ' .modal-card' : selector);
    assert.ok(await el.evaluate((e) => e.scrollWidth <= e.clientWidth + 1), selector);
    assert.equal(await p.locator('html').evaluate((e) => e.scrollWidth), 320);
    if (selector.endsWith('Modal')) await p.keyboard.press('Escape');
  }
});
