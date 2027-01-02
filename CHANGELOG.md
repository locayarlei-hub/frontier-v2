# Frontier 1.5.4 — Em desenvolvimento

## Etapa 6.7 — Dívidas

- Ao abrir Dívidas em Finanças, o cabeçalho oferece **+ Nova dívida**. O saldo devedor, a quantidade de dívidas ativas e a soma das parcelas mensais usam o mesmo cartão de saldo da Visão Geral.
- A lista mostra as dívidas em aberto por vencimento, seguidas das que não têm data e das quitadas. O cartão reúne as parcelas pagas, o progresso em valor, o vencimento e os atalhos de pagamento e histórico. O botão de três pontos revela os detalhes, a edição e a exclusão.
- Os filtros de busca, status e prioridade afetam apenas a lista. No computador, o próximo vencimento leva ao cartão correspondente mesmo com um filtro incompatível. No celular, o primeiro cartão já informa o vencimento.
- O histórico distingue pagamentos registrados de previsões. A edição continua passando por Finanças. O cadastro, o pagamento e o histórico compartilham as cores e fontes dos demais formulários financeiros.
- Sete [testes do painel de Dívidas](TESTES.md#painel-de-dívidas) complementam os cenários financeiros já existentes.

## Etapa 6.6 — Finanças

- Finanças passa a usar a navegação, a tipografia e o cartão de saldo da Visão Geral. O disponível aparece primeiro. O botão de visibilidade oculta os saldos do cartão e das contas nesta tela. O extrato e os totais do período continuam visíveis.
- A tabela dá lugar a uma lista por data, com os lançamentos mais recentes no início. Abra uma movimentação para conferir origem, conta e categoria, editar, excluir ou confirmar uma previsão. No computador, o extrato aparece ao lado dos saldos.
- Os sete filtros ficam em Filtros. A seleção de conta permanece após editar uma movimentação. As entradas e saídas realizadas, os últimos seis meses com registros e as despesas por categoria seguem o filtro. O saldo geral independe dele.
- A aba Reservas mostra o saldo por objetivo, a conta, os aportes, o uso e o progresso quando há uma meta. O atalho Contas leva ao cadastro de conta. A criação de dívida continua em Dívidas.
- A folha de estilos de Finanças entra no cache da PWA. Seis [testes do painel](TESTES.md#painel-de-finanças) complementam as 60 execuções da bateria financeira.

## Etapa 6.5 — Visão Geral

- No celular, o saldo disponível e os itens de Hoje aparecem primeiro. No computador, o painel coloca Hoje e Projetos ao lado do saldo, dos compromissos futuros e da revisão mensal. A nova aparência da navegação só vale enquanto a Visão Geral está ativa.
- O cartão separa total, saldo em reservas e disponível. Seu botão de visibilidade oculta os valores desse cartão até a próxima recarga ou até a pessoa decidir mostrá-los. Outros valores na página continuam visíveis. O cartão mantém a altura e o indicador de foco fica dentro do botão.
- Os itens levam ao detalhe do projeto, à parcela em Finanças ou à data na Agenda. Hoje exibe a lista completa, com a contagem no singular ou plural. Em breve mostra até cinco ocorrências futuras dos próximos 30 dias. A lista de próximos passos conserva tarefas, atrasos e revisões.
- Barras acompanhadas de valores em texto mostram projetos, gastos e fluxo. A média inclui todos os projetos. O total por categoria inclui todas as despesas realizadas do mês, mesmo com mais de sete categorias.
- As fontes Lora e Work Sans são locais e entram no cache da PWA. Foram acrescentados [cinco testes da Visão Geral](TESTES.md#visão-geral), além da verificação das fontes offline e da passagem de Em breve para Hoje. Uma variável sem uso saiu do registro do ESLint.

## Etapa 6.4 — Acessibilidade e navegação

- As 19 janelas usam diálogos nativos com título acessível, foco inicial, navegação por Tab e Shift+Tab, fechamento por Esc e retorno ao controle de origem. O descarte de edições de formulário pede confirmação.
- A busca, os filtros e o editor de notas receberam rótulos. Os cartões podem ser abertos pelo teclado. A página atual e a seção de Finanças selecionada são informadas às tecnologias assistivas.
- A barra do celular ganhou texto maior e acesso a Notificações e Hábitos. Há atalhos para o conteúdo e para a navegação móvel. A busca e o menu Adicionar aceitam as setas e Esc.
- As quatro aparências usam cores sólidas para as ações principais e abas ativas. O foco tem contorno visível e a interface respeita a preferência de redução de movimento.
- O campo de data respeita a largura do formulário mesmo com fontes largas e texto ampliado.
- Adicionados [sete testes de acessibilidade](TESTES.md#acessibilidade-e-navegação). Dois roteiros de reservas agora conferem cada confirmação de descarte e de exclusão.

## Etapa 6.3 — Agenda no celular

- A semana mostra as sete colunas e as duas setas para mudar de mês sem rolagem horizontal. As setas têm área de toque de pelo menos 44 × 44 px.
- Em telas de até 760 px, pontos indicam até três eventos por dia e um sinal de mais indica eventos adicionais. Ao tocar na data, a lista mostra todos os títulos. Títulos longos também podem quebrar linha nos resumos da Visão Geral.
- Adicionados [dois testes de regressão](TESTES.md#agenda-no-celular) com navegação por toque em 320 e 390 px.

## Etapa 6.2 — Projetos ativos na Visão Geral

- O número de projetos ativos e o subtítulo agora usam a mesma contagem. Projetos concluídos saem do total de ativos e continuam no cálculo do progresso médio.
- Adicionados [dois testes de regressão](TESTES.md#projetos-ativos) para conferir os quatro status, a conclusão do último projeto em aberto, a recarga e a lista vazia.

## Etapa 6.1 — Itens de Hoje

- Corrigida a repetição de prazos de projetos e parcelas de dívidas em **Visão Geral → Hoje**. Cada ocorrência da Agenda aparece uma vez, com a categoria do projeto ou o credor e o valor da parcela.
- O prazo de um projeto concluído continua na Agenda e sai da lista de pendências. Compromissos diferentes com o mesmo título permanecem separados.
- Adicionados [dois testes de regressão](TESTES.md#itens-de-hoje) em computador e celular simulado.

## Desenvolvimento — Skills do Codex

- Integradas [13 Skills](AGENTS.md#skills-do-projeto) com ativação implícita, escopo do repositório e instruções em português. As origens, adaptações e licenças acompanham os pacotes.
- Incluídas verificações dos metadados, da integridade dos arquivos e do isolamento no servidor de demonstração. A aplicação, o cache, a versão e as dependências de execução permanecem iguais.

## Banco — Ensaio de separação do Frontier

- Adicionados oito testes de transferência entre servidores PostgreSQL descartáveis, com dados fictícios e restauração de backups dos dois lados.
- A verificação inclui isolamento por titular, preservação de preferências, vínculos e saldos, repetição sem duplicação e reversão em caso de conflito.
- O [ensaio](docs/BANCO_E_SEGURANCA.md#ensaio-de-separação) integra `npm run test:banco` e também pode ser executado por `npm run test:separacao`. O aplicativo e os scripts de instalação permanecem inalterados.

## Segurança — Privacidade dos perfis

- Incluídas [políticas restritivas](supabase/migration_1_5_profiles.sql) para que visitantes não acessem perfis e cada conta opere somente no próprio registro. A migração preserva registros e políticas dos demais clientes.
- Adicionados três testes de banco e verificações de leitura pelo PostgREST. A instalação nova e a migração usam as mesmas regras.
- A implantação em bases compartilhadas depende da [revisão dos outros clientes](docs/BANCO_E_SEGURANCA.md#privacidade-dos-perfis). Nenhuma alteração hospedada acompanha esta entrega.

## Segurança — Senhas da demonstração local

- Substituído o campo de senha em texto simples por um verificador PBKDF2-HMAC-SHA-256 com salt aleatório por conta. Os campos de senha são limpos ao entrar na demonstração.
- Adicionada a [migração automática das contas antigas](docs/BANCO_E_SEGURANCA.md#senhas-da-demonstração-local), inclusive fora de uma sessão ativa. Falhas na migração preservam o registro anterior para nova tentativa.
- Adicionados oito testes de senhas locais. A autenticação do Supabase continua independente.

## Segurança — Autorização do agendador de notificações

- A função `frontier-push` exige POST com assinatura HMAC-SHA-256 e horário válido antes de acessar o banco ou enviar notificações. Sem a chave exclusiva configurada, o envio fica bloqueado.
- Adicionados nove testes da função e um teste em PostgreSQL do comando do Cron. Os serviços externos de entrega são simulados.
- O [guia de ativação](GUIA_NOTIFICACOES.md) explica como atualizar o Cron e os segredos. Chamadas antigas sem assinatura serão recusadas após a implantação.

## Etapa 5 — Banco de dados e segurança

- Adicionados sete testes em PostgreSQL descartável. Eles cobrem a instalação, as migrações 1.3 e 1.4, a restauração em outro banco, as permissões e a comunicação do backend com o PostgREST.
- Incluído `npm run test:banco` no GitHub Actions, com o cliente Supabase JS como dependência de desenvolvimento. Os 94 testes anteriores continuam disponíveis sem Docker.
- Registrados os [limites da verificação e os cuidados de recuperação](docs/BANCO_E_SEGURANCA.md). A validação usou dados fictícios. Os scripts de produção permaneceram intactos.

## Etapa 4 — Automação e publicação segura

- Preparado o fluxo de validação de envios à branch de desenvolvimento e pull requests para ela ou para a `main`. A automação usa permissões de leitura e inclui auditoria das dependências.
- Adicionadas verificações de versão, cache e configuração pública. Cinco testes cobrem essas regras e a configuração do GitHub. A suíte completa passa a recusar testes pendentes, ignorados e grupos incompletos.
- O teste de edição de dívida passa a conferir o saldo durante e depois de uma gravação com resposta atrasada. Os testes de cadastro e quitação aguardam o fechamento do formulário após o sucesso.
- Documentados o [procedimento de publicação e recuperação](docs/PUBLICACAO.md) e o roteiro de revisão. A regra para proteger a `main` exige ativação por um administrador.

## Agenda — Contagem de dias nos avisos

- Corrigido o cálculo compartilhado de prazos. Um compromisso do dia seguinte aparece como **Amanhã** e um compromisso de hoje aparece como **Hoje**. A lista de próximos compromissos deixa de incluir o dia anterior.
- Removida a marcação de pendência do teste da Etapa 3. Os [testes de prazos](TESTES.md#prazos-da-agenda) cobrem a virada do dia, a janela de dois dias da Agenda e o uso do mesmo cálculo em Animais.

## Etapa 3 — Testes automatizados permanentes

- Migrados os 41 roteiros financeiros para o testador do Node.js. As 60 execuções de referência passaram. Funções compartilhadas substituíram repetições e o simulador permite controlar quando uma gravação termina.
- Adicionados testes de cálculos, autenticação local, módulos, temas, uso offline e atualização da PWA. Os [comandos por grupo](TESTES.md#testes-automatizados) permitem repetir as verificações.
- Na entrega da Etapa 3, 86 das 87 verificações passaram. A divergência de prazo da Agenda identificada nessa etapa foi corrigida na entrega seguinte.
- Eliminadas as 333 ocorrências do ESLint nos roteiros. Preservados o aplicativo, os arquivos de banco e as versões das dependências.

## Etapa 2 — Ambiente de desenvolvimento reproduzível

- Registradas as versões de referência do Node.js e npm e fixadas as dependências em `package-lock.json`. O Playwright instala e usa o Chromium do projeto.
- Adicionado `npm run dev` para abrir a demonstração local com configuração isolada. O [guia de instalação](README.md#teste-local-pelo-vs-code) explica como preparar uma cópia nova.
- Adicionado `npm run check` para conferir ESLint, Prettier, duas verificações de isolamento e 60 execuções financeiras. Registradas as ocorrências preexistentes do ESLint para acompanhar sua redução.
- Preservados os 41 roteiros, o aplicativo, a versão e os arquivos de banco da [Etapa 1](https://github.com/locayarlei-hub/frontier-v2/commit/e8c415b7d5f313c180b197418468836748d0c5f8).

## Etapa 1 — Continuidade do projeto

- Registradas as [instruções para o Codex](AGENTS.md), o [estado do projeto](docs/PROJECT_STATUS.md) e as [regras de negócio](docs/BUSINESS_RULES.md).
- Preservados 41 roteiros da bateria financeira, com 19 repetições em tela móvel simulada. A [execução isolada](tests/preservados/README.md) usa dados fictícios.
- Mantidos os arquivos do aplicativo, a versão e os scripts de banco do commit `804c6be`.

## Correções 01 a 10

| Nº | Commit | Resultado |
| --- | --- | --- |
| 01 | [8450b64](https://github.com/locayarlei-hub/frontier-v2/commit/8450b6417d27f625f330c0f8556dae04fe6f9066) | O formulário de pagamento de dívida abre com o vínculo correto. |
| 02 | [1394527](https://github.com/locayarlei-hub/frontier-v2/commit/1394527cd5421b87f4e922b0d3dcf2b54032f318) | Editar um pagamento respeita o limite da dívida e substitui o valor anterior. |
| 03 | [39e1853](https://github.com/locayarlei-hub/frontier-v2/commit/39e18535ce389a738263199a8abc1d484a19626c) | Criação e confirmação de saídas vinculadas conferem o saldo devedor, incluindo séries. |
| 04 | [fecbf74](https://github.com/locayarlei-hub/frontier-v2/commit/fecbf74fa6dde9f5af4f9705f5444f3244560e05) | O parcelamento distribui centavos sem alterar o total e a dívida conta as parcelas equivalentes. |
| 05 | [7eee388](https://github.com/locayarlei-hub/frontier-v2/commit/7eee388e3a1a4ada32c1d3efa3a7088fa109b6eb) | O histórico permite excluir um pagamento e recalcula a dívida. |
| 06 | [c056d7d](https://github.com/locayarlei-hub/frontier-v2/commit/c056d7da1cc57b37e96963a5ef4dfdee0ab47674) | Desvincular uma despesa remove os dados antigos da reserva e preserva a saída. |
| 07 | [884fbc8](https://github.com/locayarlei-hub/frontier-v2/commit/884fbc8767221802bdeb7f62b73c4b30390533fe) | Reduzir ou excluir aportes exige cobertura para as despesas realizadas. |
| 08 | [d8530c2](https://github.com/locayarlei-hub/frontier-v2/commit/d8530c237084d8beafb2b81ca5e4fa354f0eb227) | O total das saídas pagas da série precisa caber na reserva. |
| 09 | [0b6f4b8](https://github.com/locayarlei-hub/frontier-v2/commit/0b6f4b8cf01c11dcdc3d6718a05a1e214740faf5) | O app bloqueia gastos adicionais em reservas esgotadas, inclusive em previsões antigas. |
| 10 | [804c6be](https://github.com/locayarlei-hub/frontier-v2/commit/804c6be8c4f4774ec25bf89ab40b1f3af798fd35) | O app envia séries em lote, verifica respostas perdidas e distingue falhas ao atualizar vínculos. |

## Cadastro de dívidas
- Corrigida a variável `editingDebtId`, que era usada sem declaração e impedia o modal de abrir em modo estrito.
- Padronizado o acionamento dos botões `+ Dívida`, `+ Nova dívida` e `Cadastrar dívida` por um único listener delegado.
- Removidos acionamentos inline duplicados dos botões de cadastro.
- Atualizado o cache PWA para `frontier-v1.5.4`.

# Frontier 1.5.2

- Reserva simplificada para Finalidade + vínculo contextual.
- Reservas vinculadas alimentam automaticamente metas financeiras de projetos.
- Botão de nova dívida preserva a correção da 1.5.1.
- Cache PWA atualizado para `frontier-v1.5.2`.

# Frontier 1.5 — Financeiro Inteligente

- Formulário financeiro dinâmico por tipo de movimentação.
- Entrada, Saída, Reserva e Transferência com regras próprias.
- Categorias específicas para receitas e despesas.
- Destinação opcional de entradas para Projeto, Estudos ou Viagem.
- Vínculo inteligente de saídas com Animal, Veículo, Dívida, Estudos, Viagem, Projeto e Livro.
- Reservas deixam de ser tratadas como gasto e passam a reduzir somente o saldo disponível.
- Reservas por objetivo, meta e conta.
- Despesas podem consumir uma reserva existente.
- Transferências entre contas não alteram renda, despesa nem saldo total.
- Movimentações previstas não alteram o saldo até serem confirmadas.
- Pagamentos parciais de dívidas.
- Histórico de pagamentos dentro da dívida.
- Saída vinculada a uma dívida reduz o saldo devedor sem criar lançamento duplicado.
- Edição/exclusão de pagamentos recalcula a dívida.
- Saldo por conta, saldo total, reservado e disponível.
- Agenda e alertas incluem movimentações financeiras previstas.
- Revisão mensal ignora movimentações ainda não realizadas.
- Cache PWA atualizado para 1.5.

---

# Frontier 1.4 — Dívidas

- Nova seção **Finanças → Dívidas**.
- Cadastro de credor, valor original, saldo devedor, parcelas, juros, vencimento, prioridade e status.
- Botão **Pagar parcela** reduz o saldo e cria automaticamente a saída correspondente no Financeiro.
- Dívidas com vencimento aparecem em Hoje, Agenda e Central de Notificações.
- Pesquisa Global encontra dívidas.
- Revisão Mensal mostra quanto foi pago em dívidas e o saldo devedor atual.
- Mantidos os temas Texas, Deserto, Barbie e Kuromi.

---

# Frontier 1.3.4 — Theme Worlds

- Tema Barbie completo preservado.
- Tema Kuromi agora muda ambientação, subtítulos, modais, cards, notificações, hábitos, agenda, notas, livros, veículos, animais e gráficos.
- Nome Frontier e nomes das abas permanecem iguais.
- Correção de sidebar para notebooks preservada.
- Cache PWA atualizado para 1.3.4.

# Frontier 1.3.3 — Theme Worlds

- Tema Barbie agora altera toda a ambientação visual, cards, notificações, projetos, modais, calendário, notas e componentes internos.
- Microtextos temáticos mudam conforme o tema sem alterar o nome Frontier nem os nomes das abas.
- Gráficos passam a respeitar as cores do tema ativo.
- Mantida a correção definitiva da sidebar para notebooks.
- Cache PWA atualizado para 1.3.3.

# Frontier 1.2

- Adicionado tema Barbie como opção em Configurações.
- Mantidos temas Noite do Texas, Deserto claro e Kuromi.
- Tema Barbie usa identidade rosa/glam sem imagens ou logos oficiais.
- Mantida correção de cache do PWA para facilitar futuras atualizações.

# Changelog — Frontier 1.0 Final

- Frontier AI removida.
- Projetos com moeda BRL formatada.
- Agenda clicável e corrigida para datas locais.
- Edição de Projetos, Finanças, Agenda, Veículos e Livros.
- Configurações de nome, semana, tema e página inicial.
- Tema claro opcional mantendo identidade western.
- Navegação mobile inferior.
- PWA com manifest e service worker.
- Feedback por notificações (toasts).
- Correção de CSS incompleto da versão pré-final.

## Frontier 1.3 — Season Finale

- Nova área **Hoje** na Visão Geral para concentrar compromissos, vencimentos, prazos, hábitos e leitura atual.
- **Hábitos** integrados à Visão Geral, com dias da semana, marcação diária, sequência e taxa mensal. A gestão completa abre a partir do card, sem poluir o menu principal.
- **Central de Notificações** substitui a antiga tela de Alertas, com lidas/não lidas e histórico.
- Estrutura opcional de **Web Push** para notificações importantes no PWA mesmo com o app fechado.
- **Finanças** agora deixam explícito se uma movimentação é Avulsa ou Recorrente; recorrências podem ser semanais, mensais ou anuais.
- **Revisão Mensal** automática na Visão Geral, com finanças, estudos, leitura, hábitos e evolução dos projetos.
- Mantidos os quatro temas: Noite do Texas, Deserto claro, Kuromi e Barbie.
- Cache PWA atualizado para a versão 1.3.

## 1.3.1 — Laptop sidebar fix
- Corrige sobreposição do perfil/botão Sair sobre os últimos itens do menu em telas com pouca altura.
- Menu lateral passa a ter rolagem interna quando necessário.
- Ajusta espaçamento do menu em notebooks com altura reduzida.
- Atualiza cache do PWA para carregar o CSS corrigido.
