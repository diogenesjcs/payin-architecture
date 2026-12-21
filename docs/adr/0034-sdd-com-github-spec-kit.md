# ADR-0034: SDD com GitHub Spec Kit, preset da organização e portões obrigatórios

- **Status:** Aceita · portões dos repositórios de plataforma na [ADR-0039](0039-roadmap-condensado-e-sdd-por-bloco.md)
- **Data:** 2026-12-20
- **Detalha:** [ADR-0002](0002-spec-driven-development.md) (troca "estilo Spec Kit" pela ferramenta)
- **Relacionadas:** ADR-0002, ADR-0005, ADR-0021, ADR-0026, ADR-0029, ADR-0032, ADR-0033, ADR-0039

> **Nota (2026-12-21, [ADR-0039](0039-roadmap-condensado-e-sdd-por-bloco.md)):** nos repositórios de plataforma, as revisões de spec, plano e checklist acontecem num único PR por bloco. Os serviços mantêm o ciclo desta ADR. Referências a fases usam a numeração antiga (F5 = golden path, hoje F3; F8 = evoluções, hoje F5).

## Contexto e problema

A ADR-0002 adotou o **formato** do Spec Kit (constituição → spec → plano → tarefas), mas não a ferramenta. Ficaram sem definição: versão e instalação, comandos de cada fase, quais portões são obrigatórios, como padronizar vários repositórios, o que acontece com as specs depois da entrega, como specs e contratos se relacionam entre serviços e como o GitLab verifica tudo isso.

Sem essas definições, cada repositório improvisa o processo. Isso anula o ganho do SDD justamente onde ele mais importa: nos casos de borda de pagamentos.

## Direcionadores

- Ferramenta de mercado, aberta e mantida, com fluxo reproduzível em qualquer repositório.
- Funcionar com o assistente de código em uso (Claude Code) sem prender o processo a ele.
- Padrões da organização (pagamentos, event sourcing, métricas) impostos por configuração, não por memória.
- Portões que obrigam a resolver ambiguidades **antes** do código.
- Verificação determinística no CI, sem LLM na pipeline.
- Rastreabilidade auditável: spec → tarefas → commits → MR.

## Opções consideradas

1. **GitHub Spec Kit** (CLI `specify` + skills no agente), com preset da organização
2. OpenSpec (propostas de mudança sobre specs vivas)
3. BMAD Method (time simulado de agentes)
4. Kiro (IDE com fluxo de specs em EARS)
5. Manter o processo manual "no estilo" da ADR-0002, sem ferramenta

## Decisão

**Escolhida: GitHub Spec Kit**, versão fixada, integrado ao Claude Code, com um preset próprio da organização e portões obrigatórios.

### Ferramenta e versão

| Item | Decisão |
|---|---|
| Versão | **v1.5.1** (licença MIT), fixada em todos os repositórios |
| Instalação | `uv tool install specify-cli --from git+https://github.com/github/spec-kit.git@v1.5.1` (pré-requisitos: Python 3.11+ e `uv`) |
| Scripts | `--script sh`: todo o trabalho roda no WSL (ADR-0003) |
| Integração | `--integration claude`: skills em `.claude/skills/speckit-*/SKILL.md`, invocadas como `/speckit-<comando>` |
| Invocação | `--integration-options="--no-model-invocation"`: as skills centrais só rodam quando a pessoa as chama, o que deixa cada portão como decisão humana explícita e tira as descrições do contexto do agente |
| Branches | Extensão `git` (`specify extension add git`): branch curta `NNN-nome` igual à pasta da feature, compatível com trunk-based (ADR-0027) |
| Outros agentes | A integração `claude` pode conviver com outras no mesmo projeto. Trocar de agente não muda specs nem preset |
| Atualização | MR no repositório de templates seguindo o guia de upgrade, `specify integration upgrade claude` e revisão do diff dos arquivos gerenciados. Bot de dependências na F8 |

### Inicialização de um repositório

```bash
specify init --here --integration claude --script sh \
  --integration-options="--no-model-invocation"
specify extension add git
specify preset add --from https://gitlab.localtest.me/platform/speckit-payin/-/archive/v1.0.0/speckit-payin-v1.0.0.tar.gz
```

Os templates de projeto do golden path (F5) já vêm com esses passos executados.

### Estrutura resultante

