import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { setTimeout as aguardar } from 'node:timers/promises';

// Versões das imagens oficiais. Nada é montado do host nem publicado em uma porta.
const pg = 'postgres@sha256:84962f84a57fd2e6333de040999ad81cb6497e10bbf428579955fec06c5db325'; // 17.12-alpine
const rest =
  'postgrest/postgrest@sha256:7c5840727ad683b0fdbfb9810930665b34f8b44884a4dc740aa8844748a2b85e'; // 14.3
const node = 'node@sha256:116b800c3754b440ee0aa3ed2f20f5bf3d99a554bfd9adeea09ea8017f6e85f5'; // 24.22.3-alpine

function docker(args, input) {
  const r = spawnSync('docker', args, { encoding: 'utf8', input, timeout: 300000 });
  if (r.error) throw r.error;
  if (r.status !== 0) throw Error((r.stderr || r.stdout).slice(-2200));
  return r.stdout.trim();
}

function iniciar(rede, args) {
  const id = docker([
    'run',
    '--rm',
    '--detach',
    '--label',
    'frontier.teste=banco',
    '--network',
    rede,
    ...args,
  ]);
  if (!/^[a-f0-9]{64}$/.test(id)) throw Error('O Docker não retornou um contêiner novo.');
  return id;
}

export async function abrirBanco() {
  const segredo = () => randomBytes(32).toString('hex');
  const senha = segredo();
  const banco = iniciar('none', [
    '--tmpfs',
    '/var/lib/postgresql/data:rw,size=256m',
    '-e',
    'POSTGRES_PASSWORD=' + segredo(),
    pg,
    'postgres',
    '-c',
    'listen_addresses=127.0.0.1',
  ]);
  const parar = (id) => docker(['stop', '-t', '3', id]);
  const executar = (...args) => docker(['exec', banco, ...args]);
  const sql = (db, texto) =>
    docker(
      [
        'exec',
        '-i',
        banco,
        'psql',
        '-X',
        '-qAt',
        '-v',
        'ON_ERROR_STOP=1',
        '-U',
        'postgres',
        '-d',
        db,
      ],
      texto,
    );

  async function integrar(teste, cenario = {}) {
    // Os únicos arquivos enviados ao Node isolado são o SDK, o backend e o teste com seu cliente.
    const ler = (nome) => readFileSync(new URL(nome, import.meta.url), 'utf8');
    const sdk = ler('../../node_modules/@supabase/supabase-js/dist/umd/supabase.js');
    const backend = ler('../../js/backend.js');
    const codigo = `${sdk}
      ;(() => { ${ler('cliente.cjs')} })();
      const ambiente = module.exports(supabase, ${JSON.stringify(backend)});
      ${teste}
      ambiente.then(cliente => module.exports(cliente, ${JSON.stringify(cenario)}));`;
    const chave = segredo();
    const rede = 'container:' + banco;
    const api = iniciar(rede, [
      '-e',
      'PGRST_DB_URI=postgres://authenticator:' + senha + '@127.0.0.1:5432/recuperada',
      '-e',
      'PGRST_DB_ANON_ROLE=anon',
      '-e',
      'PGRST_SERVER_HOST=127.0.0.1',
      '-e',
      'PGRST_JWT_SECRET=' + chave,
      rest,
    ]);
    try {
      return docker(
        [
          'run',
          '--rm',
          '--label',
          'frontier.teste=banco',
          '-i',
          '--network',
          rede,
          '--user',
          'node',
          '--read-only',
          '-e',
          'CHAVE_DE_TESTE=' + chave,
          node,
          'node',
          '--input-type=commonjs',
          '-',
        ],
        codigo,
      );
    } finally {
      parar(api);
    }
  }

  try {
    for (let tentativa = 0; ; tentativa++) {
      const pronto = spawnSync('docker', [
        'exec',
        banco,
        'pg_isready',
        '-h',
        '127.0.0.1',
        '-U',
        'postgres',
      ]);
      if (pronto.status === 0) break;
      if (tentativa >= 60) throw Error('O PostgreSQL temporário não iniciou.');
      await aguardar(400);
    }
    sql(
      'postgres',
      `create role anon;
      create role authenticated;
      create role service_role bypassrls;
      create role authenticator noinherit login password '${senha}';
      grant anon, authenticated to authenticator;`,
    );
    return { sql, executar, integrar, fechar: () => parar(banco) };
  } catch (erro) {
    parar(banco);
    throw erro;
  }
}
