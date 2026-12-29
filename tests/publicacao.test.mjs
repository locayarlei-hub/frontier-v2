import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { validarAvanco, validarConfiguracao, validarVersoes } from '../scripts/publicacao.mjs';

const versao = '1.5.4';
const referencia = {
  versao,
  pacote: { version: versao },
  lock: { version: versao, packages: { '': { version: versao } } },
  html: '<small>Frontier 1.5.4 — Teste</small><script src="js/app.js?v=1.5.4"></script><script src="js/config.js?v=1.5.4"></script>',
  worker: 'const CACHE = "frontier-v1.5.4"; const SHELL = ["./js/app.js?v=1.5.4"];',
  historico: '# Frontier 1.5.4 — Teste',
};

test('Publicação · recusa versão divergente, arquivo antigo e cache incompatível', () => {
  validarVersoes(referencia);
  for (const mudanca of [
    { pacote: { version: '1.4.0' } },
    { lock: { ...referencia.lock, version: '1.5.2' } },
    { html: referencia.html.replace('app.js?v=1.5.4', 'app.js?v=1.5.2') },
    { worker: referencia.worker.replace('v1.5.4', 'v1.5.0') },
    { worker: referencia.worker.replace('app.js', 'outro.js') },
    { historico: '# Frontier 1.5.3 — Teste' },
  ])
    assert.throws(() => validarVersoes({ ...referencia, ...mudanca }));
});

test('Publicação · a versão avança numericamente e aceita a base histórica', () => {
  validarAvanco('Frontier 1.3 — Season Finale', versao, ['index.html']);
  validarAvanco('1.5.9', '1.5.10', ['js/app.js']);
  validarAvanco('1.5.4', '1.5.4', ['README.md']);
  assert.throws(() => validarAvanco('1.5.4', '1.5.4', ['js/app.js']));
  assert.throws(() => validarAvanco('1.5.4', '1.5.3', ['index.html']));
  assert.throws(() => validarAvanco('1.5.4', '1.5.5-beta', ['index.html']));
});

const exemplo =
  'window.FRONTIER_CONFIG = { SUPABASE_URL: "https://exemplo.supabase.co", SUPABASE_ANON_KEY: "sb_publishable_exemplo", VAPID_PUBLIC_KEY: "" };';
test('Publicação · rejeita a configuração vazia da demonstração', () => {
  validarConfiguracao(exemplo);
  assert.throws(() => validarConfiguracao(exemplo.replace('https://exemplo.supabase.co', '')));
  assert.throws(() => validarConfiguracao(exemplo.replace('sb_publishable_exemplo', '')));
});

test('Publicação · recusa chave privada, campo extra e código executável sem expor valores', () => {
  for (const fonte of [
    exemplo.replace('sb_publishable_exemplo', 'sb_secret_exemplo'),
    exemplo.replace('VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY'),
    exemplo.replace('{', '{ EXTRA: "exemplo",'),
    exemplo + ' throw new Error("exemplo");',
  ])
    assert.throws(
      () => validarConfiguracao(fonte),
      (erro) => !erro.message.includes('exemplo'),
    );
});

test('Publicação · a regra da main exige o mesmo teste anunciado pelo GitHub Actions', () => {
  const ler = (nome) => readFileSync(new URL('../.github/' + nome, import.meta.url), 'utf8');
  const regra = JSON.parse(ler('regras-main.json'));
  const verificacao = regra.rules.find((r) => r.type === 'required_status_checks').parameters;
  assert.deepEqual(regra.conditions.ref_name.include, ['refs/heads/main']);
  assert.ok(verificacao.strict_required_status_checks_policy);
  const [teste] = verificacao.required_status_checks;
  assert.equal(teste.integration_id, 15368);
  assert.equal(teste.context, 'Frontier - testes e publicacao');
  assert.ok(ler('workflows/verificar.yml').includes('name: ' + teste.context));
  for (const tipo of ['pull_request', 'non_fast_forward', 'deletion'])
    assert.ok(regra.rules.some((r) => r.type === tipo));
});
