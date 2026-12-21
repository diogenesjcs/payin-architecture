# ADR-0039: Roadmap condensado, SDD por bloco na infraestrutura e GitHub como casa da arquitetura e da infra

- **Status:** Aceita
- **Data:** 2026-12-21
- **Substitui em parte:** [ADR-0035](0035-bootstrap-e-acompanhamento-de-etapas.md) (migração para o GitLab e granularidade das etapas), [ADR-0034](0034-sdd-com-github-spec-kit.md) (portões nos repositórios de plataforma)
- **Relacionadas:** ADR-0005, ADR-0028, ADR-0034, ADR-0035, ADR-0036

## Contexto e problema

O roadmap original tem seis fases de infraestrutura (F1 a F6) antes do primeiro serviço de domínio. A F1 sozinha tem 12 etapas, e cada etapa vira uma feature do Spec Kit com três PRs de revisão (spec, plano, checklist e tarefas). Medido na prática: a F0 e a entrada da F1 levaram um dia inteiro, e a primeira etapa da F1 (segredos, CA e borda) precisou de três rodadas de revisão antes de qualquer código.

Nesse ritmo, os serviços de pagamento, que são o objetivo do laboratório, começariam depois de dezenas de etapas de infraestrutura. Parte desse escopo, porém, não bloqueia o primeiro serviço: a migração dos repositórios para o GitLab, as demonstrações de failover, o Grafana, o segundo serviço *hello*, SonarQube, Pact, k6 e caos.

## Direcionadores

- Chegar aos serviços de domínio cedo, mantendo a fidelidade corporativa do que for construído.
- Cerimônia proporcional ao risco: a infraestrutura local é descartável; os serviços de pagamento não.
- Nada é descartado: o que sai do caminho crítico entra quando uma feature de domínio precisar.
- Continuar com SDD na infraestrutura, mas sem um ciclo completo por etapa pequena.

## Opções consideradas

1. **Três fases de infraestrutura, SDD por bloco com um portão e sem migração para o GitLab**
2. Duas fases de infraestrutura (plataforma com dados; telemetria com golden path)
3. Manter as seis fases e só cortar escopo
4. Infraestrutura sem Spec Kit (issue, PR e verificação); Spec Kit só no golden path e nos serviços

## Decisão

**Escolhida: opção 1.**

### Fases

| Nova | Conteúdo | Vem de |
|---|---|---|
| **F0** Estação | Sem mudança (concluída) | F0 |
| **F1** Plataforma | Borda e CA; GitLab, Keycloak e OpenBao no compose, com SSO e OpenTofu; kind, Argo CD, Envoy Gateway, cert-manager, External Secrets, GitLab Runner e namespaces | F1 e F2 |
| **F2** Dados e telemetria | CloudNativePG, Strimzi com Apicurio, Valkey; SigNoz com OTel Collector | F3 e F4, enxutas |
| **F3** Golden path | Preset `payin-base`, templates de CI, chart `service-base`, `kotlin-commons`, `hello-kotlin` até o hml | F5, enxuta |
| **F4** Domínio pay-in | Features de domínio, com os itens adiados entrando como pré-requisito de quem os usa | F7 e o adiado |
| **F5** Evoluções | Backlog | F8 |

**Referências antigas.** ADRs aceitas citam a numeração anterior. Leia-as com esta tabela:

| Antes | Agora |
|---|---|
| F1, F2 | F1 |
| F3, F4 | F2 (ou F4, para os itens adiados abaixo) |
| F5 | F3 |
| F6 | F3 e F4 (ver itens adiados) |
| F7 | F4 |
| F8 | F5 |

### Itens adiados

| Item | Entra em |
|---|---|
| Grafana da visão de negócio (ADR-0033) | Feature 4.3, a primeira com projeções de negócio |
| LocalStack (ADR-0018) | Feature 4.7, conciliação |
| `hello-go` | Primeiro serviço Go (simulador, feature 4.2) |
| SonarQube, Pact Broker e `can-i-deploy` | Golden path da F3 recebe os jobs; os servidores sobem antes da feature 4.4, o primeiro contrato entre serviços |
| k6-operator, cenários de carga e caos; demos de failover e restore do PostgreSQL | Features da F4 antes do critério de pronto, que continua exigindo carga e caos |