```
<repo>/
├── .specify/
│   ├── memory/constitution.md      # constituição do repositório (versionada)
│   ├── presets/payin-base/         # preset da organização (versão fixada)
│   ├── extensions/git/
│   ├── templates/overrides/        # ajustes pontuais deste repositório
│   └── scripts/bash/
├── .claude/skills/speckit-*/       # skills geradas pela integração
└── specs/
    ├── README.md                   # índice: feature, status, substitui/estende
    └── 001-pix-charge/
        ├── spec.md                 # o quê e por quê, sem tecnologia
        ├── checklists/             # requirements.md (embutido) + checklists de domínio
        ├── plan.md                 # como: arquitetura, ADRs, decisões locais
        ├── research.md, data-model.md, quickstart.md
        ├── contracts/              # OpenAPI, Avro, exemplos (referência ao repo dono)
        └── tasks.md                # tarefas por fase e história, com testes
```

`.specify/feature.json` (ponteiro local da feature ativa) é ignorado pelo Git, conforme o padrão da ferramenta.

### Fluxo e portões

```
constitution → specify → clarify → [revisão] → plan → [revisão] → checklist → tasks → analyze → implement ⇄ converge → MR
```

| Fase | Comando | Obrigatório? | Critério para avançar |
|---|---|---|---|
| Constituição | `/speckit-constitution` | Uma vez por repositório, a partir do preset | Princípios da organização mais os específicos do repositório |
| Spec | `/speckit-specify` | Sim | Histórias, critérios Given/When/Then, casos de borda, eventos e métricas afetados |
| Clarificação | `/speckit-clarify` | **Sim** (opcional na ferramenta, obrigatório aqui) | Nenhum marcador `[NEEDS CLARIFICATION]`; rodadas por área (idempotência, concorrência, falhas de provedor) |
| Revisão da spec | humano | Sim | Aprovação registrada no MR de rascunho |
| Plano | `/speckit-plan` | Sim | ADRs citadas, contratos referenciados por versão, mudanças em eventos e projeções explícitas |
| Revisão do plano | humano | Sim | Aprovação registrada |
| Checklist | `/speckit-checklist` | **Sim**, com o foco de pagamentos do preset | Itens marcados pelo **revisor**, nunca pelo agente |
| Tarefas | `/speckit-tasks` | Sim | Fases Setup → Foundational → uma por história → Polish; testes junto da história |
| Análise | `/speckit-analyze` | **Sim** | Relatório limpo; problemas corrigidos no artefato de origem, não em `tasks.md` |
| Implementação | `/speckit-implement` | Sim | Por fase em features grandes; 1 tarefa = 1 commit revisável |
| Convergência | `/speckit-converge` | **Sim** | Resultado `Converged`. Se tarefas forem acrescentadas, volta ao implement |

O `implement` só lê os checklists e pede confirmação se houver item aberto. O `converge` só acrescenta tarefas, nunca altera código. Os dois comportamentos reforçam que a aprovação é humana.

### Preset da organização: `payin-base`

Repositório `platform/speckit-payin`, versionado por tag e instalado com versão fixada. Usa as estratégias `append` e `wrap` para **acrescentar** aos templates centrais em vez de substituí-los, então as atualizações do Spec Kit continuam chegando.

| Artefato | O que o preset acrescenta |
|---|---|
| Template da constituição | Princípios inegociáveis: dinheiro em unidades mínimas e idempotência (ADR-0021); eventos imutáveis, versão esperada e domínio × integração (ADR-0032); nada sensível em logs; métricas de negócio no catálogo (ADR-0033); teste antes da implementação |
| Template da spec | Seções obrigatórias: **matriz de casos de borda** (duplicidade, timeout, ordem de eventos, falha parcial, valores-limite, concorrência), **catálogo de eventos de domínio** criados ou alterados, **impacto nas métricas de negócio**, **dados pessoais** envolvidos |
| Template do plano | ADRs aplicáveis, contratos com dono e versão, mudanças em streams e projeções (com upcasting e rebuild), instrumentação OTel, plano de testes (unitário, Testcontainers, Pact, carga) |
| Template de tarefas | Tarefas de contrato e de teste antes da implementação; tarefa de atualização do catálogo de métricas quando houver impacto |
| Comando checklist | Foco padrão em pagamentos: idempotência, concorrência, consistência eventual, falhas de provedor e privacidade |

Ajustes de um só repositório usam `.specify/templates/overrides/`. `specify preset resolve <artefato>` mostra qual camada está valendo.

### Persistência das specs: *flow-forward*

Dos quatro modelos descritos pela ferramenta (flow-back, flow-forward, living spec, constitution-only), adotamos o **flow-forward**: uma feature entregue fica imutável. Mudança de comportamento gera uma **nova pasta** que declara no topo `Substitui: specs/NNN` ou `Estende: specs/NNN`.

