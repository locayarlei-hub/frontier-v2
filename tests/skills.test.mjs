import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const raiz = new URL('../.agents/', import.meta.url);
const ler = (nome) => readFileSync(new URL(nome, raiz), 'utf8');
const arquivos = (pasta) =>
  readdirSync(new URL(pasta, raiz), { withFileTypes: true }).filter(
    (item) => item.name !== '.DS_Store' && !(item.isDirectory() && item.name === '__pycache__'),
  );
const nomes = [
  'agent-browser',
  'ai-seo',
  'anti-ui-slop',
  'canvas-design',
  'caveman',
  'content-strategy',
  'find-skills',
  'grill-me',
  'pricing',
  'seo-audit',
  'video-lens',
  'video-use',
  'web-design-guidelines',
];

test('Skills · cada pacote tem nome, descrição e ativação implícita no Codex', () => {
  assert.deepEqual(
    arquivos('skills/')
      .map((item) => item.name)
      .sort(),
    nomes,
  );
  for (const nome of nomes) {
    const pasta = `skills/${nome}/`;
    const cabecalho = ler(pasta + 'SKILL.md').match(/^---\n([\s\S]+?)\n---\n/)?.[1];
    assert.ok(cabecalho, nome);
    assert.equal(cabecalho.match(/^name: (.+)$/m)?.[1], nome);
    assert.match(cabecalho, /^description: \S.+$/m, nome);
    const config = ler(pasta + 'agents/openai.yaml');
    assert.ok(config.includes('\npolicy:\n  allow_implicit_invocation: true\n'), nome);
    assert.ok(config.includes(`$${nome} `), nome);
  }
});

// Leia os bytes locais sem importar módulos ou executar instruções dos pacotes.
function inventario(pasta) {
  const linhas = [];
  for (const item of arquivos(pasta)) {
    const caminho = pasta + item.name;
    if (item.isDirectory()) {
      linhas.push(...inventario(caminho + '/'));
      continue;
    }
    assert.ok(item.isFile(), caminho);
    const dados = readFileSync(new URL(caminho, raiz));
    const soma = createHash('sha256').update(dados).digest('hex');
    linhas.push(`${soma}  ${caminho}`);
  }
  return linhas;
}

test('Skills · todos os arquivos correspondem aos pacotes revisados', () => {
  const esperados = ler('SHA256SUMS').trimEnd().split('\n');
  assert.deepEqual(inventario('skills/').sort(), esperados.sort());
});
