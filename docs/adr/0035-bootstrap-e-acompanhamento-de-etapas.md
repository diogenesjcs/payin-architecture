# ADR-0035: Bootstrap no GitHub e acompanhamento por milestones e issues

- **Status:** Aceita · migração para o GitLab e granularidade das etapas substituídas pela [ADR-0039](0039-roadmap-condensado-e-sdd-por-bloco.md)
- **Data:** 2026-12-21
- **Relacionadas:** ADR-0002, ADR-0005, ADR-0028, ADR-0029, ADR-0034, ADR-0039

> **Nota (2026-12-21, [ADR-0039](0039-roadmap-condensado-e-sdd-por-bloco.md)):** não há migração: `payin-architecture` e `payin-infra` ficam no GitHub, com o tracker. Cada issue passa a ser um bloco (uma feature do Spec Kit), sem issue `Fn.0` de entrada. As fases foram renumeradas (F0 a F5); a tabela de correspondência está na ADR-0039.

## Contexto e problema

A ADR-0005 coloca o GitLab como fonte da verdade de todos os repositórios, mas ele só existe ao fim da F1. O repositório `platform/infra` e o trabalho das fases F0 e F1 precisam morar em algum lugar antes disso.

O trabalho também é executado por sessões de agentes, uma etapa por vez, muitas vezes sem a conversa anterior. Cada sessão precisa descobrir sozinha onde o trabalho parou, qual é a próxima etapa, como verificá-la e o que depende de uma pessoa.

## Direcionadores

- Fidelidade corporativa: o estado do trabalho fica num gerenciador de tarefas, não em documentos editados à mão.
- Uma fonte só para o progresso: nada duplicado entre documento e tracker.
- Etapas do tamanho de uma sessão, com critério de saída verificável por comando.
- Histórico publicado e backup desde o primeiro commit.
- Migração para o GitLab sem perder histórico, issues e milestones.

## Opções consideradas

1. **GitHub primeiro**: repositórios e issues no GitHub até a F1; migração para o GitLab no fim da F1, e o GitHub vira espelho
2. **Somente local até o GitLab existir**: git local, sem tracker
3. **GitLab desde a F0 em modo mínimo**: subir o GitLab à mão antes de qualquer automação
4. **Arquivo de status no repositório** (`docs/status.md`) em vez de tracker

## Decisão

**Escolhida: GitHub primeiro (opção 1), com milestones e issues como fonte do progresso.**

### Hospedagem durante o bootstrap

| Período | Fonte da verdade | Espelho | Tracker |
|---|---|---|---|
| F0 até a etapa F1.8 | GitHub (`payin-architecture`, `payin-infra`) | — | GitHub Issues e Milestones de `payin-architecture` |
| Da etapa F1.8 em diante | GitLab (`payin/architecture`, `payin/platform/infra`, ...) | GitHub, por push mirror (ADR-0005) | Issues e milestones do GitLab |

Na etapa F1.8:

1. O importador do GitLab traz os repositórios do GitHub com histórico, issues, milestones e rótulos.
2. O push mirror para o GitHub é ligado e as issues do GitHub são desativadas.
3. O estado do OpenTofu sai do arquivo local e vai para o backend de estado gerenciado do GitLab.
4. O `AGENTS.md` troca o `gh` pelo `glab` no protocolo de sessão.

Todo repositório criado depois da F1.8 nasce no GitLab.

### Como o trabalho é acompanhado

| Conceito | No tracker | Conteúdo |
|---|---|---|
| Fase | Milestone `F0` a `F8` | Descrição com o critério de pronto do [roadmap](../roadmap.md) |
| Etapa | Issue `F1.3 — ...` com o rótulo `tipo:etapa` | Modelo [`etapa`](../../.github/ISSUE_TEMPLATE/etapa.md): pré-requisitos, entregas, verificação, critério de saída e entradas do usuário |
| Entrada da fase | Issue `Fn.0`, a primeira de cada milestone a partir da F1 | Fixar versões (ADR-0036), confirmar decisões abertas e, a partir da F2, criar as issues das demais etapas da fase. Na F0 não há etapa de entrada: as versões são fixadas na própria F0.3, quando o repositório `infra` já existe |
| Bloqueio | Rótulo `bloqueada` e um comentário com o motivo | — |
| Ação que depende do usuário | Rótulos `requer:aprovacao` ou `requer:entrada` | O agente pergunta antes de executar |
| Ponto de parada | Comentário `Ponto de parada` e rótulo `em-andamento` | Estado atual e próxima ação, quando a sessão termina no meio de uma etapa |

Cada etapa vira uma feature do Spec Kit (`specs/NNN-*`) no repositório onde é executada. A exceção são as etapas que acontecem antes de existir um repositório, como a instalação do WSL; essas registram as evidências na própria issue.

Só as issues das fases F0 e F1 são criadas agora. As das demais fases são criadas pela etapa `Fn.0`, para que o detalhamento use o que foi aprendido nas fases anteriores.

## Consequências

- ✅ Uma sessão nova encontra a próxima etapa com um comando (`gh issue list` ou `glab issue list`), sem depender de conversas anteriores.
- ✅ O progresso fica auditável: cada issue fechada aponta commits e evidências.
- ✅ Histórico publicado desde o primeiro commit.
- ✅ A migração da F1.8 exercita o importador e o push mirror, tarefas comuns em times reais.
- ⚠️ A direção do espelhamento se inverte uma vez; até a F1.8, o GitHub não é somente leitura (exceção temporária à ADR-0005).
- ⚠️ Depois da F1.8, o tracker só fica acessível com o ambiente local ligado. Sessões na nuvem não conseguem consultá-lo, o que é aceito porque a execução depende do ambiente local de qualquer forma.
- ⚠️ O GitLab CE não tem épicos. Por isso as fases são milestones de grupo, que existem na edição gratuita.
- 🔁 Revisitar se as etapas ficarem grandes demais para uma sessão; nesse caso, dividi-las em subissues.

## Prós e contras das opções

### GitHub primeiro
- ✅ Backup e histórico desde o início; tracker disponível já na F0.
- ✅ O importador do GitLab preserva issues e milestones.
- ❌ Uma migração a mais, com inversão do espelhamento.

### Somente local
- ✅ Nada a migrar.
- ❌ Sem backup, sem histórico publicado e sem tracker nas fases mais trabalhosas do bootstrap.

### GitLab mínimo desde a F0
- ✅ Fonte única desde o início.
- ❌ Passos manuais antes da automação contradizem o critério "recria tudo sem passos manuais" da F1.
- ❌ Perda do trabalho a cada recriação até a F1 estabilizar.

### Arquivo de status no repositório
- ✅ Simples; lido junto com o código.
- ❌ Duplica o estado e desatualiza; gera conflitos quando duas sessões editam o mesmo arquivo.
- ❌ Não é como times reais acompanham trabalho.
