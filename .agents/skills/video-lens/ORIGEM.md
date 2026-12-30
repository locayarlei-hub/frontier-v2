# Video Lens

Adaptação independente para uso pessoal com ChatGPT e Codex. [Fonte original de kar2phi](https://github.com/kar2phi/video-lens/tree/f7e56e5138e1e28fb2d7ddbe6fd279f59b27ef43/skills/video-lens). Revisão `f7e56e5138e1e28fb2d7ddbe6fd279f59b27ef43`. Licença MIT.

A descrição bilíngue, as orientações de segurança e os metadados para descoberta pelo Codex foram ajustados. Autorizações do ambiente são independentes do texto da Skill. A consulta automática de atualização e a remoção de caches antigos foram suspensas. A instalação recusa apagar um ambiente anterior incompleto. O servidor exige porta livre. Servidor, instalação e compartilhamento pela CLI requerem confirmação por variável específica.

## Dependências e uso

Prefira arquivos locais. Use VIDEO_LENS_DIR dedicado e somente os scripts deste pacote. Com transcrição fornecida, gere o relatório offline e informe que o player não foi iniciado. A coleta requer internet. A abertura do HTML pode contatar Google e YouTube. Só com consentimento específico para cada ação, use VIDEO_LENS_ALLOW_SETUP=1 para instalar dependências, VIDEO_LENS_ALLOW_SERVER=1 para o servidor local ou VIDEO_LENS_ALLOW_SHARE=1 para o serviço público. Explique os dados enviados antes de publicar. Não aceite termos pelo usuário. Não execute automaticamente a galeria externa.

## Arquivos adicionados ou alterados nesta distribuição, além deste aviso

- `LICENSE`
- `SKILL.md`
- `agents/openai.yaml`
- `requirements.txt`
- `scripts/library_server.py`
- `scripts/preflight.py`
- `scripts/serve_report.sh`
- `scripts/setup.py`
- `scripts/share_report.py`
- `version.json`
