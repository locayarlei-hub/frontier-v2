import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import { abrir, iniciar, aba, dados, recarregar } from './apoio/navegador.mjs';

let ambiente;
before(async (t) => {
  ambiente = await iniciar(t);
});

const contas = [
  { id: 'a', name: 'Principal', type: 'Corrente', initial: 0 },
  { id: 'b', name: 'Carteira', type: 'Dinheiro', initial: 0 },
];
const movimentos = [
  ['income', 4100, 'Salário', 'Trabalho', 5],
  ['expense', 900, 'Aluguel', 'Moradia', 7],
  ['expense', 350, 'Mercado', 'Alimentação', 11],
  ['reserve', 650, 'Férias', 'Viagem', 17],
  ['expense', 120, 'Internet', 'Moradia', 22],
].map(([type, amount, description, category, d], i) => ({
  id: 'm' + i,
  type,
  amount,
  description,
  category,
  date: '2026-05-' + String(d).padStart(2, '0'),
  status: i === 4 ? 'planned' : 'completed',
  accountId: i === 2 ? 'b' : 'a',
  sourceType: 'manual',
  ...(type === 'reserve' ? { reserveTarget: 'Férias', reserveGoal: 2000 } : {}),
}));
async function preparar(t, { finance = movimentos, accounts = contas, celular = false } = {}) {
  const p = await abrir(t, ambiente, { celular });
  await p.emulateMedia({ reducedMotion: 'reduce' });
  const estado = { ...(await dados(p)), accounts, finance };
  await p.evaluate(async (d) => {
    const b = globalThis.FrontierBackend;
    await b.saveState(await b.getCurrentUser(), d);
  }, estado);
  await recarregar(p);
  await aba(p, 'finance');
  await p.evaluate(async () => {
    await globalThis.document.fonts.ready;
  });
  return { p, estado };
}
const valores = (p, ...ids) =>
  Promise.all(ids.map(async (id) => (await p.textContent('#' + id)).replace(/\s+/g, ' ')));
const linha = (id) => '#financeRows [data-entry-id="' + id + '"]';
const saldos = (p) => valores(p, 'finBalance', 'finReserve', 'finAvailable');
const totais = ['R$ 2.850,00', 'R$ 650,00', 'R$ 2.200,00'];
const largura = async (p) => p.locator('html').evaluate((el) => el.scrollWidth);

test('Finanças · extrato em ordem de data, saldos e contas antes e depois de ocultar', async (t) => {
  const { p, estado } = await preparar(t);
  assert.deepEqual(await saldos(p), totais);
  assert.deepEqual(await valores(p, 'finIncome', 'finExpense'), ['R$ 4.100,00', 'R$ 1.250,00']);
  assert.deepEqual(await p.locator('#financeRows summary b').allTextContents(), [
    'Internet',
    'Férias',
    'Mercado',
    'Aluguel',
    'Salário',
  ]);
  assert.match(await p.innerText(linha('m4')), /Prevista/);
  assert.doesNotMatch(await p.innerText(linha('m4')), /−/);
  assert.match(await p.innerText(linha('m2')), /− R\$\s350,00/);
  assert.match(await p.innerText('#financePieChart'), /1\.250,00/);
  const box = await p.locator('#financeMovementsPanel .overview-balance').boundingBox();
  await p.press('#toggleFinanceBalance', 'Space');
  assert.equal(await p.isVisible('#financeAmounts'), false);
  assert.equal(await p.locator('#accountsStrip .account-amount:visible').count(), 0);
  assert.deepEqual(await p.locator('#financeMovementsPanel .overview-balance').boundingBox(), box);
  await p.press('#toggleFinanceBalance', 'Enter');
  assert.ok(await p.isVisible('#finBalance'));
  await p.press('#goAccounts', 'Enter');
  assert.equal(await p.locator('#accountsTitle:focus').count(), 1);
  assert.equal(await p.locator('#accountsStrip .account-amount:visible').count(), 4);
  await p.click('.finance-accounts button');
  assert.ok(await p.isVisible('#accountModal'));
  await p.keyboard.press('Escape');
  assert.deepEqual(await dados(p), estado);
});

