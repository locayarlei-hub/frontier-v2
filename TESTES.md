# Roteiro de testes do Frontier 1.5.4

Use o [modo demonstração local](README.md#teste-local-pelo-vs-code) com dados fictícios. Os itens abaixo descrevem os resultados esperados. Registre separadamente o que passou e o que falhou.

## Finanças e projetos

- [ ] Crie duas contas A e B com saldo zero. Lance uma entrada realizada de R$ 3.000 em A.
- [ ] Reserve R$ 800 em A para Estudos. Confira R$ 3.000 no saldo total, R$ 800 reservados e R$ 2.200 disponíveis.
- [ ] Pague uma despesa de R$ 400 com essa reserva. Confira R$ 2.600 no total, R$ 400 reservados e R$ 2.200 disponíveis.
- [ ] Transfira R$ 500 de A para B. Confira R$ 2.100 em A e R$ 500 em B. As receitas, despesas e o saldo total devem permanecer iguais.
- [ ] Crie uma saída futura e confira que só afeta o saldo ao ser confirmada.
- [ ] Crie uma meta de compra de R$ 2.000 sem valor inicial. Vincule uma reserva de R$ 500 e confira 25% de progresso sem lançamento manual adicional.
- [ ] Crie uma recorrência mensal no dia 31 de janeiro. Confira o último dia de fevereiro e o dia 31 de março.

## Dívidas

- [ ] Em **Finanças → Dívidas**, abra e cancele o cadastro pelos botões disponíveis, inclusive em uma lista vazia.
- [ ] Cadastre uma dívida de R$ 5.000 com parcela de R$ 600 e confira o registro depois de recarregar a página.
- [ ] Abra **Pagar**. Há uma falha conhecida nesta versão com a variável `payingDebtId`. Se o formulário não abrir, registre a falha e interrompa o teste desse botão.
- [ ] Registre dois pagamentos de R$ 300. Confira os saldos de R$ 4.700 e R$ 4.400, duas saídas e o equivalente a uma parcela paga.
- [ ] Edite um pagamento, confira o novo saldo e teste a rejeição de um valor superior ao limite, descontando o efeito do pagamento anterior. Essa validação está pendente na edição geral.
- [ ] Exclua uma das saídas no Financeiro e verifique se o saldo da dívida e o histórico foram recalculados.

## Outros módulos

- [ ] Edite um projeto, registre uma sessão de estudo e confira o progresso após recarregar.
- [ ] Crie um compromisso, selecione o dia na agenda, confira a notificação, marque como lida e confira novamente após recarregar.
- [ ] Registre e desmarque um hábito. Confira a Visão Geral e a revisão mensal.
- [ ] Verifique notas, livros, veículos e animais pela pesquisa global. Confirme que os gastos aparecem uma única vez.
- [ ] Verifique os temas no celular e no computador. As abas e o nome Frontier devem permanecer iguais.
