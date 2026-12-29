# Regras de negócio do Frontier

Referência para revisar mudanças e decidir o que testar. Os identificadores continuam estáveis quando uma função ou arquivo muda de nome. A coluna de verificação indica exemplos da [bateria financeira](../tests/preservados/README.md), dos [testes de cálculo](../tests/calculos.test.mjs) ou uma conferência do [roteiro manual](../TESTES.md). Uma referência manual não implica execução automatizada.

## Saldos e lançamentos

| ID | Comportamento esperado | Verificação |
| --- | --- | --- |
| FIN-001 | Entrada realizada aumenta o patrimônio. Saída realizada reduz o patrimônio uma vez, mesmo quando aparece também em outro módulo. | `partial`, `debt`, `linked10` |
| FIN-002 | Transferência entre contas próprias desloca o valor da origem para o destino. Exige contas diferentes e preserva receitas, despesas e patrimônio total. | Cálculo `FIN-002` e conferência manual do formulário |
| FIN-003 | Uma previsão só passa a afetar os saldos quando realizada. Confirmar uma previsão futura antecipa a data para hoje. Uma confirmação recusada preserva data, valor e status. | `planned08`, `confirm10`, `future09` |
| FIN-004 | Saldo total é a soma dos saldos iniciais e das entradas realizadas, menos as saídas realizadas. Disponível é o total menos o saldo ainda reservado. Filtros da lista não mudam o patrimônio. | `full`, `partial` e conferência manual dos filtros |
| PAR-001 | A soma das parcelas deve reproduzir o total em centavos. A sobra vai para as primeiras parcelas. Cada parcela precisa ter pelo menos um centavo. | Cálculo `PAR-001`, `bulk10` e roteiro manual de arredondamento |
| REC-001 | O valor recorrente é por ocorrência. Some todas as saídas pagas da série antes de gravar. Se ultrapassarem o limite da dívida ou da reserva, recuse a série inteira. Reavalie previsões quando forem confirmadas. | `main08`, `debt08`, `planned08`, `cents08` |

**Exemplo de parcelamento.** R$ 100,01 em três parcelas gera R$ 33,34, R$ 33,34 e R$ 33,33. Uma recorrência de R$ 100,01 por três meses gera três saídas de R$ 100,01.

## Reservas e projetos

| ID | Comportamento esperado | Verificação |
| --- | --- | --- |
| RES-001 | Reservar separa dinheiro do saldo disponível. O patrimônio total continua igual. Somente aportes realizados financiam as despesas. | `planned07`, `partial` |
| RES-002 | Conta da reserva, finalidade e vínculo de origem identificam o saldo. Reservas de mesmo nome em contas ou projetos diferentes são independentes. Uma reserva sem conta continua sem conta mesmo quando o pagamento sai de uma conta bancária. | `switch`, `isolated08`, `overlap09`, `noAccount09` |
| RES-003 | Uma despesa paga com reserva reduz o saldo total e o reservado pelo mesmo valor. O disponível permanece igual. Desvincular mantém a despesa e devolve o valor à reserva, sem desfazer o pagamento. | `partial`, `full`, `two`, `legacy` |
| RES-004 | Antes de reduzir, mover ou excluir um aporte, confira se os demais aportes realizados da mesma reserva cobrem o valor já usado. Bloqueie mudanças que deixem despesas sem cobertura. | `main07`, `multi07`, `paths07`, `decimal07` |
| RES-005 | Reserva zerada não aceita gasto adicional. Ao editar, desconte o próprio lançamento do uso anterior. Permita corrigir a descrição, reduzir ou desvincular. Confira também previsões antigas e saídas adiadas. | `blocks09`, `stale09`, `future09`, `orphan` |
| PRO-001 | O saldo de reservas vinculadas alimenta o progresso financeiro do projeto. Evite repetir o aporte como progresso manual. Preserve alterações feitas no projeto durante uma gravação financeira. | `project`, `project07`, `project09`, `parallel10` |

### Exemplo para conferir os três saldos

| Operação | Total | Reservado | Disponível |
| --- | ---: | ---: | ---: |
| Entrada de R$ 3.000 | R$ 3.000 | R$ 0 | R$ 3.000 |
| Reserva de R$ 800 | R$ 3.000 | R$ 800 | R$ 2.200 |
| Despesa de R$ 400 paga com a reserva | R$ 2.600 | R$ 400 | R$ 2.200 |
| Desvinculação dessa despesa | R$ 2.600 | R$ 800 | R$ 1.800 |

## Dívidas e histórico

| ID | Comportamento esperado | Verificação |
| --- | --- | --- |
| DIV-001 | Registrar um pagamento cria uma única saída. A dívida e o histórico usam essa mesma movimentação. Uma previsão ainda não abate o saldo. | `debt`, `payment10` |
| DIV-002 | Criar, editar ou confirmar um pagamento exige conferir o limite. Na edição, o novo valor substitui o antigo. O limite disponível corresponde ao saldo de referência menos os demais pagamentos realizados. | `debt08`, `payment10` e roteiro manual de edição |
| DIV-003 | Alterar ou excluir um pagamento recalcula saldo, parcelas equivalentes, vencimento e situação da dívida. Excluir a saída pelo histórico também a remove de Finanças. A dívida permanece cadastrada. | Cálculo `DIV-003`, `payment10` e roteiro manual do histórico |
| DIV-004 | Excluir o cadastro da dívida preserva os pagamentos já registrados em Finanças. Essa preservação é intencional. | Conferência manual com dívida que já recebeu pagamento |

## Gravação e recuperação

| ID | Comportamento esperado | Verificação |
| --- | --- | --- |
| GRV-001 | Uma recusa mantém os valores anteriores. Uma série é enviada em um pedido. Um segundo clique durante a gravação não pode duplicar o lançamento. | `main10`, `bulk10`, `localFail10`, `unknown10` |
| GRV-002 | Se a resposta se perder, confira os registros pelo identificador. Se o resultado continuar incerto, bloqueie novas gravações financeiras naquela página e oriente a reconexão, recarga e conferência do histórico. | `unknown10`, `deletion10` |
| GRV-003 | Uma falha ao atualizar a dívida ou o projeto após a gravação da movimentação exige aviso específico. Preserve a movimentação confirmada e evite lançá-la de novo. | `payment10`, `project10` |

O Supabase recebe a movimentação e as atualizações das tabelas vinculadas em pedidos separados. A conferência em tela ao recarregar não garante que um registro remoto desatualizado já tenha sido corrigido. Consulte [a orientação de recuperação](../README.md#se-a-conexão-cair-em-finanças).