test('Finanças · sete filtros combinados, previsão, resultado vazio e limpeza', async (t) => {
  const { p, estado } = await preparar(t, { celular: true });
  await p.tap('#showFinFilters');
  assert.equal(await p.locator('#finSearch:focus').count(), 1);
  await p.fill('#finSearch', 'Internet');
  await p.fill('#finMonth', '2026-05');
  for (const [id, value] of [
    ['Type', 'expense'],
    ['Category', 'Moradia'],
    ['Account', 'a'],
    ['Nature', 'single'],
    ['Status', 'planned'],
  ])
    await p.selectOption('#fin' + id, value);
  await p.tap('#closeFinFilters');
  assert.equal(await p.innerText('#financeCount'), '1 registro');
  assert.equal(await p.locator('#financeRows summary b').innerText(), 'Internet');
  assert.match(await p.innerText('#finApplied'), /Internet/);
  assert.deepEqual(await saldos(p), totais);
  assert.deepEqual(await valores(p, 'finIncome', 'finExpense'), ['R$ 0,00', 'R$ 0,00']);
  assert.match(await p.innerText('#financePieChart'), /Sem gastos/);
  await p.tap('#showFinFilters');
  await p.fill('#finMonth', '2026-04');
  assert.match(await p.innerText('#financeRows'), /Nenhuma movimentação com estes filtros/);
  await p.tap('#closeFinFilters');
  await p.tap('#removeFinFilters');
  assert.equal(await p.innerText('#financeCount'), '5 registros');
  assert.deepEqual(await valores(p, 'finIncome', 'finExpense'), ['R$ 4.100,00', 'R$ 1.250,00']);
  assert.deepEqual(await dados(p), estado);
});

test('Finanças · detalhe por teclado, edição mantém o filtro e a recarga preserva o lançamento', async (t) => {
  const { p } = await preparar(t);
  await p.press('#showFinFilters', 'Enter');
  await p.selectOption('#finAccount', 'b');
  await p.press('#closeFinFilters', 'Enter');
  assert.equal(await p.locator('#financeRows summary').count(), 1);
  await p.press(linha('m2') + ' summary', 'Enter');
  assert.match(await p.innerText(linha('m2')), /Carteira/);
  const editar = linha('m2') + ' [data-entry-action=edit]';
  await p.press(editar, 'Enter');
  await p.keyboard.press('Escape');
  assert.equal(await p.locator(editar + ':focus').count(), 1);
  await p.press(editar, 'Enter');
  await p.fill('#fDescription', 'Feira do bairro');
  await p.click('#financeSubmitBtn');
  await p.waitForSelector('#financeModal', { state: 'hidden' });
  assert.equal(await p.inputValue('#finAccount'), 'b');
  assert.equal(await p.locator('#financeRows summary b').innerText(), 'Feira do bairro');
  assert.deepEqual(await saldos(p), totais);
  assert.deepEqual(await valores(p, 'finIncome', 'finExpense'), ['R$ 0,00', 'R$ 350,00']);
  await recarregar(p);
  await aba(p, 'finance');
  assert.match(await p.innerText(linha('m2')), /Feira do bairro/);
  assert.deepEqual(await saldos(p), totais);
});

