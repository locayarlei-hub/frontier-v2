import assert from 'node:assert/strict';
import { before, suite, test } from 'node:test';
import {
  iniciar,
  abrir,
  criarConta,
  aba,
  dados,
  preencher,
  recarregar,
} from './apoio/navegador.mjs';

let ambiente;
before(async (t) => {
  ambiente = await iniciar(t);
});

async function buscar(p, termo, tipo) {
  await p.fill('#globalSearch', termo);
  const item = p
    .locator('#globalSearchResults button')
    .filter({ has: p.locator('small', { hasText: tipo + ' •' }) });
  await item.waitFor();
  assert.equal(await item.count(), 1);
  await item.click();
}

async function criarNota(p) {
  await aba(p, 'notes');
  await p.click('#notes [onclick*="newNote"]');
  await preencher(p, {
    noteTitle: 'Rascunho Azul',
    noteTags: 'pessoal, estudo',
    noteContent: 'Lista de materiais',
  });
  await p.getByText('Salvo automaticamente', { exact: true }).waitFor();
}

async function verificarSaida(p, tipo, id, valor) {
  await aba(p, 'finance');
  const { finance } = await dados(p);
  assert.equal(finance.length, 1);
  const [saida] = finance;
  assert.equal(saida.type, 'expense');
  assert.equal(saida.sourceType, tipo);
  assert.equal(saida.sourceId, id);
  assert.equal(saida.amount, valor);
  assert.equal(
    (await p.innerText('#finExpense')).replace(/\s/g, ' '),
    'R$ ' + valor.toFixed(2).replace('.', ','),
  );
}

suite('Autenticação local', () => {
  test('recusa confirmação divergente e senha incorreta, mantém sessão válida e permite sair', async (t) => {
    const p = await abrir(t, ambiente, { cadastrar: false });
    const email = 'ana@frontier.test';
    await criarConta(p, email, 'outra123');
    assert.match(await p.innerText('#registerMessage'), /não coincidem/);
    assert.equal(await p.isVisible('#appShell'), false);
    await criarConta(p);
    await recarregar(p);
    await p.click('#logoutBtn');
    await p.waitForSelector('#loginEmail');
    await preencher(p, { loginEmail: email, loginPassword: 'errada123' });
    await p.click('#loginForm [type=submit]');
    await p.waitForSelector('#loginMessage.error');
    assert.match(await p.innerText('#loginMessage'), /inválidos/);
    assert.equal(await p.isVisible('#appShell'), false);
    await p.click('#forgotPasswordBtn');
    assert.match(await p.innerText('#loginMessage'), /Supabase/);
    await p.fill('#loginPassword', 'exemplo123');
    await p.click('#loginForm [type=submit]');
    await p.waitForSelector('#appShell');
    assert.equal(await p.textContent('#sideUserEmail'), email);
  });

  test('contas no mesmo navegador têm notas separadas e cadastro duplicado é recusado', async (t) => {
    const p = await abrir(t, ambiente);
    await criarNota(p);
    await p.click('#logoutBtn');
    await p.waitForSelector('#loginEmail');
    await p.click('[data-auth-tab=register]');
    await preencher(p, {
      registerName: 'Outra',
      registerEmail: 'ANA@frontier.test',
      registerPassword: 'exemplo123',
      registerPassword2: 'exemplo123',
    });
    await p.click('#registerForm button[type=submit]');
    await p.waitForSelector('#registerMessage.error');
    assert.match(await p.innerText('#registerMessage'), /Já existe/);
    await criarConta(p, 'bia@frontier.test');
    assert.deepEqual((await dados(p)).notes, []);
    await aba(p, 'notes');
    assert.doesNotMatch(await p.innerText('#notesList'), /Rascunho Azul/);
    await p.click('#logoutBtn');
    await p.waitForSelector('#loginEmail');
    await preencher(p, { loginEmail: 'ana@frontier.test', loginPassword: 'exemplo123' });
    await p.click('#loginForm [type=submit]');
    await p.waitForSelector('#appShell');
    assert.equal((await dados(p)).notes[0].title, 'Rascunho Azul');
  });
});

