# Frontier 1.5.4 — Cadastro de dívidas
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
