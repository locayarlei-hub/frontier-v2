// Massa determinística de teste. Sem conexão, arquivo de configuração ou dados de usuários.
export const antigo = '11111111-1111-4111-8111-111111111111';
export const novo = '22222222-2222-4222-8222-222222222222';
export const vizinho = '33333333-3333-4333-8333-333333333333';
export const preferencias = {
  display_name: "Lia D'Água",
  theme: 'barbie',
  week_start: 'monday',
  default_page: 'finance',
};
const reserva = { accountId: 'a', reserveTarget: 'Curso' };
const itens = (prefixo, campos) => [1, 2, 3].map((n) => ({ id: prefixo + n, ...campos(n) }));

export const exemplo = {
  projects: [
    { id: 'p', name: 'Curso', trackMode: 'money', current: 0, target: 1000 },
    { id: 'q', name: 'Leitura', tasks: [{ done: true }, { done: false }] },
  ],
  accounts: [
    { id: 'a', name: 'Conta', initial: 0 },
    { id: 'b', name: 'Carteira', initial: 0 },
  ],
  finance_entries: [
    { id: 'entrada', type: 'income', accountId: 'a', amount: 3000 },
    {
      id: 'aporte',
      type: 'reserve',
      ...reserva,
      sourceType: 'project',
      sourceId: 'p',
      amount: 800,
    },
    {
      id: 'gasto',
      type: 'expense',
      ...reserva,
      reserveUse: true,
      reserveSourceType: 'project',
      reserveSourceId: 'p',
      amount: 400,
    },
    { id: 'troca', type: 'transfer', accountId: 'a', toAccountId: 'b', amount: 200 },
    { id: 'prevista', type: 'expense', accountId: 'a', amount: 700, status: 'planned' },
    ...itens('parcela', (n) => ({
      type: 'expense',
      accountId: 'a',
      groupId: 'serie',
      installment: n,
      installments: 3,
      amount: n === 3 ? 33.33 : 33.34,
      date: '2024-0' + n + '-10',
      status: 'completed',
    })),
  ],
  note_folders: [
    { id: 'pasta', name: 'Curso' },
    { id: 'outra', name: 'Ideias' },
  ],
  notes: itens('nota', (n) => ({
    title: 'Lição ' + n,
    folderId: 'pasta',
    content: "D'água\n🥤",
    tags: ['teste'],
  })),
  pets: [
    { id: 'gato', name: 'Lua' },
    { id: 'cao', name: 'Sol' },
  ],
  vehicles: [
    { id: 'carro', name: 'Azul' },
    { id: 'moto', name: 'Verde' },
  ],
  calendar_events: itens('evento', (n) => ({ title: 'Aula ' + n, date: '2024-04-0' + n })),
  study_sessions: itens('sessao', (n) => ({ minutes: n * 15, subject: 'Leitura' })),
  books: itens('livro', (n) => ({ title: 'Livro ' + n, currentPage: n, totalPages: 100 })),
  habits: itens('habito', (n) => ({ name: 'Hábito ' + n, active: true })),
  habit_logs: itens('marcacao', (n) => ({ habitId: 'habito' + n, date: '2024-01-10' })),
  notifications: itens('aviso', (n) => ({ title: 'Aviso ' + n, read: n === 1 })),
};

export const sociais = ['posts', 'comments', 'post_likes', 'messages', 'friendships'];
// Apenas literais do cenário fechado, inclusive texto com apóstrofos.
export const literal = (s) => "'" + s.replaceAll("'", "''") + "'";

export function origemCompartilhada() {
  const perfil = { ...preferencias, outra_aplicacao: 'campo-excluido', is_admin: true };
  return `
    insert into auth.users values
      ('${antigo}', 'lia@example.invalid', ${literal(JSON.stringify(perfil))}),
      ('${vizinho}', 'sol@example.invalid', '{}');
    create table profiles(id uuid primary key references auth.users, username text, email text);
    insert into profiles values ('${vizinho}','sol','sol@example.invalid');
    insert into storage.buckets values
      ('frontier-attachments','frontier-attachments',false), ('social','social',true);
    insert into storage.objects(bucket_id,name) values ('social','${vizinho}/foto.jpg');
    ${sociais
      .map(
        (t) => `
      create table ${t}(id text primary key, user_id uuid references auth.users, payload jsonb);
      insert into ${t} values ('social','${vizinho}','{"origem":"social"}');`,
      )
      .join('\n')}
    ${Object.entries(exemplo)
      .map(
        ([t, itens]) => `
      create table ${t}(
        id text primary key, user_id uuid not null references auth.users on delete cascade,
        payload jsonb not null, created_at timestamptz not null default '2024-01-01 12:00:00.123456+00',
        updated_at timestamptz not null default '2024-02-01 12:00:00.654321+00'
      );
      insert into ${t}(id,user_id,payload)
        select item->>'id','${antigo}',item
        from jsonb_array_elements(${literal(JSON.stringify(itens))}) item;
      insert into ${t}(id,user_id,payload) values ('alheio','${vizinho}','{"id":"alheio"}');`,
      )
      .join('\n')}
  `;
}
