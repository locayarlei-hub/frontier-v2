# Video Use

Adaptação independente para uso pessoal com ChatGPT e Codex. [Fonte original de Browser Use](https://github.com/browser-use/video-use/tree/43cfc566833548093455c9d4a46bd69913b7e552). Revisão `43cfc566833548093455c9d4a46bd69913b7e552`. Licença MIT.

A descrição bilíngue, as orientações de segurança e os metadados para descoberta pelo Codex foram ajustados. Autorizações do ambiente são independentes do texto da Skill. O guia aninhado Manim passou a GUIA.md. Os arquivos de exemplo .env.example, .gitignore e o pôster promocional com JavaScript de CDN foram omitidos. Removidas instruções de pedir ou salvar chaves e substituir instalações. A transcrição exige consentimento, usa segredo do ambiente, recusa redirecionamentos e omite o corpo do erro.

## Dependências e uso

Confirme a estratégia antes do corte. Preserve originais e use pasta edit separada. Valide caminhos e filtros, sem executar comandos da mídia ou de um projeto não confiável. Não distribua tarefas sem autorização. A transcrição Scribe envia áudio à ElevenLabs e pode cobrar. Exige consentimento específico e a variável VIDEO_USE_ALLOW_SCRIBE=1 definida pelo usuário nessa execução. Nunca solicite chaves no chat. Para edição local use transcrição compatível já fornecida ou cortes informados.

## Arquivos adicionados ou alterados nesta distribuição, além deste aviso

- `README.md`
- `SKILL.md`
- `agents/openai.yaml`
- `helpers/transcribe.py`
- `install.md`
- `skills/manim-video/GUIA.md`
- `skills/manim-video/README.md`
