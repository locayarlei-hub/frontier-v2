import assert from 'node:assert/strict';
import { createHash, createHmac, randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { abrirBanco } from './docker.mjs';

const ler = (nome) => readFileSync(new URL(nome, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const atual = ler('../../supabase/schema.sql');
const anterior = atual.split('-- FRONTIER 1.3')[0];
const v13 = ler('../../supabase/migration_1_3.sql');
const v14 = ler('../../supabase/migration_1_4_debts.sql');
const perfis = ler('../../supabase/migration_1_5_profiles.sql');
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

const contas = `
  insert into auth.users values
   ('${ana}','ana@example.invalid','{"display_name":"Ana"}'),
   ('${bia}','bia@example.invalid','{"display_name":"Bia"}');`;
const usuarios = `${contas}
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

test('Migrações · 1.3, 1.4 e privacidade preservam dados antigos e podem ser reaplicadas', () => {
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
  assert.ok(atual.endsWith(perfis));
  sql('migrada', v13 + v14 + perfis);
  assert.equal(dados('migrada'), serie14);
  sql('migrada', perfis);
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

function criarBasePerfis(db) {
  banco.executar('createdb', '-U', 'postgres', db);
  sql(db, ler('base.sql') + contas + ler('perfis.sql'));
}

test('Perfis · leitura privada mesmo com permissões adicionais e sem perda de dados', () => {
  const db = 'privacidade';
  criarBasePerfis(db);
  const antes = dados(db, ['profiles']);
  const emails = (papel, sub) =>
    sql(
      db,
      `set role ${papel};
      set request.jwt.claims = '${JSON.stringify({ sub })}';
      select email from public.profiles order by id;`,
    );
  const todos = 'ana@example.invalid\nbia@example.invalid';
  assert.equal(emails('anon'), todos);
  assert.equal(emails('authenticated', ana), todos);
  sql(db, perfis);
  assert.equal(dados(db, ['profiles']), antes);
  assert.equal(emails('anon'), '');
  assert.equal(emails('authenticated', ana), 'ana@example.invalid');
  const primeira = estrutura(db);
  sql(db, perfis);
  assert.equal(estrutura(db), primeira);
  assert.equal(dados(db, ['profiles']), antes);
  assert.equal(emails('anon'), '');
  assert.equal(emails('authenticated'), '');
  assert.equal(emails('authenticated', ana), 'ana@example.invalid');
  assert.equal(emails('authenticated', bia), 'bia@example.invalid');
  assert.equal(emails('service_role'), todos);
});

test('Perfis · cadastro e edição próprios sem transferir ou alterar perfis alheios', () => {
  const db = 'escrita';
  criarBasePerfis(db);
  const antes = dados(db, ['profiles']);
  sql(db, perfis + ler('escrita-perfis.sql'));
  assert.equal(dados(db, ['profiles']), antes);
});

test('Perfis · migração recusa vínculo incompatível ou clientes que ignoram a segurança', () => {
  const db = 'incompativel';
  criarBasePerfis(db);
  const antes = estrutura(db);
  assert.throws(
    () => sql(db, 'begin; alter table public.profiles drop constraint profiles_id_fkey;' + perfis),
    /vínculo entre profiles.id e auth.users.id/,
  );
  assert.throws(() => sql(db, 'begin; alter role anon bypassrls;' + perfis), /papéis de cliente/);
  assert.equal(estrutura(db), antes);
});

test('Agendador · o PostgreSQL assina a chamada sem transmitir o segredo do Cron', () => {
  // Banco separado com funções locais. Nenhuma extensão de rede é instalada.
  banco.executar('createdb', '-U', 'postgres', 'agendador');
  const executar = (texto) => sql('agendador', texto);
  const comando = ler('../../supabase/cron/frontier-push.sql');
  const segredo = randomBytes(32).toString('hex');
  executar(`
    create schema extensions;
    create extension pgcrypto with schema extensions;
    create schema vault;
    create table vault.decrypted_secrets(name text primary key, decrypted_secret text);
    insert into vault.decrypted_secrets values
      ('frontier_project_url','https://ficticio.supabase.co'),
      ('frontier_gateway_jwt','jwt-ficticio');
    create schema net;
    create function net.http_post(url text, headers jsonb, body jsonb, timeout_milliseconds int)
      returns jsonb language sql as $$
        select jsonb_build_object('url',url,'headers',headers,'body',body);
      $$;`);
  assert.equal(executar(comando), '');
  executar("insert into vault.decrypted_secrets values ('frontier_push_cron_secret','invalido');");
  assert.equal(executar(comando), '');
  executar(
    `update vault.decrypted_secrets set decrypted_secret='${segredo}' where name='frontier_push_cron_secret';`,
  );
  const resposta = executar(comando);
  assert.ok(!resposta.includes(segredo));
  const pedido = JSON.parse(resposta);
  assert.equal(pedido.url, 'https://ficticio.supabase.co/functions/v1/frontier-push');
  assert.deepEqual(pedido.body, {});
  assert.equal(pedido.headers.Authorization, 'Bearer jwt-ficticio');
  const instante = pedido.headers['x-frontier-timestamp'];
  assert.match(instante, /^[0-9]{10}$/);
  assert.ok(Math.abs(Date.now() / 1000 - Number(instante)) < 30);
  const assinatura = createHmac('sha256', Buffer.from(segredo, 'hex'))
    .update('frontier-push:v1:POST:' + instante)
    .digest('hex');
  assert.equal(pedido.headers['x-frontier-signature'], assinatura);
});
