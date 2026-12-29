## O que muda para quem usa o Frontier

Descreva o comportamento anterior, o resultado esperado e os módulos afetados.

## Validação

- [ ] Conferi o diff, inclusive a configuração pública e os arquivos de automação.
- [ ] Rodei `npm run check` com dados fictícios e conferi os totais, sem falhas ou pendências.
- [ ] Conferi os sete testes de banco com `npm run test:banco` ou no GitHub Actions.
- [ ] Registrei as verificações manuais pertinentes, inclusive celular e computador quando houver mudança de interface.
- [ ] Identifiquei qualquer dependência de migração, backup ou alteração de permissões do Supabase.

## Se o destino for a main

- [ ] Conferi a versão, o cache da PWA e o histórico de alterações.
- [ ] Registrei o commit estável anterior, os riscos e como recuperar a versão.
- [ ] Verifiquei a aprovação do responsável para publicar esta versão antes do merge.

O merge na `main` aciona o GitHub Pages. Consulte o [procedimento de publicação](https://github.com/locayarlei-hub/frontier-v2/blob/frontier-1.5.4-limpeza/docs/PUBLICACAO.md).
