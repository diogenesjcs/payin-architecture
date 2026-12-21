@AGENTS.md

## Específico do Claude Code

- No Windows, o shell padrão é PowerShell; os comandos do `AGENTS.md` são para bash (Git Bash ou WSL).
- A partir da F0, as sessões de execução rodam dentro do WSL (Ubuntu 24.04), onde o Spec Kit usa scripts `sh`.
- Se o `gh` não estiver no PATH do Git Bash, use `export PATH="$PATH:/c/Program Files/GitHub CLI"`.
- As skills do Spec Kit são invocadas como `/speckit-<comando>` nos repositórios de execução.
