import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Script } from 'node:vm';

// As funções são privadas da IIFE. Na cópia em memória exportamos só os cálculos,
// antes da inicialização da interface. O código das funções é o do aplicativo.
const fonte = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
const marco = '/* PUBLIC API */';
assert.equal(fonte.split(marco).length, 2, 'Confira o ponto de inicialização de js/app.js');
const script = new Script(
  fonte.replace(
    marco,
    `
window.calculos = {parseMoney, splitInstallmentCents, debtEquivalentInstallments,
  addMonths, daysUntil, accountBalance, physicalBalanceTotal, availableBalanceTotal,
  reserveBuckets, realizedTotalCents, projectProgress, bookProgress, habitDueOn};
return;`,
  ),
  { filename: 'js/app.js' },
);
function calculos(finance = [], accounts = []) {
  const window = { FrontierBackend: { blankState: () => ({ finance, accounts }) } };
  script.runInNewContext({ window });
  return window.calculos;
}

test('Valores brasileiros com milhares, vírgula, sinal e espaços', () => {
  const { parseMoney } = calculos();
  for (const [entrada, valor] of [
    ['R$ 1.234,56', 1234.56],
    ['1.000', 1000],
    ['-0,01', -0.01],
    ['37.90', 37.9],
    ['', 0],
    [Infinity, 0],
  ]) {
    assert.equal(parseMoney(entrada), valor, String(entrada));
  }
});

test('PAR-001 · parcelas preservam o total e distribuem os centavos na ordem', () => {
  const { splitInstallmentCents } = calculos();
  assert.deepEqual(Array.from(splitInstallmentCents(10001, 3)), [3334, 3334, 3333]);
  for (const n of [1, 2, 3, 7, 12, 36, 600]) {
    for (const total of [n, n + 1, 2 * n - 1, 10001, 1250000]) {
      const parcelas = splitInstallmentCents(total, n);
      assert.equal(parcelas.length, n);
      assert.equal(
        parcelas.reduce((s, v) => s + v, 0),
        total,
      );
      assert.ok(parcelas.every((v) => Number.isInteger(v) && v > 0));
      assert.ok(parcelas.every((v, i) => i === 0 || v <= parcelas[i - 1]));
      assert.ok(parcelas[0] - parcelas.at(-1) <= 1);
    }
  }
});

test('DIV-003 · um centavo abaixo do limite ainda não quita a próxima parcela', () => {
  const { debtEquivalentInstallments } = calculos();
  const divida = {
    registeredBalance: 100.01,
    totalInstallments: 4,
    paidInstallmentsBase: 1,
    installmentAmount: 33.34,
  };
  for (const [pago, n] of [
    [0, 0],
    [33.33, 0],
    [33.34, 1],
    [66.67, 1],
    [66.68, 2],
    [100, 2],
    [100.01, 3],
  ])
    assert.equal(debtEquivalentInstallments(divida, pago), n, String(pago));
});

test('REC-001 · datas no fim de mês e em ano bissexto', () => {
  const { addMonths } = calculos();
  assert.equal(addMonths('2024-01-31', 1), '2024-02-29');
  assert.equal(addMonths('2026-01-31', 1), '2026-02-28');
  assert.equal(addMonths('2026-01-31', 2), '2026-03-31');
  assert.equal(addMonths('2026-12-31', 1), '2027-01-31');
});

test('Agenda · dias de calendário, inclusive nas viradas de mês, ano e horário de verão', () => {
  const { daysUntil } = calculos();
  assert.equal(daysUntil(''), null);
  assert.equal(daysUntil(null), null);
  for (const [base, destino, dias] of [
    ['2026-05-20', '2026-05-19', -1],
    ['2026-05-20', '2026-05-20', 0],
    ['2026-01-31', '2026-02-01', 1],
    ['2026-12-31', '2027-01-01', 1],
    ['2024-02-28', '2024-03-01', 2],
    ['2026-02-28', '2026-03-01', 1],
    ['2018-11-03', '2018-11-05', 2],
    ['2019-02-16', '2019-02-18', 2],
  ]) {
    assert.equal(daysUntil(destino, base), dias, base + ' → ' + destino);
  }
});

test('FIN-002 · transferência conserva o patrimônio e move somente o saldo entre contas', () => {
  const a = { id: 'a', initial: 100 },
    b = { id: 'b', initial: 20 };
  const f = calculos(
    [{ type: 'transfer', accountId: 'a', toAccountId: 'b', amount: 30.25 }],
    [a, b],
  );
  assert.equal(f.accountBalance(a), 69.75);
  assert.equal(f.accountBalance(b), 50.25);
  assert.equal(f.physicalBalanceTotal(), 120);
  assert.equal(f.availableBalanceTotal(), 120);
});

test('FIN-003 · previsões e saídas futuras não entram no custo realizado da série', () => {
  const { realizedTotalCents } = calculos();
  assert.equal(
    realizedTotalCents([
      { amount: 0.1 },
      { amount: 0.2 },
      { amount: 80, status: 'planned' },
      { amount: 10, date: '2999-01-01' },
    ]),
    30,
  );
});

test('RES-001 · gastar a reserva uma única vez conserva o disponível', () => {
  const dados = [
    { type: 'income', amount: 3000 },
    { type: 'reserve', amount: 800, reserveTarget: 'Curso' },
    { type: 'expense', amount: 400, reserveTarget: 'Curso', reserveUse: true },
  ];
  const f = calculos(dados);
  assert.equal(f.physicalBalanceTotal(), 2600);
  assert.equal(f.reserveBuckets()[0].balance, 400);
  assert.equal(f.availableBalanceTotal(), 2200);
});

test('Projetos · progresso por horas e tarefas concluídas', () => {
  const { projectProgress } = calculos();
  assert.equal(projectProgress({ trackMode: 'hours', current: 1.5, target: 6 }), 25);
  assert.equal(projectProgress({ trackMode: 'hours', current: 7, target: 6 }), 100);
  assert.equal(
    projectProgress({ milestones: [{ done: true }], tasks: [{ done: false }, { done: false }] }),
    33,
  );
});

test('Livros · progresso limitado e leitura sem total de páginas', () => {
  const { bookProgress } = calculos();
  assert.equal(bookProgress({ currentPage: 2, totalPages: 3 }), 67);
  assert.equal(bookProgress({ currentPage: 9, totalPages: 8 }), 100);
  assert.equal(bookProgress({ currentPage: 5 }), 0);
  assert.equal(bookProgress({ status: 'Concluído' }), 100);
});

test('Hábitos · dias programados e pausa da rotina', () => {
  const { habitDueOn } = calculos();
  const h = { days: [1, 3, 5] };
  assert.equal(habitDueOn(h, '2026-05-20'), true);
  assert.equal(habitDueOn(h, '2026-05-21'), false);
  assert.equal(habitDueOn({ ...h, active: false }, '2026-05-20'), false);
});
