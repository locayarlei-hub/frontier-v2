# Como trabalhar no Frontier

Estas instruções valem para este repositório. O responsável pelo produto decide prioridades, mudanças nas regras de negócio e publicações. Comunique-se em português brasileiro, explique o impacto para quem está começando e use exemplos com dados fictícios.

## Ao retomar

1. Leia [o estado do projeto](docs/PROJECT_STATUS.md) e confira a solicitação atual. O planejamento da [Issue #1](https://github.com/locayarlei-hub/frontier-v2/issues/1) serve de referência. Uma tarefa pendente não autoriza sua execução.
2. Confirme o repositório `locayarlei-hub/frontier-v2`, a branch solicitada, o último commit remoto e as alterações locais. Use `git status -sb` e `git log -1 --oneline` ou consulte as referências pelo conector GitHub. Preserve o trabalho existente.
3. Consulte [as regras de negócio](docs/BUSINESS_RULES.md), [os testes](TESTES.md) e [o histórico](CHANGELOG.md) relacionados à tarefa. Se código e documentação divergirem, registre a diferença e confira a decisão do produto antes de mudar o comportamento.

## Durante a tarefa

- Siga o escopo autorizado. Ao trabalhar por etapas, conclua a etapa pedida, teste e informe o resultado antes de avançar. Se o pedido for apenas de análise, mantenha o projeto intacto.
- Faça mudanças pequenas e revisáveis. Preserve HTML, CSS e JavaScript puro, a compatibilidade com dados anteriores e o uso gratuito, salvo decisão posterior do responsável.
- Preserve os temas Texas, Barbie e Kuromi, o nome Frontier e os nomes funcionais das abas. Confira celular e computador quando mexer na interface.
- Para alterações financeiras, reproduza a situação antes da correção e confira os efeitos em contas, reservas, dívidas e projetos, inclusive após recarregar a página. Diferencie lançamento previsto, realizado e gravação pendente.
- Use demonstração local ou simulação com dados fictícios. Uma branch de código não isola o banco. Não publique credenciais privadas, dados pessoais, relatórios com dados reais nem a configuração de demonstração.
- Para publicar o site, alterar a `main`, executar operações em produção, excluir dados ou contratar serviços, siga a autorização específica do responsável. Para mudanças de banco, explique o impacto e a recuperação antes de aplicar.

## Skills do projeto

Abra o Codex na raiz desta branch. As 13 [Skills](.agents/skills/) têm descrição em português e inglês e permitem seleção automática pela tarefa. Consulte só as que correspondem ao pedido. Para combinar duas explicitamente, use por exemplo `$anti-ui-slop` e `$web-design-guidelines`. O comando `/skills` mostra as opções em clientes compatíveis.

| Pedido | Skills |
| --- | --- |
| Questionar premissas antes de uma decisão | `grill-me` |
| Resumir com concisão quando solicitado, preservando riscos e resultados | `caveman` |
| Pesquisar novas Skills, sem instalar ou atualizar por conta própria | `find-skills` |
| Avaliar a identidade de uma interface e revisar acessibilidade no código | `anti-ui-slop`, `web-design-guidelines` |
| Produzir peças gráficas em PDF ou PNG | `canvas-design` |
| Navegar ou testar uma página autorizada com a CLI externa | `agent-browser` |
| Avaliar indexação, visibilidade em IA e planejamento editorial | `seo-audit`, `ai-seo`, `content-strategy` |
| Analisar uma transcrição ou editar mídia autorizada | `video-lens`, `video-use` |
| Comparar preços e planos | `pricing` |

A seleção não autoriza iniciar outra etapa, enviar arquivos ou dados do Frontier a terceiros, usar perfis pessoais, instalar ferramentas ou assumir custos. Use dados fictícios e respeite as decisões do produto. Não peça credenciais na conversa. Mantenha as proteções de envio, transcrição e servidor dos pacotes de vídeo. Se faltar uma ferramenta, explique o limite. A CLI do Agent Browser é opcional e a suíte do projeto continua usando Playwright.

Cada pacote inclui `ORIGEM.md` com a revisão e as adaptações. Antes de atualizar, revise arquivos, permissões e licenças e confira as [verificações de integridade](TESTES.md#skills-do-codex).

## Antes de concluir

- Releia o diff. Siga o [guia do ambiente](README.md#teste-local-pelo-vs-code) e execute `npm run check` na raiz. Confira os totais de aprovados, falhas, cancelamentos, testes ignorados e pendências (`todo`). Informe divergências mesmo quando o comando terminar com sucesso. Para repetir apenas a [bateria financeira](tests/preservados/README.md), use `npm run test:financas`. Se algum teste falhar, investigue a causa e preserve as verificações aprovadas.
- Atualize os documentos afetados. Registre a decisão e o próximo passo em `docs/PROJECT_STATUS.md` quando houver mudança de etapa. Mantenha o histórico de entregas no `CHANGELOG.md` e as tarefas na Issue.
- Se houver commit, inclua somente os arquivos da tarefa e confira a branch de destino. Evite sobrescrever alterações remotas.
- Informe o resultado, o que foi testado, as limitações e, se aplicável, o link do commit. Diferencie testes locais, Supabase simulado, banco real e dispositivo físico.
