# AGENTS.md

Instruções para agentes de código que trabalham neste repositório ou executam o roadmap a partir dele.

## O que é este repositório

Decisões e planejamento de uma plataforma de pagamentos *pay-in* construída localmente com fidelidade corporativa. Aqui ficam as decisões, não a implementação: cada fase é executada em outro repositório (ver [convenções](docs/conventions.md#2-repositórios)).

| Caminho | Conteúdo |
|---|---|
| `docs/adr/` | ADRs em MADR; índice em `docs/adr/README.md` |
| `docs/roadmap.md` | Fases F0 a F5 com critérios de pronto ([ADR-0039](docs/adr/0039-roadmap-condensado-e-sdd-por-bloco.md)) |
| `docs/conventions.md` | Endereços, portas, nomes, namespaces e segredos locais |
| `docs/sdd-process.md` | Processo SDD com GitHub Spec Kit |
| `docs/architecture/overview.md`, `docs/business-metrics.md`, `docs/glossary.md` | Visão, catálogo de métricas e glossário |
| `c4/*.c4` | Modelo LikeC4, fonte de todos os diagramas |
| `docs/images/c4/` | PNGs gerados a partir do modelo; nunca editar à mão |

## Regras

1. **Não citar empresas, empregadores ou projetos reais** em nenhum arquivo, commit, issue ou comentário. Nomes de ferramentas e produtos podem ser citados.
2. **ADRs aceitas não são reescritas.** Uma mudança de rumo gera uma ADR nova; a antiga recebe só uma linha de status e uma nota datada apontando para a nova. Atualize o índice no mesmo commit.
3. **Nenhuma escolha de ferramenta fora das ADRs.** Se uma etapa exigir decisão não coberta, pare, proponha uma ADR ao usuário e aplique o rótulo `decisao` na issue.
4. **Nomes, endereços e portas vêm de `docs/conventions.md`.** Item ausente é decidido no plano do bloco que precisa dele e registrado lá.
5. **Versões ficam no código**, nunca em documentos ([ADR-0036](docs/adr/0036-politica-de-versoes.md)).
6. **Nenhum segredo no Git**, nem cifrado ([convenções §5](docs/conventions.md#5-segredos-locais)).
7. **Peça confirmação ao usuário antes de:**
   - mudar a configuração da máquina (distros do WSL, `.wslconfig`, Docker Desktop, arquivos fora das pastas do projeto);
   - executar qualquer ação de uma issue com o rótulo `requer:aprovacao`;
   - publicar algo novo fora do GitHub do projeto, criar repositórios ou alterar visibilidade;
   - apagar dados, volumes ou repositórios.
8. **Revisões e checklists do Spec Kit são do usuário.** O agente nunca marca checklist nem aprova spec ou plano ([processo SDD §3](docs/sdd-process.md#3-ciclo-de-uma-feature)).

## Protocolo de sessão

O progresso fica no tracker, não em arquivos: as issues e milestones deste repositório no GitHub, em todas as fases ([ADR-0035](docs/adr/0035-bootstrap-e-acompanhamento-de-etapas.md), [ADR-0039](docs/adr/0039-roadmap-condensado-e-sdd-por-bloco.md)). Cada issue `tipo:etapa` é um **bloco**: uma feature do Spec Kit.

**Ao começar:**

```bash
gh api repos/diogenesjcs/payin-architecture/milestones --jq '.[] | select(.state=="open") | "\(.title)  aberto=\(.open_issues)"'
gh issue list --repo diogenesjcs/payin-architecture --milestone F1 --state open --label tipo:etapa
gh issue view <n> --repo diogenesjcs/payin-architecture --comments
```

1. Trabalhe no milestone aberto de menor número. Dentro dele, pegue a issue `em-andamento`, se houver; senão, a de menor número de bloco sem `bloqueada`.
2. Leia a issue inteira, inclusive os comentários; o último `Ponto de parada` diz onde a sessão anterior parou. Leia as ADRs citadas.
3. Confira os pré-requisitos. Se faltar uma entrada do usuário (`requer:entrada`) ou uma aprovação (`requer:aprovacao`), peça antes de executar.
4. Aplique o rótulo `em-andamento`.

**Durante:**

5. Execute no repositório indicado na issue, seguindo o [processo SDD](docs/sdd-process.md) (§11 para repositórios de plataforma). Um bloco = uma feature `specs/NNN-*`; nas fases de plataforma, spec, plano, checklist e tarefas vão num único PR de revisão.
6. Trabalho que aparecer fora do escopo vira issue nova no mesmo milestone, sem ser feito agora.

**Ao terminar:**

7. Rode os comandos da seção *Verificação* da issue.
8. Se o bloco terminou, feche-o com um comentário contendo:
   - o que foi entregue e os commits ou MRs;
   - a saída resumida da verificação;
   - os valores medidos (memória, tempo de recriação), quando o bloco pedir;
   - as versões fixadas e as notas de lançamento dos componentes que o bloco introduziu;
   - as issues novas criadas.
9. Se a sessão parar no meio, comente `Ponto de parada` com o estado atual, o que falta e a próxima ação exata, e mantenha `em-andamento`.
10. Quando o último bloco de um milestone fechar:
    - verifique o critério de pronto da fase no roadmap;
    - registre os valores medidos na tabela de orçamento do roadmap;
    - feche o milestone;
    - crie as issues dos blocos da fase seguinte (modelo `etapa`), conforme o roadmap.

## Validar e publicar este repositório

```bash
npm ci
npx likec4 validate c4                          # modelo válido
npm run c4:snapshots                            # regenera docs/images/c4/*.png (Playwright)
MSYS_NO_PATHCONV=1 npm run c4:build             # build do site; no Git Bash, sem a variável o caminho --base é convertido
```

Antes de cada commit:

- Mudou algo em `c4/`? Rode o validate e os snapshots e confira visualmente os PNGs das visões afetadas.
- Links internos dos markdowns resolvem (nenhum arquivo ou âncora inexistente).
- Nenhuma menção a empresas ou empregadores: revise o diff com essa busca específica (a lista de nomes não fica no repositório, justamente pela regra 1).
- Documentação em português, frases curtas, tabelas para comparações.

O push na `main` publica o site do LikeC4 no GitHub Pages pelo workflow `.github/workflows/pages.yml`. Confira a execução com `gh run list --limit 1`.

Commits seguem Conventional Commits (`docs: ...`).
