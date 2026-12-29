# Publicar e recuperar o Frontier

O GitHub Pages publica a raiz da `main`. **Incorporar uma mudança na `main` inicia uma publicação.** O responsável pelo produto precisa autorizar cada publicação, inclusive uma recuperação.

## Como a mudança chega à revisão

1. Desenvolva em `frontier-1.5.4-limpeza` ou abra um pull request (PR) de uma branch curta para ela. Teste em [demonstração local](../README.md#teste-local-pelo-vs-code). As duas branches compartilham o Supabase. Use dados fictícios e respostas simuladas.
2. Confira [Frontier CI](../.github/workflows/verificar.yml) em **Actions** após enviar alterações para `frontier-1.5.4-limpeza`. A verificação também roda em PRs destinados a essa branch ou à `main`. A execução manual pelo GitHub requer que o fluxo esteja na branch padrão.
3. Para propor uma versão, abra um PR de desenvolvimento para a `main` e preencha o [roteiro de revisão](../.github/pull_request_template.md). Copie o roteiro se ainda não aparecer automaticamente. Aguarde o resultado do último commit em **Checks**. Uma execução na branch de desenvolvimento não substitui a verificação do PR contra a `main`.
4. Se houver falha, abra o passo em vermelho, corrija a causa e envie outro commit. Confira o diff da versão completa, inclusive os testes, a automação, as dependências e qualquer mudança em permissões ou SQL. Registre o commit estável anterior no PR.

O fluxo usa um token de leitura e dispensa segredos. Instala as dependências do arquivo de trava sem scripts de instalação, executa `npm audit --include=dev --audit-level=high`, executa os [testes de banco](BANCO_E_SEGURANCA.md) com `npm run test:banco`, prepara o Chromium e roda `npm run check`. Interrompa a publicação se a auditoria falhar, se o resultado estiver ausente ou se houver qualquer pendência nos [testes](../TESTES.md#testes-automatizados). O fluxo termina na validação. O Pages continua responsável pela publicação.

## Como tornar o teste obrigatório

**O arquivo de regras só tem efeito após a ativação no GitHub.** Na verificação da Etapa 4, a `main` estava sem proteção e a integração não tinha acesso administrativo para configurá-la.

Com acesso de administrador, depois de confirmar uma execução bem-sucedida do teste, faça o seguinte.

1. Baixe [regras-main.json](../.github/regras-main.json) pelo botão de download do arquivo no GitHub. Em **Settings → Rules → Rulesets → New ruleset**, escolha **Import a ruleset**.
2. Revise o destino exclusivo `refs/heads/main`, a lista vazia de exceções e o estado **Active**. Confirme a exigência de PR, conversas resolvidas, branch atualizada e verificação **Frontier - testes e publicacao** fornecida por **GitHub Actions**. A regra bloqueia exclusão e envio forçado.
3. Salve e confira em **Rulesets** se a regra se aplica à `main`. No próximo PR, confira se o teste aparece como obrigatório e se a incorporação fica bloqueada enquanto ele roda. Evite testar a regra enviando código diretamente à `main`.

A regra prevê zero aprovações de terceiros para permitir trabalho individual. A autorização do responsável é registrada no PR e conferida antes do merge. Havendo outro revisor, pode-se exigir uma aprovação pela interface. Até a ativação, quem tem acesso de escrita consegue contornar os testes com um envio direto. Mantenha a revisão manual.

## Versão e critérios de publicação

Use `X.Y.Z` estável. Aumente X para uma quebra de compatibilidade, Y para funcionalidade compatível ou Z para correção. Um PR que altera o site precisa superar a versão da `main`. Para documentação e ferramentas, a versão pode permanecer igual. O verificador reconhece a antiga edição 1.3 como 1.3.0.

- Atualize `VERSION.txt` e use, por exemplo, `npm version patch --no-git-tag-version` para ajustar o pacote e o arquivo de trava. Confira o resultado e atualize o cabeçalho de `CHANGELOG.md`.
- Em `index.html`, atualize a versão visível e os sufixos `?v=X.Y.Z`. Em `service-worker.js`, alinhe `CACHE` e os arquivos de `SHELL`. Preserve a configuração pública fora desse cache.
- Confira manualmente o destino de `js/config.js`. O verificador aceita a URL do Supabase, a chave publicável e a chave VAPID pública opcional. Rejeita a configuração vazia e arquivos de ambiente ou de chaves com extensões conhecidas no Git. A verificação de formato não identifica todo segredo possível nem confirma permissões do banco.
- Se a alteração depender de banco, interrompa a publicação até confirmar a compatibilidade com os dados, a restauração de um backup e as permissões em ambiente descartável. Obtenha autorização específica antes de tocar em produção.

Para comparar localmente com a versão publicada, use Git Bash ou outro terminal compatível na raiz da branch candidata, com Docker em execução, o ambiente preparado e as alterações registradas.

```sh
git fetch origin main
npm run test:banco
FRONTIER_BASE_SHA="$(git rev-parse FETCH_HEAD)" npm run check
```

Depois da autorização e com o PR aprovado nos testes, faça o merge e acompanhe **Actions → pages build and deployment**. Confira a versão publicada, a atualização em uma instalação anterior e a abertura offline em perfil de teste, sem alterar dados reais. Registre o commit publicado e crie a tag anotada `vX.Y.Z` nesse commit após a confirmação. Preserve as tags anteriores.

## Como recuperar uma versão estável

1. Identifique o último commit estável pela tag ou pelo histórico do Pages e confira se ele continua compatível com o banco. Registre o incidente e suspenda outras publicações.
2. Abra uma branch de recuperação a partir da `main` atual. Para um merge comum, confira os pais e use `git revert -m 1 <sha-do-merge>` se o primeiro pai for a versão anterior da `main`. Para um commit único, use `git revert <sha>`. Em caso de várias mudanças, recupere apenas os arquivos afetados a partir da referência estável.
3. Revise o diff. Preserve as verificações, a configuração pública autorizada e a compatibilidade com os dados, especialmente se a versão antiga for anterior à automação. Prepare uma versão de correção **superior à versão com falha** para renovar o cache da PWA.
4. Repita os testes, abra o PR de recuperação, obtenha autorização e acompanhe o Pages. Confirme a versão nova e a correção do problema. Evite sobrescrever o histórico da `main` ou apagar o armazenamento local de usuários.

O Git recupera código. Para dados do Supabase, use um plano separado de restauração com backup validado e autorização do responsável.
