import assert from 'node:assert/strict';
import { pbkdf2Sync, webcrypto } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Script } from 'node:vm';
import { abrir, iniciar, preencher, recarregar, dados } from './apoio/navegador.mjs';

const contas = 'frontier_local_accounts_v1';
const sessao = 'frontier_local_session_v1';
const email = 'ana@frontier.test';
const outro = 'bia@frontier.test';
const senha = ' Ação-🔐-123 ';
const antigas = {
  [email]: { name: 'Ana', password: senha, preferences: { theme: 'kuromi' } },
  [outro]: { name: 'Bia', password: 'Somente-teste-2' },
};
const backend = new Script(readFileSync(new URL('../js/backend.js', import.meta.url), 'utf8'));

function simular(inicial, opcoes = {}) {
  const valores = new Map();
  if (inicial) valores.set(contas, JSON.stringify(inicial));
  const localStorage = {
    getItem: (chave) => valores.get(chave) ?? null,
    setItem: (chave, valor) => valores.set(chave, valor),
    removeItem: (chave) => valores.delete(chave),
  };
  const window = { crypto: webcrypto, ...opcoes };
  backend.runInNewContext({ window, localStorage, btoa, TextEncoder });
  return { api: window.FrontierBackend, valores, localStorage };
}

function conferir(conta, original) {
  assert.ok(!Object.hasOwn(conta, 'password'));
  const c = conta.credential;
  assert.equal(c.version, 1);
  assert.equal(c.algorithm, 'PBKDF2-SHA256');
  assert.equal(c.iterations, 600000);
  assert.match(c.salt, /^[0-9a-f]{32}$/);
  const esperado = pbkdf2Sync(original, Buffer.from(c.salt, 'hex'), c.iterations, 32, 'sha256');
  assert.equal(c.hash, esperado.toString('hex'));
}

test('Senhas · contas novas usam sais diferentes para a mesma senha e limpam o formulário', async (t) => {
  const p = await abrir(t, await iniciar(t));
  const resultado = await p.evaluate(async (outro) => {
    const { FrontierBackend: api, document, localStorage } = globalThis;
    const entrada = { name: 'Bia', email: outro, password: 'exemplo123' };
    const { user } = await api.register(entrada);
    return {
      camposLimpos: [...document.querySelectorAll('input[type=password]')].every((c) => !c.value),
      armazenamento: { ...localStorage },
      user,
    };
  }, outro);
  assert.ok(resultado.camposLimpos);
  assert.ok(!JSON.stringify(resultado).includes('exemplo123'));
  assert.ok(!Object.hasOwn(resultado.user.user_metadata, 'credential'));
  const lista = JSON.parse(resultado.armazenamento[contas]);
  conferir(lista[email], 'exemplo123');
  conferir(lista[outro], 'exemplo123');
  assert.notEqual(lista[email].credential.salt, lista[outro].credential.salt);
  assert.notEqual(lista[email].credential.hash, lista[outro].credential.hash);
});

test('Senhas · no celular, a migração sem sessão preserva as duas contas, as notas e as preferências', async (t) => {
  const p = await abrir(t, await iniciar(t), { cadastrar: false, celular: true });
  const chaveDados = 'frontier_data_v5_' + btoa(email).replace(/=/g, '');
  await p.evaluate(
    ({ contas, antigas, chaveDados }) => {
      localStorage.setItem(contas, JSON.stringify(antigas));
      localStorage.setItem(
        chaveDados,
        JSON.stringify({ notes: [{ id: 'n1', title: 'Nota anterior', content: 'Teste' }] }),
      );
    },
    { contas, antigas, chaveDados },
  );
  await p.reload();
  await p.waitForFunction(
    (chave) => Object.values(JSON.parse(localStorage.getItem(chave))).every((a) => a.credential),
    contas,
  );
  const texto = await p.evaluate((chave) => localStorage.getItem(chave), contas);
  const migradas = JSON.parse(texto);
  for (const [id, antiga] of Object.entries(antigas)) {
    conferir(migradas[id], antiga.password);
    assert.ok(!texto.includes(antiga.password));
    assert.equal(migradas[id].name, antiga.name);
    assert.deepEqual(migradas[id].preferences, antiga.preferences);
  }
  assert.equal(await p.evaluate((chave) => localStorage.getItem(chave), sessao), null);
  await preencher(p, { loginEmail: email.toUpperCase(), loginPassword: senha.trim() });
  await p.click('#loginForm [type=submit]');
  await p.waitForSelector('#loginMessage.error');
  assert.equal(await p.evaluate((chave) => localStorage.getItem(chave), sessao), null);
  await p.fill('#loginPassword', senha);
  await p.click('#loginForm [type=submit]');
  await p.waitForSelector('#appShell');
  assert.equal(await p.inputValue('#loginPassword'), '');
  await recarregar(p);
  assert.equal((await dados(p)).notes[0].title, 'Nota anterior');
  assert.equal(await p.evaluate((chave) => localStorage.getItem(chave), contas), texto);
});