test('Notas · salvamento automático, etiquetas, pesquisa por conteúdo e exclusão', async (t) => {
  const p = await abrir(t, ambiente);
  await criarNota(p);
  await p.click('#notePinBtn');
  await recarregar(p);
  await buscar(p, 'materiais', 'Nota');
  assert.equal(await p.inputValue('#noteTitle'), 'Rascunho Azul');
  assert.equal(await p.innerText('#noteContent'), 'Lista de materiais');
  const [nota] = (await dados(p)).notes;
  assert.deepEqual(nota.tags, ['pessoal', 'estudo']);
  assert.equal(nota.pinned, true);
  p.once('dialog', (dialog) => dialog.accept());
  await p.click('#noteDeleteBtn');
  await recarregar(p);
  assert.deepEqual((await dados(p)).notes, []);
});

test('Projetos e Estudos · edição, progresso por horas, painel e remoção da sessão', async (t) => {
  const p = await abrir(t, ambiente);
  await aba(p, 'projects');
  await p.click('#projects [onclick*="openProjectWizard"]');
  await p.click('.type-card[onclick*="learning"]');
  await p.click('#projectNextBtn');
  await preencher(p, { wpName: 'Idiomas', wpDeadline: '2026-11-20' });
  await p.click('#projectNextBtn');
  await p.fill('#wpTarget', '6');
  await p.click('#projectNextBtn');
  await p.click('#projectNextBtn');
  await p.click('#projectsGrid .project-card');
  await p.click('[onclick*="openProjectEdit"]');
  await p.fill('#peName', 'Curso de Italiano');
  await p.click('#projectEditForm .primary');
  await p.click('[data-close="projectDetailModal"]');
  await aba(p, 'studies');
  await p.click('#studies [onclick*="openStudyModal"]');
  await p.selectOption('#studyProject', { label: 'Curso de Italiano' });
  await preencher(p, { studySubject: 'Leitura', studyMinutes: '90', studyScore: '80' });
  await p.click('#studyForm .primary');
  await recarregar(p);
  assert.equal(await p.innerText('#dashProgress'), '25%');
  await aba(p, 'studies');
  assert.match(await p.innerText('#studyProjects'), /Curso de Italiano[\s\S]*25%/);
  assert.equal(await p.innerText('#studyHoursTotal'), '1.5h');
  assert.equal(await p.innerText('#studyScoreAvg'), '80.0%');
  p.once('dialog', (d) => d.accept());
  await p.click('#studyRows [onclick*="deleteStudySession"]');
  await recarregar(p);
  assert.equal(await p.innerText('#dashProgress'), '0%');
  assert.equal((await dados(p)).studySessions.length, 0);
});

test('Agenda e Notificações · seleção do dia e leitura persistente', async (t) => {
  const p = await abrir(t, ambiente);
  await aba(p, 'calendar');
  await p.click('#calendarGrid [aria-label="21/05/2026"]');
  await p.click('#calendar [onclick*="openSelectedCalendarModal"]');
  assert.equal(await p.inputValue('#calDate'), '2026-05-21');
  await p.fill('#calTitle', 'Encontro do clube');
  await p.click('#calendarSubmitBtn');
  await p.click('#calendarGrid [aria-label="20/05/2026"]');
  assert.doesNotMatch(await p.innerText('#calendarSelectedEvents'), /Encontro/);
  await p.click('#calendarGrid [aria-label="21/05/2026"]');
  assert.match(await p.innerText('#calendarSelectedEvents'), /Encontro do clube/);
  await aba(p, 'alerts');
  const titulo = await p.innerText('#alertsList .unread h4');
  assert.match(titulo, /Encontro do clube/);
  await p.click('#alertsList .unread button');
  await recarregar(p);
  await aba(p, 'alerts');
  await p.selectOption('#notificationFilter', 'unread');
  assert.equal(await p.locator('#alertsList .notification-card').count(), 0);
  await p.selectOption('#notificationFilter', 'read');
  assert.equal(await p.innerText('#alertsList .read h4'), titulo);
  assert.match(await p.innerText('#notificationSummary'), /^0 não lida/);
  await t.test('Agenda · dia 21 é amanhã quando hoje é dia 20', () => {
    assert.equal(titulo, 'Amanhã: Encontro do clube');
  });
});

