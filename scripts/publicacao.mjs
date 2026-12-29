import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

function exigir(condicao, mensagem) {
  if (!condicao) throw new Error(mensagem);
}

function partes(versao) {
  exigir(
    /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(versao),
    'Use uma versão estável no formato X.Y.Z.',
  );
  return versao.split('.').map(Number);
}

export function validarAvanco(anterior, versao, alterados) {
  // A publicação da série 1.3 antecede o formato X.Y.Z.
  const base = partes(anterior === 'Frontier 1.3 — Season Finale' ? '1.3.0' : anterior);
  const nova = partes(versao);
  const indice = nova.findIndex((v, i) => v !== base[i]);
  const mudaSite = alterados.some((caminho) =>
    /^(?:js\/|css\/|icons\/|index\.html$|service-worker\.js$|manifest\.webmanifest$|robots\.txt$|_config\.yml$)/.test(
      caminho,
    ),
  );
  if (indice === -1)
    exigir(!mudaSite, 'Atualize a versão e o cache antes de publicar mudanças no site.');
  else exigir(nova[indice] > base[indice], 'A versão de publicação deve avançar.');
}

export function validarVersoes({ versao, pacote, lock, html, worker, historico }) {
  partes(versao);
  exigir(
    [pacote.version, lock.version, lock.packages?.['']?.version].every((v) => v === versao),
    'Versões divergentes em VERSION.txt, package.json ou package-lock.json.',
  );
  exigir(
    historico.startsWith('# Frontier ' + versao + ' '),
    'Atualize o cabeçalho de CHANGELOG.md.',
  );
  exigir(html.includes('<small>Frontier ' + versao + ' '), 'Confira a versão em Configurações.');
  exigir(
    worker.match(/const CACHE\s*=\s*["']([^"']+)["']/)?.[1] === 'frontier-v' + versao,
    'O cache da PWA deve acompanhar VERSION.txt.',
  );
  const recursos = Array.from(
    html.matchAll(/(?:src|href)=["']((?:css|js)\/[^"']+)["']/g),
    (item) => item[1],
  );
  exigir(
    recursos.some((url) => url.startsWith('js/app.js?')) &&
      recursos.some((url) => url.startsWith('js/config.js?')),
    'Falta o aplicativo ou a configuração em index.html.',
  );
  for (const url of recursos) {
    exigir(url.endsWith('?v=' + versao), 'Atualize os parâmetros de versão de index.html.');
    if (!url.startsWith('js/config.js?'))
      exigir(worker.includes('./' + url), 'Confira os recursos da PWA em service-worker.js.');
  }
}

// Leia somente literais. Não execute o arquivo enviado pelo pull request nem registre seus valores.
export function validarConfiguracao(fonte) {
  const literal = fonte.trim().match(/^window\.FRONTIER_CONFIG\s*=\s*(\{[\s\S]*\})\s*;?$/)?.[1];
  let config;
  try {
    config = JSON.parse(literal?.replace(/([{,]\s*)(\w+)\s*:/g, '$1"$2":'));
  } catch {
    throw new Error('Confira o formato literal de js/config.js.');
  }
  exigir(
    Object.keys(config).sort().join(',') === 'SUPABASE_ANON_KEY,SUPABASE_URL,VAPID_PUBLIC_KEY',
    'Somente as três propriedades públicas são permitidas em js/config.js.',
  );
  exigir(
    /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(config.SUPABASE_URL),
    'URL pública do Supabase ausente ou inválida.',
  );
  exigir(
    /^sb_publishable_[A-Za-z0-9_-]+$/.test(config.SUPABASE_ANON_KEY),
    'Use a chave publicável do projeto neste cliente.',
  );
  exigir(
    typeof config.VAPID_PUBLIC_KEY === 'string' &&
      /^(?:[A-Za-z0-9_-]{87})?$/.test(config.VAPID_PUBLIC_KEY),
    'Use apenas a chave pública VAPID ou deixe o campo vazio.',
  );
}

export function verificarPublicacao(base) {
  const ler = (arquivo) => readFileSync(arquivo, 'utf8');
  const versao = ler('VERSION.txt').trim();
  validarVersoes({
    versao,
    pacote: JSON.parse(ler('package.json')),
    lock: JSON.parse(ler('package-lock.json')),
    html: ler('index.html'),
    worker: ler('service-worker.js'),
    historico: ler('CHANGELOG.md'),
  });
  validarConfiguracao(ler('js/config.js'));
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8' });
  if (existsSync('.git') || base) {
    const arquivos = git('ls-files', '-z').split('\0');
    exigir(
      !arquivos.some((nome) => /(?:^|\/)\.env(?:\.|$)|\.(?:pem|key|p12|pfx)$/i.test(nome)),
      'Arquivo de ambiente ou chave privada no Git. Revise os arquivos rastreados.',
    );
  }
  if (base) {
    exigir(/^[a-f0-9]{40}$/.test(base), 'Informe o SHA completo da base de publicação.');
    const anterior = git('show', base + ':VERSION.txt').trim();
    const alterados = git('diff', '--no-renames', '--name-only', '-z', base, '--').split('\0');
    validarAvanco(anterior, versao, alterados);
  }
  return versao;
}

if (import.meta.main) {
  const versao = verificarPublicacao(process.env.FRONTIER_BASE_SHA);
  console.log('Versão e configuração pública conferidas para o Frontier', versao);
}
