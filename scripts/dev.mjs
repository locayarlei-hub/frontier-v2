import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';

const raiz = new URL('../', import.meta.url);
const tipos = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
};

// Somente arquivos do site. A configuração da instalação nunca é lida.
const arquivos = new Set([
  'index.html',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'css/styles-1.5.css',
  'css/visao-geral.css',
  'css/financas.css',
  'css/fonts/Lora-Bold.woff2',
  'css/fonts/WorkSans-Regular.woff2',
  'css/fonts/WorkSans-Bold.woff2',
  'js/backend.js',
  'js/charts.js',
  'js/app.js',
  'js/theme-worlds-1.5.js',
]);

async function conteudo(nome, lerServiceWorker) {
  if (nome === 'js/config.js') {
    return 'window.FRONTIER_CONFIG = { SUPABASE_URL: "", SUPABASE_ANON_KEY: "", VAPID_PUBLIC_KEY: "" };';
  }
  // O logout aguarda serviceWorker.ready. Mantenha o registro local sem cache ou push.
  if (nome === 'service-worker.js') {
    // Só a suíte de PWA fornece o arquivo real em uma origem temporária.
    if (lerServiceWorker) return lerServiceWorker();
    return 'self.addEventListener("install", () => self.skipWaiting());';
  }
  if (!arquivos.has(nome)) return null;
  const dados = await readFile(new URL(nome, raiz));
  if (nome !== 'index.html') return dados;
  return dados
    .toString()
    .replace(
      /<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/@supabase\/supabase-js@[^"]+"><\/script>/g,
      '',
    );
}

export function criarServidor({ lerServiceWorker } = {}) {
  return createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; connect-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
    );
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return res.writeHead(405, { Allow: 'GET, HEAD' }).end();
    }
    const rota = req.url.split('?')[0];
    const nome = rota === '/' ? 'index.html' : rota.slice(1);
    try {
      const resposta = await conteudo(nome, lerServiceWorker);
      if (resposta === null) return res.writeHead(404).end();
      res.writeHead(200, { 'Content-Type': tipos[extname(nome)] });
      res.end(req.method === 'HEAD' ? undefined : resposta);
    } catch (erro) {
      console.error(erro.message);
      res.writeHead(500).end();
    }
  });
}

if (import.meta.main) {
  const porta = Number(process.env.PORT ?? 3000);
  const servidor = criarServidor();
  servidor.on('error', (erro) => {
    console.error(
      erro.code === 'EADDRINUSE'
        ? 'Porta ocupada. Escolha outra pela variável PORT.'
        : erro.message,
    );
    process.exitCode = 1;
  });
  servidor.listen(porta, '127.0.0.1', () => {
    console.log(`Frontier em demonstração local — http://127.0.0.1:${servidor.address().port}/`);
    console.log('Use dados fictícios e uma senha descartável. Para encerrar, pressione Ctrl+C.');
  });
}