test('Agenda · prazo e próximos compromissos acompanham o dia local em São Paulo', async (t) => {
  const p = await abrir(t, ambiente);
  await aba(p, 'calendar');
  await p.click('#calendar [onclick*="openCalendarModal"]');
  await preencher(p, { calTitle: 'Oficina', calDate: '2026-05-23' });
  await p.click('#calendarSubmitBtn');
  await p.locator('#calendarModal').waitFor({ state: 'hidden' });

  // Às 23h59 em São Paulo o dia já virou em UTC.
  for (const [horario, avisos, proximo] of [
    ['2026-05-20T23:59:59-03:00', [], true],
    ['2026-05-21T00:00:00-03:00', ['Oficina em 2 dias'], true],
    ['2026-05-22T23:59:59-03:00', ['Amanhã: Oficina'], true],
    ['2026-05-23T00:00:00-03:00', ['Hoje: Oficina'], true],
    ['2026-05-24T00:00:00-03:00', [], false],
  ]) {
    await p.clock.setFixedTime(new Date(horario));
    await recarregar(p);
    // À meia-noite local, o registro sai de Em breve e aparece uma única vez em Hoje.
    const hoje = horario.startsWith('2026-05-23');
    assert.equal(
      (await p.innerText('#dashboardCalendar')).includes('Oficina'),
      proximo && !hoje,
      horario,
    );
    assert.equal((await p.innerText('#dashboardToday')).includes('Oficina'), hoje, horario);
    assert.equal(
      await p
        .locator('#dashboardCalendar, #dashboardToday')
        .getByText('Oficina', { exact: true })
        .count(),
      Number(proximo),
      horario,
    );
    await aba(p, 'calendar');
    assert.equal((await p.innerText('#calendarUpcoming')).includes('Oficina'), proximo, horario);
    await aba(p, 'alerts');
    assert.deepEqual(await p.locator('#alertsList h4').allTextContents(), avisos, horario);
  }
});

async function carregarDia(p, registros) {
  const estado = { ...(await dados(p)), ...registros };
  await p.evaluate(async (novo) => {
    const api = globalThis.FrontierBackend;
    await api.saveState(await api.getCurrentUser(), novo);
  }, estado);
  await recarregar(p);
  return estado;
}

for (const [largura, inicio] of [
  [320, 'monday'],
  [390, 'sunday'],
]) {
  test(`Agenda móvel · sete colunas e navegação por toque em ${largura} px`, async (t) => {
    const p = await abrir(t, ambiente, { celular: true });
    await p.setViewportSize({ width: largura, height: 844 });
    const larguraPagina = () => p.locator('html').evaluate((el) => el.scrollWidth);
    const titulo = 'Revisão do projeto ' + 'A'.repeat(80);
    const calendar = [titulo, 'Consulta', 'Entrega', 'Reunião'].map((title, i) => ({
      id: 'evento-' + i,
      date: '2026-05-20',
      title,
    }));
    await aba(p, 'settings');
    await p.selectOption('#settingsWeekStart', inicio);
    await p.click('#settingsForm button[type=submit]');
    await p.getByText('Preferências salvas.', { exact: true }).waitFor();
    await carregarDia(p, { calendar });
    assert.equal(await larguraPagina(), largura);
    await aba(p, 'calendar');

    const dias = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    if (inicio === 'monday') dias.push(dias.shift());
    const semana = p.locator('#calendarWeekHeader span');
    assert.deepEqual(await semana.allTextContents(), dias);
    assert.equal(await p.locator('#calendarGrid .cal-day').count(), 42);
    assert.equal(await larguraPagina(), largura);
    const colunas = await semana.evaluateAll((els) =>
      els.map((el) => el.getBoundingClientRect().x + el.getBoundingClientRect().width / 2),
    );
    const datas = await p
      .locator('#calendarGrid .cal-day')
      .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()));
    for (const [i, data] of datas.entries()) {
      assert.ok(data.left >= 0 && data.right <= largura && data.width >= 24);
      assert.ok(Math.abs(data.x + data.width / 2 - colunas[i % 7]) < 1);
    }
    for (const seta of ['#calendarPrev', '#calendarNext']) {
      const caixa = await p.locator(seta).boundingBox();
      assert.ok(caixa.x >= 0 && caixa.x + caixa.width <= largura);
      assert.ok(caixa.width >= 44 && caixa.height >= 44);
    }
    await p.tap('#calendarNext');
    assert.equal(await p.innerText('#calendarMonthTitle'), 'junho de 2026');
    await p.tap('#calendarPrev');
    assert.equal(await p.innerText('#calendarMonthTitle'), 'maio de 2026');
    const dia = p.locator('#calendarGrid [aria-label="20/05/2026"]');
    assert.equal(await dia.getAttribute('aria-description'), '4 eventos');
    await dia.tap();
    assert.equal(await dia.getAttribute('aria-pressed'), 'true');
    assert.deepEqual(
      await p.locator('#calendarSelectedEvents b').allTextContents(),
      calendar.map((e) => e.title),
    );
    assert.equal(await larguraPagina(), largura);
  });
}

