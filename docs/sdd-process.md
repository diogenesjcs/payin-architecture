# Processo SDD (Spec-Driven Development) com GitHub Spec Kit

Decisões: [ADR-0002](adr/0002-spec-driven-development.md) (adotar SDD) e [ADR-0034](adr/0034-sdd-com-github-spec-kit.md) (ferramenta, preset, portões e CI). Este guia é o passo a passo prático.

**Ferramenta:** [GitHub Spec Kit](https://github.github.com/spec-kit/) **v1.5.1** · agente: Claude Code · scripts: bash (WSL).

## 1. Instalação (uma vez por máquina)

```bash
# pré-requisitos: Python 3.11+, uv, Claude Code
uv tool install specify-cli --from git+https://github.com/github/spec-kit.git@v1.5.1
specify version
```

## 2. Preparar um repositório

Repositórios criados pelos templates do golden path já vêm prontos. Para um repositório existente:

```bash
specify init --here --integration claude --script sh \
  --integration-options="--no-model-invocation"
specify extension add git            # branch NNN-nome criada a cada nova feature
specify preset add --from https://gitlab.localtest.me/platform/speckit-payin/-/archive/v1.0.0/speckit-payin-v1.0.0.tar.gz
specify preset list                  # confirma payin-base ativo
```

Depois, no chat do Claude Code, crie a constituição a partir do template do preset:

```text
/speckit-constitution Serviço payment-orchestrator: Kotlin, event sourcing do pagamento, API pública para merchants.
```

### Estrutura

```
<repo>/
├── .specify/
│   ├── memory/constitution.md      # princípios: base da organização + específicos do repo
│   ├── presets/payin-base/         # preset da organização (versão fixada)
│   ├── extensions/git/
│   ├── templates/overrides/        # ajustes pontuais deste repositório
│   └── scripts/bash/
├── .claude/skills/speckit-*/       # skills geradas pela integração
├── docs/adr/                       # decisões locais do repositório
└── specs/
    ├── README.md                   # índice: feature, status (vigente/estendida/substituída), relações
    └── 001-pix-charge/
        ├── spec.md                 # O QUÊ e POR QUÊ, sem tecnologia
        ├── checklists/             # requirements.md (embutido) + payments.md (domínio)
        ├── plan.md                 # COMO: arquitetura, ADRs, decisões locais
        ├── research.md             # alternativas investigadas
        ├── data-model.md           # eventos, streams, projeções
        ├── quickstart.md           # como validar a feature manualmente
        ├── contracts/              # referências a OpenAPI/Avro do repositório dono do contrato
        └── tasks.md                # tarefas por fase e história, com testes
```

## 3. Ciclo de uma feature

```mermaid
flowchart LR
    s["/speckit-specify"] --> c["/speckit-clarify<br/>até zerar ambiguidades"] --> r1{"revisão<br/>da spec"}
    r1 --> p["/speckit-plan"] --> r2{"revisão<br/>do plano"}
    r2 --> ck["/speckit-checklist<br/>foco pagamentos"] --> t["/speckit-tasks"] --> a["/speckit-analyze<br/>relatório limpo"]
    a --> i["/speckit-implement<br/>por fase"] --> cv["/speckit-converge"]
    cv -- "tarefas acrescentadas" --> i
    cv -- "Converged" --> mr["merge request<br/>spec-check no CI"]
    a -. "problema na origem" .-> s
```

| # | Comando | Portão | O que fazer |
|---|---|---|---|
| 1 | `/speckit-specify <descrição>` | | Descrever comportamento e objetivo, sem tecnologia. A extensão git cria a branch `NNN-nome`; a pasta `specs/NNN-nome/` recebe o mesmo nome |
| 2 | `/speckit-clarify <área>` | **Obrigatório** | Até 5 perguntas por rodada. Rodar uma vez por área: idempotência, concorrência, falhas de provedor, valores-limite, privacidade. Termina sem nenhum `[NEEDS CLARIFICATION]` |
| 3 | revisão humana | **Obrigatório** | Abrir MR em rascunho só com `spec.md` e registrar a aprovação |
| 4 | `/speckit-plan <stack e restrições>` | | Citar ADRs, contratos com versão, mudanças em eventos e projeções e instrumentação |
| 5 | revisão humana | **Obrigatório** | Aprovação do plano no mesmo MR |
| 6 | `/speckit-checklist` | **Obrigatório** | O preset define o foco em pagamentos. **Quem revisa** marca os itens; o agente nunca marca |
| 7 | `/speckit-tasks` | | Fases Setup → Foundational → uma por história → Polish; testes dentro de cada história |
| 8 | `/speckit-analyze` | **Obrigatório** | Somente leitura. Corrigir cada problema no artefato de origem (spec, plano ou tarefas) e repetir até vir limpo |
| 9 | `/speckit-implement <escopo>` | | Em features grandes, uma fase por execução. Revisar o diff; 1 tarefa = 1 commit |
| 10 | `/speckit-converge` | **Obrigatório** | Compara código com spec, plano e tarefas; só acrescenta tarefas. Repetir 9 → 10 até `Converged` |
| 11 | MR pronto | CI | O job `spec-check` precisa passar e a descrição do MR referencia `specs/NNN-nome` |

## 4. O que o preset `payin-base` exige

**Constituição (base da organização):**
- Dinheiro sempre em unidades mínimas (`Long`). Toda operação de escrita é idempotente ([ADR-0021](adr/0021-padroes-de-consistencia-de-pagamentos.md)).
- Eventos são imutáveis. Append com versão esperada. Eventos de domínio e de integração são separados ([ADR-0032](adr/0032-event-sourcing-do-pagamento.md)).
- Nada sensível em logs, traces ou eventos sem cifra. Dados pessoais ficam no cofre.
- Métricas de negócio novas entram no [catálogo](business-metrics.md) ([ADR-0033](adr/0033-visualizacao-de-negocio-em-tempo-real.md)).
- Teste antes da implementação. Contratos verificados (Pact, registry Avro).

**Seções obrigatórias na spec:**

| Seção | Conteúdo |
|---|---|
| Matriz de casos de borda | Duplicidade, timeout, ordem de eventos, falha parcial, valores-limite, concorrência. Cada caso vira um critério Given/When/Then |
| Eventos de domínio | Eventos criados ou alterados, com a transição de estado correspondente |
| Métricas de negócio | Indicadores afetados e mudanças no catálogo |
| Dados pessoais | Quais dados, finalidade e como são excluídos |

**Seções obrigatórias no plano:** ADRs aplicáveis; contratos (dono e versão); mudanças em streams e projeções, com upcasting e rebuild quando necessário; spans e métricas; plano de testes (unitário, Testcontainers, Pact, carga).

## 5. Persistência: specs entregues não mudam (*flow-forward*)

- Uma feature entregue fica **imutável**.
- Mudança de comportamento gera uma nova feature com `Substitui: specs/NNN` ou `Estende: specs/NNN` no topo da `spec.md`.
- `specs/README.md` é o índice do comportamento vigente e é atualizado no mesmo MR.
- O CI rejeita alterações em pastas de features já entregues.

## 6. Features que atravessam serviços

1. A spec começa no repositório **dono do contrato** (`contracts/*`): a mudança da API ou do evento, com semântica de idempotência, ordenação e compatibilidade.
2. O contrato é publicado com uma nova versão.
3. Cada serviço afetado abre sua própria feature, cujo plano referencia aquela versão.
4. O Pact e o registry verificam produtor e consumidores antes do deploy.

## 7. Verificação no CI (`spec-check`)

Job do template `platform/ci-templates`. Ele é determinístico: não executa LLM.

| Verificação | Falha quando |
|---|---|
| Pasta da feature | Branch `NNN-*` sem `specs/NNN-*/` contendo `spec.md`, `plan.md` e `tasks.md` |
| Ambiguidades | Restar algum `[NEEDS CLARIFICATION]` |
| Tarefas | Houver `- [ ]` aberto em `tasks.md` |
| Checklists | Algum item não estiver marcado |
| Índice | `specs/README.md` não listar a feature |
| Imutabilidade | O MR alterar uma pasta de feature entregue |
| Versões | Spec Kit ou preset diferentes dos fixados no template |
| Código sem spec | Houver mudança em `src/` sem spec e sem o rótulo `no-spec` (que exige outro aprovador) |

## 8. Defeitos

Defeitos encontrados em testes de carga, caos ou revisão usam a extensão `bug` (`specify extension add bug`):

```text
/speckit-bug-assess "Webhook duplicado gera dois PaymentCaptured sob carga" slug=dup-capture
/speckit-bug-fix slug=dup-capture
/speckit-bug-test slug=dup-capture
```

Os relatórios ficam em `.specify/bugs/<slug>/`. Só o veredito `verified` fecha o defeito. Se a correção mudar comportamento esperado, abra uma feature nova (flow-forward).

## 9. Regras

- Spec não aprovada → nenhum código.
- Divergência entre código e spec é bug, de um ou de outro; o `converge` aponta, a pessoa decide.
- Checklists são aprovados por pessoas, nunca pelo agente.
- Decisão que afeta mais de um repositório → ADR neste repositório.
- Decisão local de um serviço → ADR no repositório do serviço, referenciada no `plan.md`.
- Ajuste de template para um repositório → `.specify/templates/overrides/`; para todos → nova versão do preset.

## 10. Exemplo de critério de aceite

```gherkin
Cenário: requisição repetida com a mesma chave de idempotência
  Dado uma cobrança Pix criada com Idempotency-Key "abc-123" e valor 1500 BRL centavos
  Quando o cliente reenvia a mesma requisição com a mesma chave e o mesmo corpo
  Então a resposta é idêntica à original
  E existe apenas um evento PaymentInitiated no stream

Cenário: mesma chave com corpo diferente
  Dado uma cobrança criada com Idempotency-Key "abc-123"
  Quando o cliente envia a mesma chave com valor 2000
  Então a resposta é 422 com código "IDEMPOTENCY_KEY_REUSED"

Cenário: captura e cancelamento concorrentes
  Dado um pagamento AUTHORIZED na versão 3 do stream
  Quando captura e cancelamento são processados ao mesmo tempo
  Então apenas um append na versão 4 é aceito
  E o outro comando é reavaliado sobre o novo estado e rejeitado como transição inválida
```

## 11. Repositórios de plataforma e blocos de fase

Os repositórios `platform/*` também usam o Spec Kit. Como o preset `payin-base` só existe a partir da F3 (golden path), o processo de plataforma muda nos pontos abaixo ([ADR-0039](adr/0039-roadmap-condensado-e-sdd-por-bloco.md)):

| Ponto | Serviços | Plataforma (F0 a F3) |
|---|---|---|
| Constituição | Base do preset + específicos do serviço | Constituição de infraestrutura escrita no `/speckit-constitution`: tudo como código, recriável sem passos manuais, nenhum segredo no Git, versões fixadas no código ([ADR-0036](adr/0036-politica-de-versoes.md)), endereços e nomes das [convenções](conventions.md) |
| Spec | Comportamento, sem tecnologia | **Capacidades** e critérios verificáveis por comando (ex.: "uma pessoa do grupo `payin-devs` entra no GitLab pelo SSO sem senha local"). Ferramentas aparecem só quando a ADR já as decidiu e a spec precisa citá-las para ser verificável |
| Plano | Decisões locais do serviço | Ferramentas e versões das ADRs; nenhuma escolha nova de ferramenta (essa exige ADR aqui) |
| Checklist | Foco em pagamentos | Foco em operação: recriação do zero, idempotência dos scripts, segredos, portas, consumo de memória |
| Revisões | Spec e plano em revisões separadas (passos 3 e 5) | **Um portão por bloco:** spec, clarify (perguntas no chat), plano, checklist de operação, tarefas e analyze num único PR, aprovado de uma vez. Depois, implement e converge até `Converged` e o PR de implementação |

Depois da F3, os repositórios de plataforma aplicam o preset e mantêm a constituição de infraestrutura como acréscimo.

**Um bloco = uma feature.** Cada issue de bloco ([ADR-0039](adr/0039-roadmap-condensado-e-sdd-por-bloco.md)) vira uma pasta `specs/NNN-*` no repositório indicado na issue, e as partes do bloco viram tarefas do `tasks.md`. As versões dos componentes novos são fixadas no plano do bloco. Os critérios de saída da issue entram como critérios de aceite da spec, e os comandos de verificação entram no `quickstart.md`. Etapas sem repositório (como instalar o WSL) registram as evidências na própria issue.

**Revisões humanas.** Neste laboratório há uma única pessoa revisora: o usuário. A revisão do portão único e a marcação dos checklists continuam obrigatórias, e o agente não as faz por conta própria, salvo instrução explícita do usuário.