test('Finanças · Reservas exibe metas, uso e conta sem alterar Movimentações ou Dívidas', async (t) => {
  const gasto = {
    ...movimentos[2],
    accountId: 'a',
    reserveUse: true,
    reserveTarget: 'Férias',
    reserveAccountId: 'a',
    reserveSourceType: 'manual',
  };
  const { p, estado } = await preparar(t, {
    finance: movimentos.map((f) => (f.id === gasto.id ? gasto : f)),
    celular: true,
  });
  await p.tap('[data-finance-section=reserves]');
  const card = p.locator('#reserveGoalsGrid article');
  assert.match(await card.innerText(), /Férias/);
  assert.match(await card.innerText(), /Principal/);
  assert.match(await card.innerText(), /300,00/);
  assert.match(await card.innerText(), /15% da meta/);
  assert.match(await card.innerText(), /350,00/);
  await p.tap('#addReserve');
  assert.equal(await p.inputValue('#fType'), 'reserve');
  await p.keyboard.press('Escape');
  await p.tap('[data-finance-section=debts]');
  assert.ok(await p.isVisible('#financeDebtsPanel'));
  assert.equal(await p.isVisible('#financeReservesPanel'), false);
  await p.tap('[data-finance-section=movements]');
  assert.deepEqual(await saldos(p), ['R$ 2.850,00', 'R$ 300,00', 'R$ 2.550,00']);
  assert.deepEqual(await dados(p), estado);
});

test('Finanças · quatro temas, primeira tela e todos os valores sem rolagem lateral', async (t) => {
  const { p } = await preparar(t, { celular: true });
  for (const tema of ['dark', 'light', 'barbie', 'kuromi']) {
    await aba(p, 'settings');
    await p.selectOption('#settingsTheme', tema);
    await p.click('#settingsForm button[type=submit]');
    await p.getByText('Preferências salvas.', { exact: true }).last().waitFor();
    await aba(p, 'finance');
    for (const [width, height, min] of [
      [320, 640, 1],
      [390, 844, 4],
      [768, 1024, 4],
      [1440, 900, 5],
    ]) {
      await p.setViewportSize({ width, height });
      const bottom = (await p.locator('#mobileNav').boundingBox())?.y ?? height;
      const linhas = await p
        .locator('#financeRows summary')
        .evaluateAll((rows) => rows.map((row) => row.getBoundingClientRect().toJSON()));
      const disponivel = await p.locator('#finAvailable').boundingBox();
      assert.equal(await largura(p), width, tema);
      assert.ok(linhas.filter((l) => l.bottom <= bottom).length >= min, tema + ' ' + width);
      assert.ok(linhas.every((l) => l.x >= 0 && l.right <= width));
      assert.ok(disponivel.y + disponivel.height < bottom);
      if (width === 1440) assert.ok(disponivel.x + disponivel.width < linhas[0].x);
    }
    await p.setViewportSize({ width: 390, height: 844 });
  }
});

test('Finanças · primeiro acesso e textos longos em 320 px com fonte a 200%', async (t) => {
  const { p } = await preparar(t, { finance: [], accounts: [], celular: true });
  await p.setViewportSize({ width: 320, height: 640 });
  assert.match(await p.innerText('#financeRows'), /Registre a primeira/);
  await p.tap('[data-finance-section=reserves]');
  assert.match(await p.innerText('#reserveGoalsGrid'), /Nenhuma reserva/);
  const nome = '<b>Teste</b>' + 'A'.repeat(90);
  const { p: q } = await preparar(t, {
    finance: [{ ...movimentos[3], description: nome, reserveTarget: nome, amount: 1000000.99 }],
    accounts: [{ ...contas[0], name: nome }],
    celular: true,
  });
  await q.setViewportSize({ width: 320, height: 640 });
  await q.locator('html').evaluate((el) => {
    el.style.fontSize = '200%';
  });
  await q.press('#financeRows summary', 'Enter');
  assert.equal(await q.innerText('#financeRows summary b'), nome);
  for (const seletor of ['#financeRows', '#financeFilters', '#financeReservesPanel']) {
    if (seletor === '#financeFilters') await q.press('#showFinFilters', 'Enter');
    if (seletor === '#financeReservesPanel')
      await q.press('[data-finance-section=reserves]', 'Enter');
    assert.ok(
      await q.locator(seletor).evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      seletor,
    );
    assert.equal(await largura(q), 320, seletor);
  }
});