async function conferirProjetosAtivos(p, quantidade, progresso) {
  await p.waitForSelector('#dashProjectCount');
  assert.equal(await p.innerText('#dashProjectCount'), String(quantidade));
  assert.equal(await p.innerText('#dashProjectSub'), quantidade + ' em andamento');
  assert.equal(await p.innerText('#dashProgress'), progresso);
}

test('Projetos ativos · concluir o último projeto atualiza o cartão e preserva a média geral', async (t) => {
  const p = await abrir(t, ambiente);
  const projects = [
    { id: 'p1', name: 'Reforma', status: 'Em andamento', manualProgress: 50 },
    { id: 'p2', name: 'Arquivo', status: 'Concluído', manualProgress: 100 },
  ];
  await carregarDia(p, { projects });
  await conferirProjetosAtivos(p, 1, '75%');
  assert.deepEqual((await dados(p)).projects, projects);

  await aba(p, 'projects');
  await p.locator('#projectsGrid .project-card').filter({ hasText: 'Reforma' }).click();
  await p.selectOption('#projectDetailBody .wide-select', { label: 'Concluído' });
  await p.click('[data-close="projectDetailModal"]');
  await aba(p, 'dashboard');
  await conferirProjetosAtivos(p, 0, '75%');
  await recarregar(p);
  await conferirProjetosAtivos(p, 0, '75%');
  assert.deepEqual(
    (await dados(p)).projects.map((projeto) => projeto.status),
    ['Concluído', 'Concluído'],
  );
});

test('Projetos ativos · celular conta os projetos em aberto e aceita uma lista vazia', async (t) => {
  const p = await abrir(t, ambiente, { celular: true });
  await carregarDia(p, {
    projects: [
      { id: 'p1', name: 'Curso', status: 'Planejando' },
      { id: 'p2', name: 'Viagem', status: 'Pausado' },
      { id: 'p3', name: 'Reforma', status: 'Em andamento' },
      { id: 'p4', name: 'Arquivo', status: 'Concluído', manualProgress: 100 },
    ],
  });
  await conferirProjetosAtivos(p, 3, '25%');

  // Com uma nota, a Visão Geral exibe os cartões mesmo sem projetos cadastrados.
  await carregarDia(p, { projects: [], notes: [{ id: 'n1', title: 'Lembrete' }] });
  await conferirProjetosAtivos(p, 0, '0%');
});

test('Hoje · prazo e parcela aparecem uma vez com seus detalhes após recarregar', async (t) => {
  const p = await abrir(t, ambiente);
  const hoje = '2026-05-20';
  const estado = await carregarDia(p, {
    calendar: [{ id: 'c1', title: 'Consulta', date: hoje, type: 'Pessoal' }],
    projects: [
      { id: 'p1', name: 'Reforma', category: 'Casa', deadline: hoje, status: 'Em andamento' },
    ],
    debts: [
      {
        id: 'd1',
        name: 'Notebook',
        creditor: 'Loja Central',
        installmentAmount: 150,
        balance: 900,
        nextDueDate: hoje,
      },
    ],
    habits: [{ id: 'h1', name: 'Caminhar', active: true }],
  });
  const itens = p.locator('#dashboardToday .today-item');
  assert.equal(await p.innerText('#todaySummaryBadge'), '4 itens');
  assert.deepEqual((await itens.locator('b').allTextContents()).sort(), [
    'Caminhar',
    'Consulta',
    'Parcela: Notebook',
    'Prazo: Reforma',
  ]);
  assert.equal(await itens.filter({ hasText: 'Reforma' }).locator('small').innerText(), 'Casa');
  assert.match(
    await itens.filter({ hasText: 'Notebook' }).innerText(),
    /Loja Central • R\$\s150,00/,
  );
  assert.deepEqual(await dados(p), estado);
  await p.click('#dashboardToday .action');
  await recarregar(p);
  assert.equal(await p.innerText('#todaySummaryBadge'), '3 itens');
  assert.equal(await itens.count(), 3);
  assert.equal(await itens.filter({ hasText: 'Caminhar' }).count(), 0);
});