### Repositórios e tracker

- `payin-architecture` e `payin-infra` **ficam no GitHub** como fonte da verdade, e o tracker continua nas issues e milestones de `payin-architecture`. Não há importação nem inversão de espelhamento (antigas etapas F1.8a e F1.8b).
- O GitLab hospeda os repositórios que precisam de CI ou de GitOps (`platform/gitops`, `platform/ci-templates`, `platform/charts`, `platform/speckit-payin`, `contracts/*`, `libs/*`, `services/*`, `quality/*`), com push mirror para o GitHub, como na ADR-0005.
- O estado do OpenTofu continua local e criptografado, fora do Git, em `~/.payin/tofu/` (convenções §5).

### SDD nos repositórios de plataforma (F1 a F3)

| Antes (ADR-0034, ADR-0035) | Agora |
|---|---|
| Uma etapa pequena = uma feature | Um **bloco** (um conjunto que se entrega junto, como "plano corporativo" ou "cluster base") = uma feature |
| Três revisões: spec, plano, checklist e tarefas | **Um portão**: specify, clarify (perguntas no chat), plan, checklist de operação, tasks e analyze num único PR, revisado e aprovado de uma vez |
| Implementação e converge | Sem mudança: implement, converge até `Converged`, PR de implementação |
| Issue `Fn.0` de entrada em cada fase | Sem issue de entrada: as versões são fixadas no plano do bloco que introduz cada componente (ADR-0036, regra 1) |
| Issue por etapa | Issue por bloco; as etapas viram tarefas do `tasks.md` |

Os serviços de domínio (F4) mantêm o processo completo da ADR-0034, com as revisões separadas de spec e plano.

### Blocos da F1

| Issue | Bloco | Feature |
|---|---|---|
| F1.1 | Segredos, CA e borda do host | `002-corp-edge` (já especificada e planejada) |
| F1.2 | Plano corporativo: GitLab, Keycloak, OpenBao, OpenTofu e SSO | `003-*` |
| F1.3 | Cluster base e GitOps, recriação do zero e fechamento da fase | `004-*` |

## Consequências

- ✅ O primeiro serviço de domínio fica a três fases de infraestrutura, com cerca de oito blocos no total, em vez de dezenas de etapas.
- ✅ Um PR de revisão por bloco de infraestrutura, em vez de três por etapa.
- ✅ O tracker continua acessível sem o ambiente local ligado (o GitHub não depende do GitLab estar no ar).
- ⚠️ Blocos maiores: uma sessão pode não fechar um bloco. O protocolo de *Ponto de parada* cobre isso.
- ⚠️ `payin-architecture` e `payin-infra` não exercitam o importador do GitLab nem o espelhamento invertido. O push mirror continua exercitado pelos repositórios do GitLab.
- ⚠️ Exceção permanente à ADR-0005 para os dois repositórios de bootstrap: a fonte da verdade é o GitHub.
- ⚠️ A F4 fica mais longa, porque recebe os itens adiados como pré-requisitos das features.
- 🔁 Revisitar se um bloco de infraestrutura passar de três sessões: dividir em dois blocos.

## Prós e contras das opções

### Três fases, SDD por bloco, sem migração
- ✅ Corta cerimônia e escopo sem perder nenhum componente.
- ✅ Mantém o Spec Kit em toda a plataforma, com revisão humana.
- ❌ Cada fase fica maior do que as anteriores.

### Duas fases
- ✅ Ainda menos fases.
- ❌ Fases grandes demais para fechar; dados sem telemetria dificultam o diagnóstico.

### Seis fases com escopo cortado
- ✅ Nenhuma mudança de estrutura.
- ❌ O custo principal, a cerimônia por etapa, continua.

### Infraestrutura sem Spec Kit
- ✅ O caminho mais rápido.
- ❌ Perde a prática de SDD justamente onde o processo ainda está sendo aprendido; menos material de portfólio.
