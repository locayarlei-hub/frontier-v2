# Bateria de referência do Frontier 1.5.4

Estes são os cenários que passaram na última verificação da [correção 10](https://github.com/locayarlei-hub/frontier-v2/commit/804c6be8c4f4774ec25bf89ab40b1f3af798fd35). As verificações específicas de cada cenário foram preservadas. As cópias idênticas de celular usam o mesmo arquivo com uma tela diferente.

## Execução

Na Etapa 1 usamos Node.js 24.22.3, biblioteca `playwright` 1.62.1 disponível para o Node e Chromium 156 no Linux. A preparação automática de uma máquina nova continua pendente. O executor aceita `CHROMIUM_PATH` para indicar outro binário, procura `/usr/bin/chromium` ou usa o Chromium instalado pelo Playwright.

Na raiz do repositório, execute a bateria completa.

```sh
node tests/preservados/executar.cjs
```

Para investigar uma única situação, use o nome do arquivo de [casos](casos) sem a extensão. O parâmetro `mobile` seleciona a tela móvel.

```sh
node tests/preservados/executar.cjs main08
node tests/preservados/executar.cjs main08 mobile
```

O resultado de referência é **60/60 execuções aprovadas**. Qualquer falha retorna um código de saída diferente de zero. Investigue o cenário identificado e a mensagem de erro antes de repetir. Os roteiros não exigem Live Server, credenciais nem alterações em `js/config.js`.

## O que é reproduzido

- [plano.json](plano.json) lista 41 casos. Todos rodam em computador e 19 também em tela de 390 × 844 com toque simulado.
- [ambiente.cjs](ambiente.cjs) abre um contexto isolado por execução, com data inicial de 20 de maio de 2026, idioma pt-BR e fuso de São Paulo. Prepara as contas A e B, uma entrada de R$ 3.000 e uma reserva de R$ 800 para Curso.
- O navegador usa `https://frontier.test` com respostas locais. Requisições externas são bloqueadas e a configuração da instalação é substituída em memória. O Service Worker permanece desativado.
- 31 casos usam a demonstração local. Os 10 com `simulado` ativo carregam [supabase-simulado.js](supabase-simulado.js) para testar o cliente do Frontier com respostas controladas, inclusive recusa, demora e perda da resposta.

| Grupo de arquivos | Finalidade |
| --- | --- |
| Sem sufixo numérico | Desvinculação de reservas, previsões, dados antigos e efeitos em projetos e dívidas |
| `07` | Redução, alteração e exclusão de aportes já utilizados |
| `08` | Recorrências, centavos, datas e limites de reserva e dívida |
| `09` | Reservas esgotadas, vínculos antigos, adiamentos e contas diferentes |
| `10` | Falhas de gravação, sessão, pagamentos, projetos, tentativas simultâneas e recarga |

Consulte também as [regras de negócio](../../docs/BUSINESS_RULES.md) e o [roteiro manual](../../TESTES.md). O simulador não reproduz autenticação real, políticas de acesso ou transações do banco. A simulação de tela não substitui um aparelho físico.