test('Hoje · celular preserva eventos homônimos e o prazo, início e retorno de uma viagem', async (t) => {
  const p = await abrir(t, ambiente, { celular: true });
  const hoje = '2026-05-20';
  await carregarDia(p, {
    calendar: [
      { id: 'c1', title: 'Consulta', date: hoje, time: '09:00' },
      { id: 'c2', title: 'Consulta', date: hoje, time: '16:00' },
      { id: 'c3', title: 'Consulta', date: '2026-05-21' },
    ],
    projects: [
      {
        id: 'p1',
        name: 'Serra',
        type: 'travel',
        deadline: hoje,
        travel: { startDate: hoje, endDate: hoje },
      },
      { id: 'p2', name: 'Arquivo', deadline: hoje, status: 'Concluído' },
    ],
    debts: [{ id: 'd1', name: 'Bicicleta', balance: 0, nextDueDate: hoje }],
  });
  const titulos = await p.locator('#dashboardToday .today-item b').allTextContents();
  assert.deepEqual(titulos.sort(), [
    'Consulta',
    'Consulta',
    'Início: Serra',
    'Prazo: Serra',
    'Retorno: Serra',
  ]);
  assert.equal(await p.innerText('#todaySummaryBadge'), '5 itens');
  assert.equal(await p.locator('#calendarSelectedEvents b').count(), 6);
});

test('Hábitos · marcar e desmarcar altera a Visão Geral e a revisão mensal', async (t) => {
  const p = await abrir(t, ambiente);
  await criarNota(p);
  await aba(p, 'dashboard');
  await p.click('#dashboard [onclick*="habits"]');
  await p.click('#habits [onclick*="openHabitModal"]');
  await p.fill('#habitName', 'Caminhar');
  await p.click('#habitForm .primary');
  assert.equal(await p.innerText('#habitStatToday'), '0/1');
  await p.click('#habitsGrid [onclick*="toggleHabitToday"]');
  assert.equal(await p.innerText('#habitStatToday'), '1/1');
  await recarregar(p);
  assert.match(await p.innerText('#dashboardHabits .done'), /Caminhar/);
  await p.click('#dashboard [onclick*="openMonthlyReview"]');
  assert.match(await p.innerText('#monthlyReviewBody'), /cumpriu 1 de 20 hábitos/);
  await p.click('[data-close="monthlyReviewModal"]');
  await p.click('#dashboardHabits .done');
  await recarregar(p);
  assert.equal((await dados(p)).habitLogs.length, 0);
  await p.click('#dashboard [onclick*="openMonthlyReview"]');
  assert.match(await p.innerText('#monthlyReviewBody'), /cumpriu 0 de 20 hábitos/);
});

test('Livros · compra, conclusão por sessão, edição sem duplicar a despesa e pesquisa', async (t) => {
  const p = await abrir(t, ambiente);
  await aba(p, 'books');
  await p.click('#books [onclick*="openBookModal"]');
  await preencher(p, {
    bookTitle: 'Horizontes de Papel',
    bookTotalPages: '100',
    bookCurrentPage: '80',
    bookPrice: '35,90',
  });
  await p.click('#bookSubmitBtn');
  await buscar(p, 'Horizontes', 'Livro');
  await preencher(p, { bookSessionPages: '20', bookSessionMinutes: '25' });
  await p.click('[onclick*="addBookSession"]');
  assert.equal(await p.inputValue('#bookPageUpdate'), '100');
  assert.equal(await p.inputValue('#bookStatusUpdate'), 'Concluído');
  await p.click('[onclick*="editBook"]');
  await p.fill('#bookAuthor', 'Ana Exemplo');
  await p.click('#bookSubmitBtn');
  await recarregar(p);
  const [livro] = (await dados(p)).books;
  assert.equal(livro.author, 'Ana Exemplo');
  assert.equal(livro.sessions.length, 1);
  assert.equal(livro.endDate, '2026-05-20');
  assert.match(await p.innerText('#dashboardReview'), /20 pág/);
  await verificarSaida(p, 'book', livro.id, 35.9);
});

