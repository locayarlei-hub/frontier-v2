// Ensaio fechado. Os dois servidores, todas as contas e os dados nascem neste teste.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { abrirBanco } from './docker.mjs';
import {
  antigo,
  novo,
  exemplo,
  preferencias,
  sociais,
  literal,
  origemCompartilhada,
} from './cenario-separacao.mjs';

const ler = (nome) => readFileSync(new URL(nome, import.meta.url), 'utf8');
const grupos = {
  projects: 'projects',
  accounts: 'accounts',
  finance_entries: 'finance',
  note_folders: 'noteFolders',
  notes: 'notes',
  pets: 'pets',
  vehicles: 'vehicles',
  calendar_events: 'calendar',
  study_sessions: 'studySessions',
  books: 'books',
  habits: 'habits',
  habit_logs: 'habitLogs',
  notifications: 'notifications',
};
const tabelas = Object.keys(grupos);
const extras = ['debts', 'push_subscriptions', 'push_delivery_log'];
const comuns = ['profiles', 'auth.users', 'storage.buckets', 'storage.objects'];
let origem, destino, original, pacote;

function restaurar(banco, db, copia) {
  banco.executar('pg_dump', '-U', 'postgres', '-Fc', '-f', '/tmp/ensaio.dump', db);
  banco.executar('createdb', '-U', 'postgres', copia);
  banco.executar(
    'pg_restore',
    '-U',
    'postgres',
    '--single-transaction',
    '--exit-on-error',
    '-d',
    copia,
    '/tmp/ensaio.dump',
  );
}

// Confere inclusive os registros do vizinho, o perfil social e os metadados dos arquivos.
function fotografia(banco, db, outras) {
  return banco.sql(
    db,
    [...tabelas, ...comuns, ...outras]
      .map((t) => `select jsonb_agg(to_jsonb(l) order by id) from ${t} l;`)
      .join('\n'),
  );
}

// Lista explícita dos dados transferíveis. O JSONB segue como texto entre os
// dois contêineres, sem arredondar números ou perder precisão nos horários.
function selecao(id) {
  const colecoes = tabelas.map(
    (t) => `'${t}', (select coalesce(jsonb_agg(to_jsonb(item) order by id),'[]')
    from (select id, payload, created_at, updated_at from public.${t} where user_id='${id}') item)`,
  );
  return `select jsonb_build_object(
    'preferencias', (select jsonb_build_object(
      'display_name',raw_user_meta_data->'display_name','theme',raw_user_meta_data->'theme',
      'week_start',raw_user_meta_data->'week_start','default_page',raw_user_meta_data->'default_page'
    ) from auth.users where id='${id}'),
    'dados',jsonb_build_object(${colecoes.join(',')})
  )`;
}

function extrair(db) {
  return origem.sql(
    db,
    `begin isolation level repeatable read read only;
    do $$ begin
      if not exists (select from auth.users where id='${antigo}' and email='lia@example.invalid') then
        raise exception 'Titular da origem não confere';
      end if;
      if exists (select from storage.objects where bucket_id='frontier-attachments')
         or to_regclass('public.debts') is not null
         or to_regclass('public.push_subscriptions') is not null
         or to_regclass('public.push_delivery_log') is not null then
        raise exception 'Inventário diferente do ensaio';
      end if;
    end $$;
    ${selecao(antigo)};
    commit;`,
  );
}

function transferir(db, fonte = 'compartilhada') {
  assert.equal(extrair(fonte), pacote, 'A origem mudou desde o backup');
  // A criação da nova identidade é uma simulação do Auth usando apenas base.sql.
  // Uma repetição aceita itens idênticos. Conflitos não sobrescrevem o destino.
  destino.sql(
    db,
    `begin;
    create temp table lote(conteudo jsonb) on commit drop;
    insert into lote values (${literal(pacote)}::jsonb);
    do $$ begin
      if not exists (select from auth.users where id='${novo}') then
        insert into auth.users(id,email,raw_user_meta_data)
          select '${novo}','lia@example.invalid',conteudo->'preferencias' from lote;
    ${tabelas
      .map(
        (t) => `
        insert into public.${t}(id,user_id,payload,created_at,updated_at)
        select x.id,'${novo}',x.payload,x.created_at,x.updated_at
        from lote cross join lateral jsonb_populate_recordset(
          null::public.${t},conteudo->'dados'->'${t}') x;`,
      )
      .join('\n')}
      end if;
      if not exists (select from auth.users where id='${novo}' and email='lia@example.invalid')
        or exists (select from public.debts where user_id='${novo}')
        or (${selecao(novo)}) is distinct from (select conteudo from lote) then
        raise exception 'Destino divergente';
      end if;
    end $$;
    commit;`,
  );
}

