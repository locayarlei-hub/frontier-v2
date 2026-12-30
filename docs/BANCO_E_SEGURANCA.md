# Banco de dados e segurança do Frontier

**A suíte valida os scripts do repositório em um banco descartável.** A revisão do ambiente hospedado foi limitada a metadados e permissões. A versão exibida pelo site não informa quais migrações o banco recebeu.

## Repetir os testes

Use Node.js 24, npm 11 e Docker com contêineres Linux. Execute na raiz do projeto.

```sh
npm ci --ignore-scripts
npm run test:banco
```

O comando exige 19 aprovações. O [GitHub Actions](../.github/workflows/verificar.yml) executa esse grupo separadamente da [suíte principal](../TESTES.md#testes-automatizados). Para repetir o restante, siga a [preparação do navegador](../README.md#teste-local-pelo-vs-code).

Na primeira execução, o Docker baixa imagens oficiais de PostgreSQL 17.12, PostgREST 14.3 e Node.js 24.22.3. As referências estão fixadas no [executor](../tests/banco/docker.mjs). O PostgreSQL inicia com rede desativada. A API e o cliente usam apenas a interface interna desse mesmo ambiente. O teste não publica portas, não monta diretórios do computador e não lê `js/config.js`, arquivos de ambiente ou credenciais do projeto. As chaves de teste são aleatórias e temporárias.

A execução encerra os contêineres e descarta os dados. Se o processo for interrompido à força, confira `docker ps --filter label=frontier.teste=banco`. Encerre apenas os contêineres da execução interrompida com `docker stop <id>`.

## O que foi conferido

| Verificação | Evidência esperada |
| --- | --- |
| Instalação nova | O [esquema](../supabase/schema.sql) cria os perfis, mantém o bucket de anexos privado e ativa a segurança por linha (RLS) nas 17 tabelas públicas do Frontier. Reaplicar o esquema preserva os registros. |
| Atualização | Duas pessoas fictícias já têm dados antes das migrações. A base inicial mais a [migração 1.3](../supabase/migration_1_3.sql) reproduzem o SQL do [commit 9301c55](https://github.com/locayarlei-hub/frontier-v2/blob/9301c55ffc622871c0d39acaab5deeb48aa7713a/supabase/schema.sql). A [migração 1.4](../supabase/migration_1_4_debts.sql) cria Dívidas. A repetição das migrações preserva os dados e a estrutura final coincide com a instalação nova. |
| Restauração | O teste gera um arquivo com `pg_dump -Fc`, restaura com `pg_restore` em um terceiro banco vazio no mesmo servidor temporário e compara a estrutura e todos os registros fictícios. Os papéis de conexão já existem nesse servidor. |
| Isolamento em três bancos | As [verificações SQL](../tests/banco/isolamento.sql) rodam na instalação nova, na migrada e na restaurada. O papel autenticado opera nos próprios registros. O teste recusa acesso cruzado, troca de titular e gravação em pasta alheia. O visitante fica sem acesso aos registros. O histórico de entrega de notificações é reservado ao serviço. |
| Integração | O [backend do Frontier](../js/backend.js) usa o cliente Supabase JS e o PostgREST locais contra a base restaurada. As duas sessões leem seus 14 grupos de dados. O teste confere edição de dívida, parcelas, exclusão, recusa integral de lote com registro de outro titular e cadastro e remoção de assinatura push fictícia. |
| Agendador | O [comando do Cron](../supabase/cron/frontier-push.sql) gera no PostgreSQL a assinatura esperada para o envio. A simulação substitui o Vault e o envio HTTP. Uma chave ausente ou inválida impede o pedido. |
| Perfis | Com permissões adicionais, duas contas fictícias passam a ver apenas seus próprios registros e visitantes ficam sem acesso. A migração pode ser repetida sem modificar os dados. A suíte também testa gravações, pré-condições e leituras após restauração. |

Os [substitutos de Auth e Storage](../tests/banco/base.sql) reproduzem as identidades e os metadados de anexos necessários às políticas. O teste usa tokens temporários de duas identidades. Cadastro por e-mail, recuperação de senha, sessão em aparelho físico, arquivos binários, entrega de push e configurações hospedadas dependem de verificações próprias.

## Ensaio de separação

Execute `npm run test:separacao` na raiz com as dependências e o Docker disponíveis. O [teste](../tests/banco/separacao.test.mjs) cria dois servidores sem portas externas. Não recebe endereços, credenciais ou dados de entrada. Cada servidor restaura o próprio backup em uma base vazia. O backup integral da origem fica no primeiro contêiner.

1. **Origem compartilhada.** O [cenário fictício](../tests/banco/cenario-separacao.mjs) coloca um registro de outra conta em cada uma das 13 tabelas pessoais, além de registros sociais e metadados de mídia. A seleção lê a cópia restaurada em uma transação somente de leitura e confere as diferenças com a origem antes da transferência.
2. **Destino exclusivo.** O teste instala o esquema completo, simula outra identidade e transfere apenas os itens do titular e quatro preferências. Preserva identificadores dos itens, conteúdo JSON e horários. O gatilho do destino cria o perfil privado. As tabelas de dívidas e push começam vazias.
3. **Falhas e repetição.** Uma colisão na última tabela desfaz a transação. Uma identidade incompatível, uma alteração do conteúdo selecionado ou um anexo inesperado interrompem o ensaio. Repetir a cópia não duplica itens, não desfaz edições e não recria uma nota apagada depois da transferência.
4. **Recuperação e uso.** A [integração](../tests/banco/separacao-api.cjs) carrega os dados restaurados no PostgREST com o cliente Supabase e o backend do Frontier. Testa visitante, outra conta e identificador antigo, além de gravar e reler uma dívida de teste na cópia. O aplicativo calcula os saldos antes e depois. Os registros originais são comparados novamente ao encerrar.

| Conferência no cenário fictício | Valor esperado antes e depois |
| --- | ---: |
| Registros do titular | 39 |
| Total após entrada, despesa e três parcelas | R$ 2.499,99 |
| Saldo da reserva do projeto | R$ 400,00 |
| Disponível | R$ 2.099,99 |
| Progresso do projeto | 40% |

**Limites.** A contagem é um exemplo fixo. A origem simplifica o outro aplicativo e não possui anexos do Frontier. O ensaio usa os substitutos locais de Auth e Storage, sem senhas, envio de e-mail ou arquivos binários. A criação da identidade faz parte da transação simulada. Em um serviço hospedado o cadastro no Auth exige um procedimento próprio de confirmação e recuperação. A comparação das bases não bloqueia gravações concorrentes entre servidores.

Antes de qualquer transferência real, planejar a pausa das gravações nos clientes antigos, confirmar o vínculo das contas e validar uma cópia de segurança independente. Se a origem mudar, refazer a conferência. Se o destino tiver recebido gravações, reconciliá-las antes de voltar. A troca de endereços, as sessões em aparelhos e a entrega de notificações precisam de validação separada.

## Privacidade dos perfis

**Não aplicar em uma base compartilhada até validar todos os clientes.** O Frontier usa o Auth para ler o nome e as preferências da sessão. Outros aplicativos podem consultar a tabela diretamente para localizar pessoas, identificar autores ou verificar a disponibilidade de um nome de usuário.

A [migração de perfis](../supabase/migration_1_5_profiles.sql) já integra o fim do esquema de instalação nova. Em uma instalação existente, avalie apenas a migração. O esquema completo também instala um gatilho de cadastro que espera a coluna `display_name` e pode ser incompatível com outras estruturas.

- **Efeito.** Duas políticas restritivas se somam às políticas existentes. O papel `anon` não acessa linhas. Para `authenticated`, o identificador da sessão deve coincidir com o perfil atual e com o destino da gravação. Isso continua valendo se houver outras políticas permissivas. As novas regras não concedem acesso, não alteram registros e não removem políticas de outros aplicativos.
- **Limites.** A restrição protege linhas em operações comuns de leitura e gravação. Privilégios sobre colunas administrativas, operações de tabela como `TRUNCATE`, funções privilegiadas e papéis que ignoram RLS exigem revisão própria.
- **Dependências.** Em ambiente isolado, confira cadastro, busca, autoria, contatos e mensagens. Uma consulta direta a outro perfil deve retornar zero linhas. Se outro cliente precisar localizar pessoas, prepare antes uma fonte separada com os campos aprovados para compartilhamento. Exclua e-mail e privilégios administrativos. Para nomes de usuário, trate conflitos de unicidade no cadastro sem liberar a tabela a visitantes.
- **Validação.** Confira o vínculo obrigatório de `profiles.id` com `auth.users.id`, os papéis, as permissões, as políticas e os consumidores externos. Execute os testes com duas contas e um visitante. A migração verifica o vínculo e os privilégios dos papéis de cliente, mas não detecta dependências no código de outros aplicativos.
- **Recuperação.** Antes de qualquer implantação autorizada, guarde as definições das políticas e valide a [recuperação](#recuperação-dos-dados-reais). O bloco SQL é atômico e falha sem esperar se a tabela estiver ocupada. Em ensaio transacional, use `ROLLBACK` ao final. Após implantação, em caso de incompatibilidade, suspenda o fluxo afetado e corrija o cliente mantendo o isolamento. Retirar as políticas restritivas pode reabrir a leitura ampla.

## Senhas da demonstração local

Nos cadastros locais, o Frontier usa a Web Crypto API para gerar um verificador de 256 bits com PBKDF2-HMAC-SHA-256, 600.000 iterações e 16 bytes aleatórios por conta (salt). O registro inclui a versão do formato, o algoritmo, o número de iterações, o salt e o resultado. A senha digitada é usada para conferir o resultado no login. O modo Supabase continua delegando a autenticação ao serviço.

- **Contas antigas.** Ao abrir a versão atualizada em modo local, o Frontier converte todas as senhas antigas guardadas naquela origem, mesmo sem sessão aberta. Use o mesmo perfil do navegador, protocolo, endereço e porta. Cada dispositivo e perfil tem seu próprio armazenamento. Feche abas antigas antes de atualizar. A senha anterior continua válida, inclusive com espaços e acentos. As preferências, a sessão e os dados de cada conta são preservados.
- **Em caso de erro.** O Frontier prepara os verificadores antes de substituir o registro de contas. Se a conversão falhar, os registros antigos ainda podem conter senhas legíveis. Use um navegador atualizado em HTTPS ou no endereço local indicado no [guia](../README.md#abrir-a-demonstração), confira a permissão de armazenamento e a disponibilidade de espaço e abra a demonstração novamente. Evite limpar os dados do navegador, pois isso apaga os dados locais.
- **Limites.** O verificador protege a senha armazenada. O conteúdo local e a sessão continuam acessíveis a quem controla o perfil do navegador. Versões antigas que dependem do campo `password` não reconhecem as contas convertidas. Evite voltar a essas versões ou guardar cópias das senhas em texto simples. Se já usou a mesma senha em outro serviço, troque-a nesse serviço.

## Pontos de segurança antes de publicar

- **Banco hospedado.** Conferir em cópia isolada as tabelas, os proprietários, os papéis, as permissões, as políticas adicionais, os gatilhos e a privacidade do bucket. Uma tabela preexistente pode ter estrutura diferente mesmo quando `CREATE TABLE IF NOT EXISTS` termina sem erro. A 1.5.4 usa os campos JSONB das movimentações. Aplique somente as migrações ausentes, em ordem, após autorização.
- **Notificações.** A [função de envio](../supabase/functions/frontier-push/index.ts) confere a assinatura do agendador antes de usar credenciais administrativas. A proteção passa a valer no serviço hospedado após configurar a chave no Vault e nos Secrets, implantar a função e atualizar o Cron. Confira o [guia de notificações](../GUIA_NOTIFICACOES.md) e valide o gateway em ambiente de teste antes da ativação.
- **Demonstração.** Use somente senhas inventadas e dados fictícios. O armazenamento local não fornece isolamento entre pessoas que compartilham o mesmo perfil do navegador. Se o acesso em nuvem estiver indisponível, confira o modo indicado antes de digitar dados.
- **Finanças.** A gravação em lote vale para uma tabela por pedido. A atualização de dívida ou projeto depois de uma movimentação ainda usa outro pedido. Em caso de aviso de confirmação parcial, recarregue e confira o histórico antes de repetir. Consulte as [regras financeiras](BUSINESS_RULES.md).

## Recuperação dos dados reais

1. Antes de uma intervenção autorizada, identifique o projeto, a versão do PostgreSQL e a data do último backup. Registre o intervalo de dados que pode precisar de reconciliação. Proteja a cópia com acesso restrito e mantenha-a fora do Git.
2. Confirme o que o backup inclui. Planeje separadamente a recuperação das identidades do Auth, dos papéis e permissões, dos arquivos do Storage, das funções e das configurações. Uma cópia dos metadados de anexos não recupera os arquivos.
3. Restaure primeiro em destino isolado e vazio, com envios externos desativados. Verifique a estrutura, as contagens por titular, os saldos, as parcelas e os vínculos. Teste a separação de duas contas de teste. Registre as divergências sem copiar dados pessoais para a Issue.
4. Se houver divergência, suspenda a publicação. Obtenha autorização específica e planeje a preservação das gravações posteriores ao backup antes de qualquer restauração em produção. Reverter o [código do site](PUBLICACAO.md) não recupera dados.

Nenhum desses procedimentos de produção integra os comandos automatizados do repositório.