test('Veículos · abastecimento atualiza odômetro, pesquisa e única despesa', async (t) => {
  const p = await abrir(t, ambiente);
  await aba(p, 'vehicles');
  await p.click('#vehicles [onclick*="openVehicleModal"]');
  await preencher(p, { vehicleName: 'Estrada Azul', vehicleOdometer: '1200' });
  await p.click('#vehicleSubmitBtn');
  await buscar(p, 'Estrada', 'Veículo');
  await preencher(p, { fuelLiters: '20', fuelAmount: '109,50', fuelKm: '1500' });
  await p.click('[onclick*="addVehicleFuel"]');
  await recarregar(p);
  const [veiculo] = (await dados(p)).vehicles;
  assert.equal(veiculo.fuel.length, 1);
  assert.equal(veiculo.fuel[0].liters, 20);
  assert.equal(veiculo.odometer, 1500);
  await verificarSaida(p, 'vehicle', veiculo.id, 109.5);
});

test('Animais · pesquisa, registro de peso, vacina e aviso na central', async (t) => {
  const p = await abrir(t, ambiente);
  await aba(p, 'pets');
  await p.click('#pets [onclick*="openPetModal"]');
  await p.fill('#petName', 'Pipoca');
  await p.click('#petForm .primary');
  await buscar(p, 'Pipoca', 'Animal');
  await p.fill('#weightValue', '7.5');
  await p.click('[onclick*="addPetRecord"][onclick*="weight"]');
  await preencher(p, { vacName: 'Reforço anual', vacDate: '2026-05-20', vacNext: '2026-05-25' });
  await p.click('[onclick*="addPetRecord"][onclick*="vaccine"]');
  await recarregar(p);
  const { pets, finance } = await dados(p);
  assert.equal(pets[0].weight, 7.5);
  assert.equal(pets[0].vaccines.length, 1);
  assert.equal(finance.length, 0);
  assert.equal(await p.innerText('#dashPetCount'), '1');
  await aba(p, 'alerts');
  assert.equal(await p.innerText('#alertsList h4'), 'Reforço anual de Pipoca em 5 dia(s)');
});

for (const celular of [false, true]) {
  test(
    'Configurações · temas, nome, navegação e preferências em ' +
      (celular ? 'celular' : 'computador'),
    async (t) => {
      const p = await abrir(t, ambiente, { celular });
      const navegacao = p.locator(celular ? '.mobile-nav button small' : '.nav button');
      const abas = await navegacao.allTextContents();
      assert.ok(abas.some((texto) => texto.includes('Finanças')));
      const temas = [
        ['barbie', '#f45bb4'],
        ['kuromi', '#211225'],
        ['light', '#f3e7d5'],
        ['dark', '#2b1b14'],
      ];
      for (const [tema, cor] of temas) {
        await aba(p, 'settings');
        await p.selectOption('#settingsTheme', tema);
        await p.selectOption('#settingsWeekStart', 'monday');
        await p.selectOption('#settingsDefaultPage', 'calendar');
        await p.click('#settingsForm button[type=submit]');
        await recarregar(p);
        await p.waitForSelector('#calendar.active');
        assert.equal(await p.textContent('#calendarWeekHeader span:first-child'), 'Seg');
        assert.equal(await p.getAttribute('meta[name=theme-color]', 'content'), cor);
        assert.equal(await p.evaluate(() => localStorage.getItem('frontier_theme')), tema);
        assert.equal(await p.textContent('.brand b'), 'FRONTIER');
        assert.deepEqual(await navegacao.allTextContents(), abas);
        await aba(p, 'finance');
        assert.ok(await p.isVisible('#finBalance'));
      }
    },
  );
}