before(async () => {
  origem = await abrirBanco();
  destino = await abrirBanco();
  origem.executar('createdb', '-U', 'postgres', 'compartilhada');
  origem.sql('compartilhada', ler('base.sql') + origemCompartilhada());
  original = fotografia(origem, 'compartilhada', sociais);
  restaurar(origem, 'compartilhada', 'copia');
  pacote = extrair('copia');
  destino.executar('createdb', '-U', 'postgres', 'modelo');
  destino.sql('modelo', ler('base.sql') + ler('../../supabase/schema.sql'));
  destino.executar('createdb', '-U', 'postgres', '-T', 'modelo', 'frontier');
  transferir('frontier');
});
after(() => {
  try {
    if (original) assert.equal(fotografia(origem, 'compartilhada', sociais), original);
  } finally {
    try {
      destino?.fechar();
    } finally {
      origem?.fechar();
    }
  }
});

test('Separação · backup da base compartilhada e seleção exclusiva do titular', () => {
  assert.equal(fotografia(origem, 'copia', sociais), original);
  const selecionado = JSON.parse(pacote);
  assert.deepEqual(selecionado.preferencias, preferencias);
  assert.deepEqual(Object.keys(selecionado.dados).sort(), [...tabelas].sort());
  assert.equal(Object.values(selecionado.dados).flat().length, 39);
  for (const t of tabelas) {
    const itens = selecionado.dados[t].map((l) => l.payload);
    const ordenar = (a, b) => a.id.localeCompare(b.id);
    assert.deepEqual(itens.sort(ordenar), [...exemplo[t]].sort(ordenar), t);
  }
});

test('Separação · novo titular, perfil privado e 17 tabelas sem dados sociais', () => {
  const sql = (s) => destino.sql('frontier', s);
  assert.equal(sql(selecao(novo)), pacote);
  assert.equal(sql('select id from auth.users;'), novo);
  assert.deepEqual(JSON.parse(sql('select raw_user_meta_data from auth.users;')), preferencias);
  assert.equal(sql('select id from profiles;'), novo);
  assert.equal(sql('select display_name from profiles;'), preferencias.display_name);
  assert.equal(sql('select id, public from storage.buckets;'), 'frontier-attachments|f');
  assert.equal(sql('select count(*) from storage.objects;'), '0');
  const nomes = sql(
    "select relname from pg_class where relnamespace='public'::regnamespace and relkind='r' and relrowsecurity;",
  );
  assert.deepEqual(nomes.split('\n').sort(), [...tabelas, ...extras, 'profiles'].sort());
  assert.equal(sql("select count(*) from pg_tables where schemaname='public';"), '17');
  assert.equal(
    sql([...tabelas, ...extras].map((t) => `select count(*) from ${t};`).join('\n')),
    [...tabelas.map((t) => exemplo[t].length), 0, 0, 0].join('\n'),
  );
});

test('Separação · repetição sem duplicar, sobrescrever ou atualizar horários', () => {
  const antes = fotografia(destino, 'frontier', extras);
  transferir('frontier');
  assert.equal(fotografia(destino, 'frontier', extras), antes);
});

test('Separação · colisão na última tabela reverte o lote inteiro e preserva o destino', () => {
  destino.executar('createdb', '-U', 'postgres', '-T', 'modelo', 'conflito');
  destino.sql(
    'conflito',
    `insert into auth.users values (gen_random_uuid(),'outra@example.invalid','{}');
    insert into notifications(id,user_id,payload) select 'aviso1',id,'{"title":"Não substituir"}' from auth.users;`,
  );
  const antes = fotografia(destino, 'conflito', extras);
  assert.throws(() => transferir('conflito'), /notifications_pkey/);
  assert.equal(fotografia(destino, 'conflito', extras), antes);
});

