import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { abrirBanco } from './docker.mjs';

const ler = (nome) => readFileSync(new URL(nome, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const atual = ler('../../supabase/schema.sql');
const anterior = atual.split('-- FRONTIER 1.3')[0];
const v13 = ler('../../supabase/migration_1_3.sql');
const v14 = ler('../../supabase/migration_1_4_debts.sql');
const ana = '11111111-1111-4111-8111-111111111111';
const bia = '22222222-2222-4222-8222-222222222222';
const iniciais = [
  'projects',
  'finance_entries',
  'accounts',
  'notes',
  'note_folders',
  'pets',
  'calendar_events',
  'vehicles',
  'study_sessions',
  'books',
];
const extras = ['habits', 'habit_logs', 'notifications'];
const tabelas = [
  ...iniciais,
  ...extras,
  'debts',
  'profiles',
  'push_subscriptions',
  'push_delivery_log',
];
let banco;
const sql = (db, texto) => banco.sql(db, texto);

const usuarios = `
  insert into auth.users values
   ('${ana}','ana@example.invalid','{"display_name":"Ana"}'),
   ('${bia}','bia@example.invalid','{"display_name":"Bia"}');
  insert into storage.objects(bucket_id,name)
   select 'frontier-attachments', id || '/nota.txt' from auth.users;`;
const push = `
  insert into push_subscriptions(user_id,endpoint,subscription)
    select id,'https://teste.invalid/' || id,'{}' from auth.users;
  set role service_role;
  insert into push_delivery_log(user_id,delivery_key) select user_id,'diario' from push_subscriptions;
  reset role;`;

function semear(nomes) {
  return nomes
    .map(
      (nome) => `insert into public.${nome}(id,user_id,payload)
    select '${nome}-' || id, id, jsonb_build_object('id','${nome}-' || id,
      'amount',123.45,'texto','Revisão antiga','itens',jsonb_build_array(1,2))
    from auth.users;`,
    )
    .join('\n');
}

function dados(db, nomes = tabelas) {
  const fontes = [...nomes, 'auth.users', 'storage.buckets', 'storage.objects'];
  return sql(
    db,
    fontes.map((t) => `select jsonb_agg(to_jsonb(f) order by id) from ${t} f;`).join('\n'),
  );
}

function estrutura(db) {
  return banco
    .executar('pg_dump', '-U', 'postgres', '--schema-only', db)
    .split('\n')
    .filter((linha) => !linha.startsWith('\\'))
    .join('\n');
}

before(async () => {
  banco = await abrirBanco();
  for (const db of ['nova', 'migrada', 'recuperada'])
    banco.executar('createdb', '-U', 'postgres', db);
  const base = ler('base.sql');
  sql('nova', base + atual + usuarios + semear([...iniciais, ...extras, 'debts']) + push);
  sql('migrada', base + anterior + usuarios + semear(iniciais));
});
after(() => banco?.fechar());

test('Instalação nova · 17 tabelas protegidas, anexos privados e perfis automáticos', () => {
  const nomes = sql(
    'nova',
    "select relname from pg_class where relnamespace='public'::regnamespace and relkind='r' and relrowsecurity order by relname;",
  );
  assert.deepEqual(nomes.split('\n'), [...tabelas].sort());
  assert.equal(
    sql('nova', "select public from storage.buckets where id='frontier-attachments';"),
    'f',
  );
  assert.equal(sql('nova', 'select display_name from profiles order by id;'), 'Ana\nBia');
  const antes = dados('nova');
  sql('nova', atual);
  assert.equal(dados('nova'), antes);
});

test('Migrações · 1.3 e 1.4 preservam dados antigos e podem ser reaplicadas', () => {
  // Conteúdo exato de supabase/schema.sql na main 9301c55, normalizado em LF.
  assert.equal(
    createHash('sha256')
      .update(anterior + v13)
      .digest('hex'),
    '30b1cbad76e71717399d81b0c8f37b739fdfbc9c98b32539fb19b6a806e65131',
  );
  const primeiras = [...iniciais, 'profiles'];
  const antes = dados('migrada', primeiras);
  sql('migrada', v13 + semear(extras) + push);
  assert.equal(dados('migrada', primeiras), antes);
  const semDividas = tabelas.filter((t) => t !== 'debts');
  const serie13 = dados('migrada', semDividas);
  sql('migrada', v14 + semear(['debts']));
  assert.equal(dados('migrada', semDividas), serie13);
  const serie14 = dados('migrada');
  sql('migrada', v13 + v14);
  assert.equal(dados('migrada'), serie14);
  assert.equal(estrutura('migrada'), estrutura('nova'));
});

test('Backup · pg_dump e pg_restore em outro banco preservam dados, funções e políticas', () => {
  banco.executar('pg_dump', '-U', 'postgres', '-Fc', '-f', '/tmp/teste.dump', 'migrada');
  banco.executar(
    'pg_restore',
    '-U',
    'postgres',
    '--single-transaction',
    '--exit-on-error',
    '-d',
    'recuperada',
    '/tmp/teste.dump',
  );
  assert.equal(estrutura('recuperada'), estrutura('migrada'));
  assert.equal(dados('recuperada'), dados('migrada'));
});

for (const db of ['nova', 'migrada', 'recuperada']) {
  test('Isolamento · dados de duas contas, visitante, anexos e push na base ' + db, () => {
    const antes = dados(db);
    sql(db, ler('isolamento.sql'));
    assert.equal(dados(db), antes);
  });
}

test('Integração · backend do Frontier, cliente Supabase e PostgREST após recuperação', async () => {
  // Os únicos arquivos enviados ao Node isolado são a biblioteca, o backend e o teste.
  const sdk = ler('../../node_modules/@supabase/supabase-js/dist/umd/supabase.js');
  const backend = ler('../../js/backend.js');
  const teste = ler('integracao.cjs');
  const resultado = await banco.integrar(
    `${sdk}\n;${teste}\nmodule.exports(supabase,${JSON.stringify(backend)});`,
  );
  assert.equal(resultado, 'integração confirmada');
});
