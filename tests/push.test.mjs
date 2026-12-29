import assert from 'node:assert/strict';
import { createHmac, randomBytes } from 'node:crypto';
import { registerHooks } from 'node:module';
import { after, beforeEach, test } from 'node:test';

const chave = randomBytes(32).toString('hex');
const origem = 'https://frontier.invalid/functions/v1/frontier-push';
const agora = () => Math.floor(Date.now() / 1000);
const assinar = (segundo = agora(), segredo = chave, finalidade = 'frontier-push:v1:POST') => ({
  'x-frontier-timestamp': String(segundo),
  'x-frontier-signature': createHmac('sha256', Buffer.from(segredo, 'hex'))
    .update(finalidade + ':' + segundo)
    .digest('hex'),
});

let atender, config, acessos, envios, registros, erroBanco;
const supabase = {
  from(tabela) {
    acessos.push(tabela);
    return {
      select() {
        return this;
      },
      eq(coluna, valor) {
        if (tabela === 'push_subscriptions') {
          assert.equal(coluna, 'enabled');
          assert.equal(valor, true);
          return {
            data: [{ user_id: 'ana', subscription: { endpoint: 'https://push.invalid' } }],
            error: erroBanco,
          };
        }
        if (tabela === 'push_delivery_log') return this;
        assert.equal(valor, 'ana');
        const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(
          new Date(),
        );
        return {
          data:
            tabela === 'calendar_events'
              ? [{ id: 'e1', payload: { date, title: 'Consulta fictícia' } }]
              : [],
        };
      },
      maybeSingle() {
        return { data: registros[0] };
      },
      insert(linha) {
        registros.push(linha);
      },
    };
  },
};

// Importe o TypeScript da função real. Capture o servidor e substitua os dois
// serviços externos antes de carregar o módulo, sem acessar rede ou credenciais.
const deno = {
  env: { get: (nome) => config[nome] },
  serve(fn) {
    atender = fn;
  },
  cliente() {
    acessos.push('cliente');
    return supabase;
  },
  push: {
    setVapidDetails() {
      acessos.push('VAPID');
    },
    sendNotification(destino, conteudo) {
      envios.push([destino, JSON.parse(conteudo)]);
    },
  },
};
function reiniciar() {
  config = {
    FRONTIER_PUSH_CRON_SECRET: chave,
    SUPABASE_URL: 'https://supabase.invalid',
    SUPABASE_SERVICE_ROLE_KEY: 'servico-ficticio',
    VAPID_PUBLIC_KEY: 'publica-ficticia',
    VAPID_PRIVATE_KEY: 'privada-ficticia',
  };
  acessos = [];
  envios = [];
  registros = [];
  erroBanco = null;
}
reiniciar();
beforeEach(reiniciar);
globalThis.Deno = deno;
after(() => {
  delete globalThis.Deno;
});
const modulos = new Map([
  [
    'https://esm.sh/@supabase/supabase-js@2',
    'export const createClient = globalThis.Deno.cliente;',
  ],
  ['npm:web-push@3.6.7', 'export default globalThis.Deno.push;'],
]);
const ganchos = registerHooks({
  resolve(nome, contexto, proximo) {
    if (nome === '../supabase/functions/frontier-push/index.ts') {
      return { ...proximo(nome, contexto), format: 'module-typescript' };
    }
    if (!modulos.has(nome)) return proximo(nome, contexto);
    return {
      shortCircuit: true,
      url: 'data:text/javascript,' + encodeURIComponent(modulos.get(nome)),
    };
  },
});
try {
  await import('../supabase/functions/frontier-push/index.ts');
} finally {
  ganchos.deregister();
}

const chamar = (headers, opcoes = {}) =>
  atender(new Request(origem, { method: 'POST', headers, ...opcoes }));
async function recusar(headers, status = 401, opcoes) {
  const resposta = await chamar(headers, opcoes);
  assert.equal(resposta.status, status);
  assert.deepEqual(acessos, []);
  assert.deepEqual(envios, []);
  assert.deepEqual(registros, []);
  assert.ok(!(await resposta.text()).includes(chave));
  return resposta;
}

test('Push · exige POST mesmo com assinatura válida', async () => {
  for (const method of ['GET', 'PUT', 'OPTIONS']) {
    const resposta = await recusar(assinar(), 405, { method });
    assert.equal(resposta.headers.get('allow'), 'POST');
  }
});

test('Push · sessão do aplicativo e assinatura no corpo ou URL não autorizam o envio', async () => {
  await recusar({});
  const headers = assinar();
  await recusar({ authorization: 'Bearer sessao-ficticia', apikey: 'publica' }, 401, {
    body: JSON.stringify(headers),
  });
  const resposta = await atender(
    new Request(origem + '?' + new URLSearchParams(headers), { method: 'POST' }),
  );
  assert.equal(resposta.status, 401);
  assert.deepEqual(acessos, []);
});

test('Push · uma chave ausente ou malformada mantém a função desativada', async () => {
  for (const valor of [undefined, '', ' ', 'curta', 'z'.repeat(64), chave + ' ']) {
    config.FRONTIER_PUSH_CRON_SECRET = valor;
    await recusar(assinar(), 503);
  }
});

test('Push · rejeita cabeçalhos incompletos, duplicados ou malformados', async () => {
  const h = assinar();
  for (const nome of Object.keys(h)) {
    const resto = { ...h };
    delete resto[nome];
    await recusar(resto);
    await recusar({ ...h, [nome]: h[nome] + ',' + h[nome] });
    await recusar({ ...h, [nome]: h[nome] + 'x' });
  }
});

test('Push · confere a chave, a finalidade e o horário assinados', async () => {
  const instante = agora();
  await recusar(assinar(instante, randomBytes(32).toString('hex')));
  await recusar(assinar(instante, chave, 'outra-funcao:v1:POST'));
  await recusar({ ...assinar(instante), 'x-frontier-timestamp': String(instante - 1) });
});

test('Push · recusa uma assinatura vencida ou adiantada demais', async () => {
  await recusar(assinar(agora() - 121));
  await recusar(assinar(agora() + 60));
});

test('Push · verifica a autorização antes de verificar as chaves de envio', async () => {
  delete config.VAPID_PRIVATE_KEY;
  await recusar({});
  await recusar(assinar(), 503);
});

test('Push · uma chamada válida envia o aviso e preserva o controle diário', async () => {
  const resposta = await chamar(assinar());
  assert.equal(resposta.status, 200);
  assert.deepEqual(await resposta.json(), { ok: true, sent: 1 });
  assert.equal(registros.length, 1);
  assert.equal(registros[0].user_id, 'ana');
  assert.match(registros[0].delivery_key, /^daily:/);
  assert.match(envios[0][1].body, /Consulta fictícia/);
  const segunda = await chamar(assinar(agora() - 1));
  assert.deepEqual(await segunda.json(), { ok: true, sent: 0 });
  assert.equal(envios.length, 1);
});

test('Push · protege detalhes de falhas internas e não registra entrega em caso de erro', async () => {
  erroBanco = { message: 'detalhe privado' };
  const resposta = await chamar(assinar());
  assert.equal(resposta.status, 500);
  assert.doesNotMatch(await resposta.text(), /detalhe privado/);
  assert.deepEqual(envios, []);
  assert.deepEqual(registros, []);
});