test('Senhas · migração mantém a sessão ativa e a edição de preferências preserva o verificador', async () => {
  const { api, valores } = simular(antigas);
  valores.set(sessao, email);
  const user = await api.getCurrentUser();
  assert.equal(user.email, email);
  assert.equal(user.user_metadata.theme, 'kuromi');
  const anterior = JSON.parse(valores.get(contas))[email];
  conferir(anterior, senha);
  await api.updatePreferences({ display_name: 'Aninha' });
  await api.logout();
  assert.equal(
    (await api.login({ email, password: senha })).user.user_metadata.display_name,
    'Aninha',
  );
  assert.deepEqual(JSON.parse(valores.get(contas))[email].credential, anterior.credential);
});

test('Senhas · sem Web Crypto o cadastro e a migração param sem salvar senha ou abrir sessão', async () => {
  const { api, valores } = simular(null, { crypto: {} });
  await assert.rejects(api.register({ name: 'Ana', email, password: senha }), /HTTPS/);
  assert.equal(valores.size, 0);
  const original = JSON.stringify(antigas);
  valores.set(contas, original);
  await assert.rejects(api.login({ email, password: senha }), /HTTPS/);
  assert.equal(valores.get(contas), original);
  assert.equal(valores.has(sessao), false);
});

test('Senhas · falha de gravação conserva o registro anterior e permite repetir a migração', async () => {
  const { api, localStorage, valores } = simular(antigas);
  const salvar = localStorage.setItem;
  localStorage.setItem = () => {
    throw Error('armazenamento cheio');
  };
  await assert.rejects(api.login({ email, password: senha }), /armazenamento/);
  assert.equal(valores.get(contas), JSON.stringify(antigas));
  assert.equal(valores.has(sessao), false);
  localStorage.setItem = salvar;
  await api.login({ email, password: senha });
  assert.equal(valores.get(sessao), email);
  conferir(JSON.parse(valores.get(contas))[email], senha);
});

test('Senhas · uma atualização em outra aba não é substituída pela migração', async () => {
  const { api, valores } = simular(antigas);
  const pendente = api.getCurrentUser();
  const atualizado = JSON.stringify({
    ...antigas,
    [email]: { ...antigas[email], name: 'Novo nome' },
  });
  valores.set(contas, atualizado);
  await assert.rejects(pendente, /outra aba/);
  assert.equal(valores.get(contas), atualizado);
});

test('Senhas · dados inválidos não autorizam login nem são sobrescritos por uma conta nova', async () => {
  const { api, valores } = simular({
    [email]: { credential: { version: 1, iterations: 1, salt: 'abc' } },
  });
  await assert.rejects(api.login({ email, password: senha }), /inválidos/);
  assert.equal(valores.has(sessao), false);
  valores.set(contas, '{incompleto');
  await assert.rejects(api.register({ name: 'Ana', email, password: senha }), /preservados/);
  assert.equal(valores.get(contas), '{incompleto');
});

test('Senhas · no modo Supabase a autenticação usa o cliente e não lê as contas locais', async () => {
  const chamadas = [];
  const auth = {
    signUp: async () => {
      chamadas.push('cadastro');
      return { data: { user: { email }, session: {} } };
    },
    signInWithPassword: async () => {
      chamadas.push('login');
      return { data: { user: { email } } };
    },
    getSession: async () => ({ data: { session: { user: { email } } } }),
  };
  const { api, localStorage, valores } = simular(null, {
    crypto: {},
    FRONTIER_CONFIG: { SUPABASE_URL: 'https://exemplo.invalid', SUPABASE_ANON_KEY: 'simulada' },
    supabase: { createClient: () => ({ auth }) },
  });
  localStorage.getItem = () => assert.fail('Leitura local no modo Supabase');
  assert.equal(api.mode, 'supabase');
  await api.register({ name: 'Ana', email, password: senha });
  await api.login({ email, password: senha });
  assert.equal((await api.getCurrentUser()).email, email);
  assert.deepEqual(chamadas, ['cadastro', 'login']);
  assert.equal(valores.size, 0);
});