test('Separação · escrita tardia e anexo inesperado interrompem a transferência', () => {
  origem.executar('createdb', '-U', 'postgres', '-T', 'copia', 'alterada');
  origem.sql(
    'alterada',
    `update finance_entries set payload = payload || '{"amount":1}' where id='entrada';`,
  );
  assert.throws(() => transferir('frontier', 'alterada'), /origem mudou/);
  origem.sql(
    'alterada',
    `insert into storage.objects(bucket_id,name) values ('frontier-attachments','${antigo}/novo.txt');`,
  );
  assert.throws(() => extrair('alterada'), /Inventário diferente/);
  assert.equal(destino.sql('frontier', selecao(novo)), pacote);
});

test('Separação · um identificador já vinculado a outra conta impede a cópia', () => {
  destino.executar('createdb', '-U', 'postgres', '-T', 'modelo', 'ocupada');
  destino.sql(
    'ocupada',
    `insert into auth.users values ('${novo}','outra@example.invalid',${literal(JSON.stringify(preferencias))});`,
  );
  const antes = fotografia(destino, 'ocupada', extras);
  assert.throws(() => transferir('ocupada'), /Destino divergente/);
  assert.equal(fotografia(destino, 'ocupada', extras), antes);
});

test('Separação · gravação posterior no destino impede repetir uma cópia antiga', () => {
  destino.executar('createdb', '-U', 'postgres', '-T', 'frontier', 'atualizada');
  destino.sql(
    'atualizada',
    `update notes set payload=payload || '{"title":"Revisão posterior"}' where id='nota1';`,
  );
  const depois = fotografia(destino, 'atualizada', extras);
  assert.throws(() => transferir('atualizada'), /Destino divergente/);
  assert.equal(fotografia(destino, 'atualizada', extras), depois);
  destino.sql('atualizada', "delete from notes where id='nota1';");
  const semNota = fotografia(destino, 'atualizada', extras);
  assert.throws(() => transferir('atualizada'), /Destino divergente/);
  assert.equal(fotografia(destino, 'atualizada', extras), semNota);
});

function conferirSaldos(estado) {
  // A mesma técnica da suíte de cálculos expõe as funções reais só na cópia em memória.
  const fonte = ler('../../js/app.js');
  const window = { FrontierBackend: { blankState: () => estado } };
  runInNewContext(
    fonte.replace(
      '/* PUBLIC API */',
      `
    window.saldos = {accountBalance, physicalBalanceTotal, reservedTotal, availableBalanceTotal, projectProgress};
    return;`,
    ),
    { window },
  );
  const f = window.saldos;
  const centavos = (n) => Math.round(100 * n);
  assert.equal(centavos(f.physicalBalanceTotal()), 249999);
  assert.equal(centavos(f.reservedTotal()), 40000);
  assert.equal(centavos(f.availableBalanceTotal()), 209999);
  const contas = Object.fromEntries(
    estado.accounts.map((a) => [a.id, centavos(f.accountBalance(a))]),
  );
  assert.deepEqual(contas, { a: 229999, b: 20000 });
  assert.equal(f.projectProgress(estado.projects.find((p) => p.id === 'p')), 40);
  const parcelas = estado.finance
    .filter((f) => f.groupId === 'serie')
    .sort((a, b) => a.installment - b.installment);
  assert.deepEqual(
    parcelas.map((p) => centavos(p.amount)),
    [3334, 3334, 3333],
  );
}

test('Separação · restauração, privacidade na API, vínculos, saldos e persistência na recarga', async () => {
  restaurar(destino, 'frontier', 'recuperada');
  assert.equal(fotografia(destino, 'recuperada', extras), fotografia(destino, 'frontier', extras));
  const controle = '44444444-4444-4444-8444-444444444444';
  destino.sql(
    'recuperada',
    `insert into auth.users values ('${controle}','controle@example.invalid','{}');`,
  );
  const resposta = await destino.integrar(ler('separacao-api.cjs'), {
    novo,
    antigo,
    controle,
    tabelas,
  });
  const depois = JSON.parse(resposta);
  const antes = {};
  for (const [t, grupo] of Object.entries(grupos)) {
    const ordenar = (a, b) => a.id.localeCompare(b.id);
    antes[grupo] = [...exemplo[t]].sort(ordenar);
    assert.deepEqual(depois[grupo].sort(ordenar), antes[grupo], t);
  }
  conferirSaldos(antes);
  conferirSaldos(depois);
  assert.equal(destino.sql('frontier', selecao(novo)), pacote);
});