É a mesma filosofia das ADRs (nunca editar, substituir) e do event sourcing (histórico imutável). O custo é contexto espalhado em várias pastas. A mitigação é `specs/README.md`, um índice com o status de cada feature (vigente, estendida, substituída), atualizado no mesmo MR.

### Contratos entre serviços

A ferramenta não orquestra repositórios. Segue a orientação de *contract-driven development* da própria documentação:

- Cada contrato tem **um dono**, normalmente quem expõe a interface (API do orquestrador, eventos de integração, eventos do provider-gateway). Ele vive no repositório `contracts/*` (ADR-0029), versionado.
- Uma feature que atravessa serviços começa pela spec **da mudança de contrato**, no repositório dono. Depois, cada serviço afetado tem sua própria spec, que referencia a versão do contrato.
- A spec documenta semântica que o schema não expressa: idempotência, ordenação, retentativas, compatibilidade. A verificação é feita pelo Pact e pelo registry Avro (ADR-0016, ADR-0026).

### Verificação no GitLab CI (job `spec-check`)

Template compartilhado em `platform/ci-templates`, **sem LLM na pipeline**:

- MR de branch `NNN-*` exige `specs/NNN-*/` com `spec.md`, `plan.md` e `tasks.md`.
- Nenhum `[NEEDS CLARIFICATION]` restante; nenhuma tarefa `- [ ]` aberta; checklists 100% marcados.
- `specs/README.md` contém a feature; pastas de features entregues não podem ser alteradas (flow-forward).
- A versão do Spec Kit e do preset no repositório é a fixada no template.
- Lint de Markdown.
- A descrição do MR referencia a spec. Mudança em `src/` sem spec só passa com o rótulo `no-spec` (refatorações, dependências), que exige aprovação de outra pessoa.

### Extensões adicionais

- **`bug`**: defeitos encontrados nos testes de caos e de carga usam `/speckit-bug-assess`, `/speckit-bug-fix` e `/speckit-bug-test`, com relatório em `.specify/bugs/<slug>/`. Só o veredito `verified` fecha o defeito.
- **`assess`**: opcional, para itens da F8 (vale construir?).
- **Workflows** do Spec Kit (`specify workflow run speckit`): não adotados por enquanto. Executar os comandos à mão é parte do aprendizado e mantém os portões visíveis.

## Consequências

- ✅ Processo idêntico em todos os repositórios, instalado em um comando e verificado no CI.
- ✅ Padrões de pagamento impostos por template, não por memória de quem escreve a spec.
- ✅ `clarify`, `analyze` e `converge` atacam as três falhas típicas do código gerado: requisito ambíguo, inconsistência entre artefatos e entrega incompleta.
- ✅ Prática direta com a ferramenta de SDD mais adotada do mercado; formato transferível para outros frameworks.
- ⚠️ Mais etapas por feature; features pequenas ainda passam por todos os portões (o rótulo `no-spec` cobre só mudanças sem comportamento).
- ⚠️ A ferramenta evolui rápido: atualizações exigem revisão do preset e dos arquivos gerenciados.
- ⚠️ O flow-forward espalha o contexto; o índice `specs/README.md` precisa de disciplina.
- ⚠️ Preset e checks de CI são código próprio para manter.
- 🔁 Revisitar o modelo de persistência (living spec ou OpenSpec) quando os serviços entrarem em evolução contínua; revisitar workflows no CI se a execução manual virar gargalo.

## Prós e contras das opções

### GitHub Spec Kit
- ✅ O mais adotado; aberto (MIT); dezenas de integrações com agentes; presets, extensões, workflows e catálogos privados.
- ✅ Portões de qualidade nativos (`clarify`, `checklist`, `analyze`, `converge`).
- ❌ Muitos artefatos por feature; ferramenta em evolução rápida.

### OpenSpec
- ✅ Leve e centrado em mudanças; ótimo para evoluir sistemas existentes.
- ❌ Menos estrutura para serviços que nascem do zero, que é o caso aqui.

### BMAD Method
- ✅ Cobre produto, arquitetura e entrega com papéis de agentes.
- ❌ Pesado para um único mantenedor; muito processo para o tamanho do projeto.

### Kiro
- ✅ Experiência integrada de specs e hooks na IDE; requisitos em EARS.
- ❌ Prende o fluxo a uma IDE específica e paga; menos portável entre agentes.

### Processo manual no estilo da ADR-0002
- ✅ Nenhuma dependência.
- ❌ Sem templates, portões nem verificação: depende de disciplina individual.
