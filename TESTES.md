# Roteiro de testes do Frontier 1.5.4

Use o [modo demonstração local](README.md#teste-local-pelo-vs-code) com dados fictícios. Os itens abaixo descrevem os resultados esperados. Registre separadamente o que passou e o que falhou.

## Testes automatizados

Após [preparar o ambiente](README.md#teste-local-pelo-vs-code), execute `npm run check` na raiz. Esse comando executa `npm run check:publicacao`, ESLint, Prettier e `npm test`. O testador do Node.js identifica cada teste e exibe os totais. O Playwright inicia o navegador em segundo plano. Os grupos usam dados fictícios, dispensam credenciais e preservam `js/config.js`.

| Grupo | Comando | Comportamentos exercitados |
| --- | --- | --- |
| [Ambiente](scripts/dev.test.mjs) | `npm run test:dev` | Arquivos permitidos e configuração de demonstração em memória |
| [Skills do Codex](tests/skills.test.mjs) | `node --test tests/skills.test.mjs` | Descoberta por nome, descrição, seleção implícita e integridade dos 13 pacotes |
| [Cálculos](tests/calculos.test.mjs) | `npm run test:calculos` | Valores em reais, parcelas, dívidas, transferências, reservas, previsões, datas, progresso e dias de hábito |
| [Finanças e dívidas](tests/preservados/README.md) | `npm run test:financas` | 41 roteiros com 19 repetições em tela móvel simulada. Inclui respostas simuladas do Supabase e falhas de gravação |
| [Painel de Dívidas](tests/painel-dividas.test.mjs) | `node --test tests/painel-dividas.test.mjs` | Vencimentos, filtros, histórico, pagamentos, teclado e telas pequenas |
| [Painel de Finanças](tests/painel-financas.test.mjs) | `node --test tests/painel-financas.test.mjs` | Extrato, filtros, saldos, contas, edição, reservas, telas pequenas e temas |
| [Visão Geral](tests/visao-geral.test.mjs) | `node --test tests/visao-geral.test.mjs` | Valores, atalhos, teclado, quatro temas, tamanhos de tela, estado inicial e mais de dez itens |
| [Acessibilidade](tests/acessibilidade.test.mjs) | `node --test tests/acessibilidade.test.mjs` | Teclado, foco, nomes acessíveis, contraste, texto ampliado e movimento reduzido |
| [Módulos](tests/modulos.test.mjs) | `npm run test:modulos` | Cadastro, sessão, isolamento entre contas locais, notas, pesquisa, projetos, estudos, agenda, notificações, hábitos, revisão mensal, livros, veículos, animais e preferências. Inclui temas em computador e tela móvel |
| [Senhas locais](tests/senhas.test.mjs) | `npm run test:senhas` | Verificador por conta, migração de dados antigos, sessão, falhas de gravação e autenticação Supabase simulada |
| [Autorização de push](tests/push.test.mjs) | `npm run test:push` | Assinatura, validade, configuração, falhas e envio simulado com controle diário |
| [PWA](tests/pwa.test.mjs) | `npm run test:pwa` | Cache do manifesto, recarga de nota sem rede e atualização sobre uma versão anterior simulada |
| [Publicação](tests/publicacao.test.mjs) | `node --test tests/publicacao.test.mjs` | Versão, cache, configuração pública e correspondência entre o teste do Actions e a regra proposta para a main |

Na execução completa, o [relatório](scripts/relatorio.mjs) devolve erro se houver falha, cancelamento, teste ignorado ou pendência. Também exige o mínimo de aprovações de cada grupo, hoje 144 no total. Ao ampliar ou reorganizar os testes, revise os mínimos por arquivo e preserve a cobertura existente. Os comandos por grupo continuam disponíveis para diagnóstico.

O [guia de publicação](docs/PUBLICACAO.md) explica como comparar a versão com a `main` e acompanhar os testes no GitHub.

Para repetir só um cenário financeiro, use `npm run test:financas -- main08 mobile`. Para filtrar por nome em outro grupo, rode, por exemplo, `node --test --test-name-pattern="Agenda" tests/modulos.test.mjs`. O nome do cenário e a linha da falha aparecem no relatório.

### Skills do Codex

Execute `node --test tests/skills.test.mjs`. O teste lê o formato dos 13 pacotes e compara todos os arquivos com [SHA256SUMS](.agents/SHA256SUMS), sem executar código de terceiros. `npm run test:dev` também confirma que a demonstração responde 404 para pedidos de instruções, inventário, scripts, modelos e imagens das Skills.

Para conferir a descoberta real, abra o Codex na raiz da branch e consulte `/skills`. Confira os [13 nomes](AGENTS.md#skills-do-projeto) e experimente um pedido como “Use $pricing para comparar dois planos fictícios”. A seleção automática depende da descrição, do pedido e do cliente. Os testes de integração contínua dispensam o Codex e serviços externos das Skills.

Ao trocar um pacote, valide a origem, os arquivos e os controles de segurança antes de atualizar as linhas correspondentes do inventário. Preserve os caminhos relativos a `.agents/`, o SHA-256 em hexadecimal e dois espaços entre a soma e o caminho. Uma divergência inesperada deve ser investigada antes de aceitar outro arquivo.

### Senhas locais

Execute `npm run test:senhas`. O Chromium confere o cadastro em computador e a migração em tela móvel simulada. Com dados fictícios, duas contas com a mesma senha devem ter verificadores diferentes. O teste compara a derivação da Web Crypto API com a implementação do Node.js. Depois da migração, confira que o campo de senha antiga desapareceu e que o login preserva espaços, acentos, notas e preferências.

As verificações isoladas incluem sessão ativa, falta de Web Crypto, erro de gravação, alterações em outra aba e registros inválidos. Um cliente simulado confirma que a autenticação pelo Supabase dispensa o registro de contas locais. Veja os [limites da proteção](docs/BANCO_E_SEGURANCA.md#senhas-da-demonstração-local).

### Banco de dados e segurança

Com Docker disponível, execute `npm run test:banco` na raiz. O [relatório do banco](scripts/relatorio-banco.mjs) exige as 11 verificações de instalação, migrações, restauração, isolamento e integração, além de oito verificações de separação entre servidores. Todos os testes usam identidades fictícias.

O [cenário de perfis](tests/banco/perfis.sql) inclui permissões adicionais de leitura. Confira que a migração preserva os registros, limita cada pessoa ao próprio e-mail e impede acesso de visitantes. Os [testes de escrita](tests/banco/escrita-perfis.sql) incluem cadastro, edição, troca de titular e exclusão. A suíte também verifica a recusa de uma estrutura incompatível e consulta os perfis via PostgREST após restauração.

Para repetir apenas o [ensaio de separação](docs/BANCO_E_SEGURANCA.md#ensaio-de-separação), execute `npm run test:separacao`. Confira a seleção dos registros, o novo titular, a repetição, a reversão de conflitos, a detecção de mudanças e a recarga dos dados pela API. Os oito testes já estão incluídos em `npm run test:banco`.

O GitHub Actions roda os dois grupos em passos separados. Para aprovar a entrega, confira **19 testes de banco e 144 testes da suíte principal**, sem falhas ou pendências. `npm run check` continua disponível em máquinas sem Docker.

### Autorização das notificações

Os nove testes de `npm run test:push` carregam o TypeScript da função e substituem o servidor, o Supabase e o serviço de entrega. Antes de aceitar uma chamada, a função verifica o método e uma assinatura com horário. Requisições recusadas não devem consultar dados nem iniciar envios. Com uma chamada válida, o aviso de teste é enviado uma vez e o registro diário impede a repetição em uma segunda chamada.

Em `npm run test:banco`, o PostgreSQL executa o [comando do agendador](supabase/cron/frontier-push.sql) em uma base descartável com `pgcrypto`, Vault fictício e HTTP simulado. O teste compara a assinatura com a gerada pelo Node.js e verifica que a chave fica fora do pedido. A implantação, o gateway e a entrega em aparelho físico exigem validação separada conforme o [guia](GUIA_NOTIFICACOES.md).

### Painel de Dívidas

Execute `node --test tests/painel-dividas.test.mjs` e preserve a [bateria financeira](tests/preservados/README.md) na verificação completa.

- Confira a ordem por vencimento com dívidas atrasadas, em dia, sem data e quitadas. A ordem persistida deve permanecer igual. Para uma parcela de R$ 150 com saldo de R$ 40, o formulário deve sugerir R$ 40. As quitadas não oferecem pagamento.
- Combine a busca por observação, a prioridade e o status. Confira a mensagem de busca vazia, os totais gerais e a limpeza. Pelo teclado, siga o próximo vencimento mesmo quando o filtro ocultar a dívida.
- Com R$ 900 em aberto e seis das doze parcelas pagas, registre R$ 75 duas vezes. O vencimento muda somente após a segunda parte. Quite com R$ 750 e confira os três lançamentos, o saldo da conta e o histórico após recarregar.
- Confira a exclusão de um pagamento pelo histórico, com cancelamento e confirmação, mantendo a previsão. Depois, em outro cenário, edite e exclua o cadastro de uma dívida pelo botão de três pontos. O pagamento deve continuar em Finanças.
- Teste os quatro temas em 320, 390, 768, 1024 e 1440 px com os dados de exemplo. O botão Registrar pagamento deve ficar acima da barra inferior. Em 320 px, confira nomes longos e valores altos com fonte a 200% no painel, nos filtros e nas janelas.

### Painel de Finanças

Execute `node --test tests/painel-financas.test.mjs` e mantenha a [bateria financeira](tests/preservados/README.md) na execução completa.

- Com R$ 4.100 de entradas, R$ 1.250 de saídas, R$ 650 em reservas e R$ 120 em previsão, confira o total de R$ 2.850 e o disponível de R$ 2.200. O extrato começa pela data mais recente. O botão de visibilidade deve esconder o saldo e os valores das contas sem deslocar o cartão.
- Combine os sete filtros para encontrar a previsão. As entradas e saídas realizadas devem ficar em zero e os saldos gerais devem permanecer iguais. Teste também uma busca sem resultados e a limpeza dos filtros.
- Selecione uma conta, abra um detalhe com Enter e volte da edição com Esc. Confira o foco. Salve uma nova descrição, confira o filtro de conta e recarregue para confirmar a alteração.
- Na aba Reservas, confira a conta de origem e a meta de R$ 2.000. Após usar R$ 350 da reserva de R$ 650, devem restar R$ 300, equivalentes a 15% da meta. Alterne entre Reservas, Dívidas e Movimentações sem alterar os dados.
- Confira a largura do extrato nos quatro temas. Com os cinco itens de exemplo, pelo menos quatro devem aparecer inteiros em 390 × 844 px e os cinco em 1440 × 900 px. Confira 320 e 768 px, o primeiro acesso, nomes longos e a fonte ampliada a 200%.

### Visão Geral

Execute `node --test tests/visao-geral.test.mjs tests/modulos.test.mjs tests/pwa.test.mjs` com dados fictícios.

- Confira o exemplo com saldo inicial de R$ 100, entradas de R$ 4.000, saídas de R$ 1.250 e reserva de R$ 650. O total é R$ 2.850, o disponível é R$ 2.200 e o resultado do mês é R$ 2.750. A previsão de R$ 120 só aparece em Em breve. Ocultar e mostrar o saldo do cartão preserva o extrato e a posição dos outros elementos. O foco do teclado deve ficar dentro do botão.
- Pelo teclado, abra o projeto, volte com Esc, selecione um compromisso no mês seguinte e abra a parcela do dia mesmo com um filtro incompatível em Dívidas. Confira o foco ao marcar e desmarcar um hábito em uma lista com doze itens.
- Em Texas escuro, Texas claro, Barbie e Kuromi, confira quatro itens inteiros na área inicial de 390 × 844 px e o saldo ao lado de Hoje em 1440 × 900 px. Confira também 768 px, a entrada sem cadastros, uma conta com apenas saldo inicial, valores negativos e um título longo com texto ampliado em 320 px.
- Na demonstração sem servidor e sem rede, confira o carregamento das três fontes WOFF2. Em aparelho físico, verifique o teclado virtual, o leitor de tela e a barra inferior ao rolar entre os módulos.

### Acessibilidade e navegação

Execute `node --test tests/acessibilidade.test.mjs` em demonstração local.

- Abra Nova movimentação pelo teclado no computador e no celular simulado. O foco deve começar em Tipo, passar por Valor e permanecer na janela nas duas direções. Esc deve devolver o foco ao botão de origem. Digite uma descrição, recuse o descarte e confira o texto. Aceite o descarte e confira que não houve gravação.
- Confira a associação dos 19 diálogos aos seus títulos, os botões de fechar, os rótulos dos campos, o atalho para o conteúdo, a página atual e a seleção de Dívidas. Navegue com setas e Esc em Adicionar e nos resultados da busca. Abra um cartão de projeto e a edição sobre os detalhes. Confira o retorno do foco a cada fechamento.
- Em cada aparência, confira pelo menos 4,5 para 1 entre o texto e o fundo sólido de Adicionar, Movimentação e a aba ativa. A razão usa a luminância relativa das cores calculadas pelo navegador.
- Em 320 px com fonte raiz a 200% e movimento reduzido, confira a largura da Visão Geral, das Configurações e de Finanças. Confira se o campo Data cabe no rótulo com a fonte padrão, DejaVu Sans e fonte monoespaçada. Use Tab em Nova movimentação até Salvar. Confira a visibilidade do centro dos campos, o contorno do foco e a ausência de transições.
- Na validação manual, repita o percurso com zoom real a 200% e com leitor de tela. Confira a leitura dos títulos, dos rótulos, dos resultados e dos erros. A automação do Chromium cobre parte dessas verificações.

### Agenda no celular

Execute `node --test --test-name-pattern="Agenda móvel" tests/modulos.test.mjs` em demonstração local.

- Use 320 px com início da semana na segunda-feira e 390 px com início no domingo. Abra a Agenda pela Visão Geral com um compromisso de título longo sem espaços. Confira a largura das duas páginas, os sete cabeçalhos e o alinhamento das 42 datas, sem rolagem horizontal.
- Confira se as setas cabem na tela e medem pelo menos 44 × 44 px. Avance de maio para junho de 2026 por toque e volte a maio. Selecione o dia 20 e confira a indicação de quatro eventos, a seleção e a lista completa dos quatro títulos.

### Projetos ativos

Execute `node --test --test-name-pattern="Projetos ativos ·" tests/modulos.test.mjs` em demonstração local.

- Com um projeto em andamento a 50% e outro concluído a 100%, confira um projeto ativo e progresso médio de 75%. Mude o primeiro para “Concluído” e confira zero ativos antes e depois de recarregar. Apenas mudar o status preserva os percentuais.
- No celular simulado, com um projeto em cada status, confira três ativos (“Planejando”, “Em andamento” e “Pausado”). Sem projetos e com uma nota para manter os cartões visíveis, confira zero ativos e progresso médio de 0%.

### Itens de Hoje

Execute `node --test --test-name-pattern="Hoje ·" tests/modulos.test.mjs`. A demonstração usa 20 de maio de 2026 no fuso de São Paulo.

- Uma consulta, um prazo de projeto, uma parcela e um hábito devem gerar quatro itens no painel. Confira a categoria do projeto, o credor, o valor e a integridade dos registros. Depois de marcar o hábito e recarregar, devem restar três itens.
- No celular simulado, mantenha as duas consultas de mesmo nome e as três ocorrências de uma viagem no mesmo dia (prazo, início e retorno). O prazo do projeto concluído continua na Agenda. Ele e a dívida quitada ficam fora das pendências de Hoje.

### Prazos da Agenda

Para conferir a contagem de dias e os avisos, execute `node --test --test-name-pattern="Agenda|Animais" tests/calculos.test.mjs tests/modulos.test.mjs`. O dia de referência é o do dispositivo. A contagem considera as datas do calendário, inclusive quando o horário de verão altera a duração de um dia.

No fuso de São Paulo, o teste de 20/05/2026 cria um compromisso para o dia 21 e exige o aviso **Amanhã**. Depois de marcar o aviso como lido e recarregar, o título deve permanecer correto. Uma segunda verificação acompanha um compromisso de 23/05 sem marcação de leitura.

| Data local | Aviso do compromisso de 23/05 | Figura entre os próximos compromissos |
| --- | --- | --- |
| 20/05 | Nenhum | Sim |
| 21/05 | Em 2 dias | Sim |
| 22/05 | Amanhã | Sim |
| 23/05 | Hoje | Sim |
| 24/05 | Nenhum | Não |

Na Visão Geral, o compromisso sai de Em breve e entra em Hoje em 23/05, sem duplicação. A Agenda inclui o próprio dia na lista de próximos compromissos. Os testes conferem as duas telas após recarregar perto da meia-noite. Também verificam viradas de mês e ano, fevereiro bissexto e o prazo de uma vacina no módulo Animais.

### Como ampliar a suíte

- Adicione arquivos `tests/*.test.mjs` ou `tests/*.test.cjs` com `node:test` para que `npm test` os encontre. Preserve os identificadores e o [plano da bateria financeira](tests/preservados/plano.json).
- Para testar uma tela, use o [ambiente de navegador](tests/apoio/navegador.mjs). Cada teste recebe uma sessão vazia. Espere o resultado visível ou a gravação, confira os valores após recarregar e evite esperas por tempo fixo.
- Os [testes de cálculo](tests/calculos.test.mjs) carregam as funções originais de `js/app.js` em memória, antes da inicialização da interface. Revise esse ponto quando a estrutura do arquivo mudar.
- A PWA usa o Service Worker do projeto em uma origem temporária. A demonstração comum mantém seu Service Worker local sem cache. O teste offline desliga a rede no navegador, encerra o servidor e comprova que o conteúdo veio do cache. A sessão usada é local. Autenticação real, políticas do Supabase, instalação física e push externo exigem validações próprias.

## Roteiro manual

As caixas abaixo registram verificações manuais. A aprovação da bateria automatizada não marca esses itens. Consulte as [regras de negócio](docs/BUSINESS_RULES.md) em caso de dúvida sobre os valores esperados.

## Finanças e projetos

- [ ] Crie duas contas A e B com saldo zero. Lance uma entrada realizada de R$ 3.000 em A.
- [ ] Reserve R$ 800 em A para Estudos. Confira R$ 3.000 no saldo total, R$ 800 reservados e R$ 2.200 disponíveis.
- [ ] Pague uma despesa de R$ 400 com essa reserva. Confira R$ 2.600 no total, R$ 400 reservados e R$ 2.200 disponíveis.
- [ ] Transfira R$ 500 de A para B. Confira R$ 2.100 em A e R$ 500 em B. As receitas, despesas e o saldo total devem permanecer iguais.
- [ ] Crie uma saída futura e confira que só afeta o saldo ao ser confirmada.
- [ ] Crie uma meta de compra de R$ 2.000 sem valor inicial. Vincule uma reserva de R$ 500 e confira 25% de progresso sem lançamento manual adicional.
- [ ] Crie uma recorrência mensal no dia 31 de janeiro. Confira o último dia de fevereiro e o dia 31 de março.

### Desvincular uma despesa da reserva

- [ ] Em uma conta com entrada de R$ 3.000, reserve R$ 800 e use R$ 400 dessa reserva em uma saída. Em **Editar**, selecione **Não usar reserva** e cancele. A saída deve continuar vinculada.
- [ ] Repita e salve. Recarregue e confira R$ 2.600 no total, R$ 800 reservados, R$ 1.800 disponíveis e uma única despesa de R$ 400. A conta, a data e a descrição devem permanecer iguais.
- [ ] Volte a vincular a despesa. Confira R$ 400 reservados e R$ 2.200 disponíveis. Use os R$ 400 restantes em outra saída. Mesmo com a reserva zerada, edite essa saída e confirme que o vínculo está selecionado. Desvincule apenas a segunda saída e confira que voltaram R$ 400 à reserva.
- [ ] Desvincule uma saída prevista e confirme o pagamento. O saldo da reserva deve permanecer igual.
- [ ] Em uma meta de R$ 2.000 com R$ 500 reservados, pague R$ 200 usando a reserva. Confira 15% de progresso. Desvincule a despesa e confira o retorno a 25%.

### Proteger uma reserva já utilizada

- [ ] Reserve R$ 800 e pague uma despesa de R$ 400 com essa reserva. Tente reduzir o aporte para R$ 399,99 ou excluí-lo. O aviso deve indicar o mínimo de R$ 400. Recarregue e confira que o aporte, a despesa e os R$ 400 restantes continuam iguais.
- [ ] Tente mudar a conta, a finalidade, o projeto vinculado, o tipo, o status para previsto ou a data para o futuro. Se a mudança deixar a despesa sem cobertura, o app deve recusá-la.
- [ ] Reduza o aporte para R$ 400. A reserva deve ficar zerada e o saldo total da conta deve permanecer igual. Tente excluir o aporte e confira a recusa.
- [ ] Acrescente R$ 150 à mesma reserva. O mínimo do primeiro aporte deve cair para R$ 250. Uma reserva com o mesmo nome em outra conta e um aporte previsto não devem reduzir esse mínimo.
- [ ] Acrescente mais R$ 250 à mesma reserva. Agora exclua o primeiro aporte. Os outros dois devem cobrir exatamente os R$ 400 pagos. A despesa deve continuar registrada uma única vez.
- [ ] Na saída, selecione **Não usar reserva** e salve. Verifique se os aportes sem uso podem ser excluídos, com confirmação.

### Despesas recorrentes com reserva

- [ ] Reserve R$ 800. Em **Finanças → + Movimentação**, escolha essa reserva e crie uma saída **Recorrente** mensal de R$ 500 com dois lançamentos, ambos com datas passadas e status **Paga**. O aviso deve mostrar R$ 1.000 em despesas e R$ 800 disponíveis. Recarregue e confira que nenhuma saída foi gravada.
- [ ] Repita com duas ocorrências pagas de R$ 400 e duas futuras. Confira que a série foi salva com quatro lançamentos, o saldo da reserva ficou zerado e só R$ 800 entraram nas despesas realizadas.
- [ ] Tente confirmar a próxima previsão. Ela deve manter o valor, a data e o status. Faça um novo aporte de R$ 400 na mesma reserva e confirme de novo. Confira que o valor saiu uma única vez.
- [ ] Com R$ 799,99 disponíveis, tente registrar duas saídas semanais pagas de R$ 400. A série deve ser recusada. Ajuste para R$ 399,99 por saída e confira que sobrou R$ 0,01.
- [ ] Crie uma série anual com status **Prevista** e confira que o saldo fica igual até a confirmação.

### Reservas esgotadas

- [ ] Crie uma reserva de R$ 800 e vincule uma saída prevista de R$ 0,01. Use os R$ 800 em outra saída paga. Confira que a reserva sumiu das opções para novas despesas. Tente aumentar a saída paga para R$ 800,01 e confirme que o app recusa o aumento. Edite só a descrição e confira que o vínculo permanece.
- [ ] Tente confirmar a previsão de R$ 0,01 do cenário anterior pelo botão **Confirmar** e depois por **Editar**, escolhendo **Paga** com a data de hoje. Recarregue e confira que a previsão manteve o valor, o status e a data. Faça um aporte de R$ 0,01 na mesma reserva e confirme. O valor deve sair uma única vez. Repita com uma previsão antiga sem o campo `reserveKey`, se disponível.
- [ ] Reserve R$ 100 com **Sem conta específica** e faça outra reserva de mesmo nome na conta A. Pague R$ 100 pela conta A usando a reserva sem conta. Só essa reserva deve zerar. Recarregue, confira os dois saldos e verifique se apenas a reserva da conta A continua disponível para novos gastos.
- [ ] Pague R$ 800 com uma nova reserva de R$ 800. Edite a saída e mude a data para amanhã. Confira o status **Prevista** e use os R$ 800 liberados em outra saída. Ao chegar a data, o total gasto deve continuar em R$ 800 e a confirmação da previsão deve ser recusada por falta de saldo.

### Arredondamento de parcelas

- [ ] Em **Finanças → + Movimentação**, crie uma saída de R$ 100,01 em três parcelas. Confira R$ 33,34, R$ 33,34 e R$ 33,33, nessa ordem. Recarregue e confira se o total permanece em R$ 100,01.
- [ ] Repita com R$ 100,00. As parcelas devem ficar em R$ 33,34, R$ 33,33 e R$ 33,33. Com R$ 99,99, as três devem valer R$ 33,33.
- [ ] Tente dividir R$ 0,02 em três parcelas. Confira o aviso e verifique que nenhuma saída foi criada. Reduza para duas parcelas e confira duas saídas de R$ 0,01.
- [ ] Cadastre uma dívida de R$ 100,01 com três parcelas e valor da parcela de R$ 33,34. Em **Finanças**, vincule uma saída de R$ 100,01 em três parcelas a essa dívida, com início hoje. Confira o saldo de R$ 66,67. Confirme as duas previsões em ordem e confira os saldos de R$ 33,33 e R$ 0,00. O histórico deve mostrar 3/3 parcelas e uma dívida quitada.

### Falhas de gravação em Finanças

Use dados fictícios e um Supabase de teste ou simulado. O modo demonstração local funciona sem rede. Desligar a internet nesse modo não simula uma falha no Supabase.

- [ ] Com R$ 800 reservados, simule a recusa de uma saída de R$ 100. Confira o aviso e os valores preenchidos. Cancele e reabra Finanças. Verifique R$ 800 na reserva e nenhuma saída nova, inclusive após recarregar.
- [ ] Simule a recusa de uma edição, da confirmação de uma previsão e de uma exclusão. A data, o status, o vínculo, o valor e os saldos devem permanecer iguais. Restaure a conexão e confirme que é possível concluir cada operação uma vez.
- [ ] Crie três saídas mensais de R$ 100 já pagas. Verifique um único pedido de gravação para as três. Se o banco recusar, nenhuma deve aparecer. Se aceitar, confira R$ 300 em saídas. Repita com R$ 100,01 em três parcelas e confira o total.
- [ ] Simule duas tentativas de salvar enquanto a primeira resposta demora. Confira um único lançamento. Simule também a perda da resposta após a gravação. Se a consulta de conferência falhar, confira o bloqueio do reenvio. Reconecte, recarregue e verifique o histórico.
- [ ] Em uma dívida de R$ 500, aceite o pagamento de R$ 100 e simule uma falha só na atualização da dívida. Confira o aviso de movimentação salva, o fechamento do formulário, uma única saída e R$ 400 em aberto após recarregar. Repita ao excluir pelo histórico e confira o retorno a R$ 500.
- [ ] Em uma meta de R$ 2.000 com R$ 500 reservados, aceite uma saída de R$ 200 e simule falha ao atualizar o projeto. Confira o aviso, R$ 300 na reserva e 15% de progresso após recarregar.
- [ ] Com rede lenta, confirme uma reserva prevista vinculada a um projeto. Enquanto a resposta demora, marque o projeto como concluído. Confira se a reserva foi contabilizada e se a conclusão foi preservada após recarregar.
- [ ] No modo demonstração, simule falta de espaço ao salvar um pagamento. Confira que o navegador preservou os valores anteriores da reserva e da dívida.

## Dívidas

- [ ] Em **Finanças → Dívidas**, abra e cancele o cadastro pelos botões disponíveis, inclusive em uma lista vazia.
- [ ] Cadastre uma dívida de R$ 5.000 com parcela de R$ 600 e confira o registro depois de recarregar a página.
- [ ] Clique em **Registrar pagamento**. Confira se o formulário exibe a dívida correta e sugere a parcela de R$ 600.
- [ ] Registre dois pagamentos de R$ 300. Confira os saldos de R$ 4.700 e R$ 4.400, duas saídas e o equivalente a uma parcela paga.
- [ ] Em **Finanças**, edite uma das duas saídas de R$ 300 e tente salvar R$ 4.700,01. O aviso deve indicar o limite de R$ 4.700,00. Recarregue a página e confira que os pagamentos e o saldo de R$ 4.400 continuam iguais.
- [ ] Edite a mesma saída para R$ 4.699,99. Deve restar R$ 0,01. Pelo **Histórico** da dívida, altere esse pagamento para R$ 4.700,00 e confirme a quitação com apenas duas saídas.
- [ ] Reabra o pagamento de R$ 4.700,00 e confirme que a dívida continua selecionada. Tente aumentar em R$ 0,01 e confira a recusa. Reduza o pagamento para R$ 300 e verifique se o saldo retorna a R$ 4.400.
- [ ] Exclua uma das saídas no Financeiro e verifique se o saldo da dívida e o histórico foram recalculados.

### Exclusão pelo histórico da dívida

- [ ] Cadastre uma dívida de R$ 300 em três parcelas de R$ 100. Pague R$ 100 e depois R$ 200. Abra **Histórico** e clique em **Excluir** na linha de R$ 200. Confira o valor, a data e o aviso sobre Finanças. Cancele e verifique se ambos os pagamentos continuam na lista.
- [ ] Repita e confirme. O histórico deve permanecer aberto com R$ 100 pagos, R$ 200 em aberto e 1/3 parcelas pagas. Confira o próximo vencimento e verifique se só a saída de R$ 200 sumiu de Finanças.
- [ ] Recarregue a página. Confira a persistência dos valores, abra e cancele **Editar** e exclua o último pagamento. A dívida deve continuar cadastrada com saldo de R$ 300 e histórico vazio.
- [ ] Vincule à dívida uma saída prevista de R$ 90 em três parcelas. Pelo histórico, exclua a segunda previsão. Confira se as duas restantes somam R$ 60 e se o saldo devedor continua em R$ 300.
- [ ] No celular, confira se os botões **Editar** e **Excluir** aparecem junto a cada lançamento sem rolagem lateral.

### Limite ao criar e confirmar pagamentos em Finanças

- [ ] Cadastre uma nova dívida de R$ 1.000. Em **Finanças → + Movimentação**, vincule uma saída de R$ 1.000,01 a essa dívida. Confira o aviso de limite e verifique que nenhuma saída foi criada.
- [ ] Crie uma saída prevista de R$ 900 para essa dívida com data futura. Confira que o saldo continua em R$ 1.000. Registre outro pagamento de R$ 100,01 para que restem R$ 899,99.
- [ ] Clique em **Confirmar** na saída prevista. Confira o limite de R$ 899,99. Recarregue e verifique que a data, o valor de R$ 900 e o status de previsão foram preservados.
- [ ] Edite a previsão para R$ 899,99 e confirme. Confira a quitação e o total de R$ 1.000 nas duas saídas vinculadas.
- [ ] Em outra dívida de R$ 1.000, crie uma recorrência mensal de R$ 501 com dois lançamentos em datas passadas e selecione o status **Paga**. Verifique se o app recusa o total de R$ 1.002 sem salvar nenhuma das saídas.

## Outros módulos

- [ ] Edite um projeto, registre uma sessão de estudo e confira o progresso após recarregar.
- [ ] Crie um compromisso, selecione o dia na agenda, confira a notificação, marque como lida e confira novamente após recarregar.
- [ ] Registre e desmarque um hábito. Confira a Visão Geral e a revisão mensal.
- [ ] Verifique notas, livros, veículos e animais pela pesquisa global. Confirme que os gastos aparecem uma única vez.
- [ ] Verifique os temas no celular e no computador. As abas e o nome Frontier devem permanecer iguais.
