# Roadmap

Cada fase só começa quando a anterior cumpre seu **critério de pronto**. Toda fase é especificada em SDD (spec → plano → tarefas) no repositório onde será implementada.

**Estrutura condensada** ([ADR-0039](adr/0039-roadmap-condensado-e-sdd-por-bloco.md)): três fases de infraestrutura antes do domínio. O que não bloqueia o primeiro serviço entra na F4, como pré-requisito da feature que o usa. ADRs anteriores citam a numeração antiga; a correspondência está na ADR-0039.

**Execução por blocos** ([ADR-0035](adr/0035-bootstrap-e-acompanhamento-de-etapas.md), [ADR-0039](adr/0039-roadmap-condensado-e-sdd-por-bloco.md)): cada fase é um milestone e cada bloco, uma issue e uma feature do Spec Kit. Nas fases de plataforma, spec, plano, checklist e tarefas são revisados num único PR. O progresso fica nas [issues e milestones](https://github.com/diogenesjcs/payin-architecture/milestones) deste repositório, e o protocolo de sessão está no [AGENTS.md](../AGENTS.md). Versões são fixadas no plano do bloco que introduz cada componente ([ADR-0036](adr/0036-politica-de-versoes.md)).

```mermaid
flowchart LR
    F0["F0<br/>Estação"] --> F1["F1<br/>Plataforma"] --> F2["F2<br/>Dados e telemetria"] --> F3["F3<br/>Golden path"] --> F4["F4<br/>Domínio pay-in"] --> F5["F5<br/>Evoluções"]
```

## F0 — Estação de trabalho
**Repositório:** `payin-infra` no GitHub (fica no GitHub, [ADR-0039](adr/0039-roadmap-condensado-e-sdd-por-bloco.md))

- Distro Ubuntu 24.04 no WSL2; `.wslconfig` com 24 GB e swap.
- Ferramentas versionadas em `mise.toml` (ADR-0036): kind, kubectl, helm, k9s, task, OpenTofu, mkcert, JDK 25, Go, Gradle, k6, cliente do cofre, `gh` e `glab`.
- SDD: Python 3.11+, `uv`, Spec Kit (`specify-cli` v1.5.1) e Claude Code (ADR-0034).
- `task doctor`: valida versões (inclusive `specify version`), memória disponível, portas livres e acesso ao Docker.

**Pronto quando:** `task doctor` passa em uma máquina limpa seguindo só o README.

| Etapa | Entrega | Depende do usuário |
|---|---|---|
| F0.1 | Distro Ubuntu 24.04 no WSL2, `.wslconfig` com 24 GB e swap, integração com o Docker Desktop | Aprovação (reinicia WSL e Docker Desktop); criar o usuário Linux |
| F0.2 | Ferramentas de SDD no WSL, repositório `payin-infra` com Spec Kit, constituição de infraestrutura e `AGENTS.md` | Aprovação para criar o repositório; `gh auth login` dentro do WSL |
| F0.3 | `mise.toml` com as ferramentas fixadas; `Taskfile.yml` com `task tools` | — |
| F0.4 | `task doctor` e validação numa distro temporária limpa | Aprovação para criar e remover a distro temporária |

## F1 — Plataforma
**Repositórios:** `payin-infra` (GitHub), `platform/gitops` (GitLab) · ADRs 0003–0011, 0013, 0028, 0037, 0039

- Borda do host com Traefik: TLS do plano corporativo e repasse por SNI ao kind (ADR-0037); CA local e certificados para `*.localtest.me`.
- Compose: GitLab CE (registry e packages, tuning de memória), Keycloak, OpenBao (unseal automatizado), Mailpit.
- OpenTofu: realms, clients e grupos no Keycloak; grupos, projetos e proteções no GitLab; engines e políticas no OpenBao. SSO do GitLab pelo Keycloak.
- kind (1 CP + 2 workers), reescrita de DNS interna, confiança na CA.
- Argo CD (SSO) com app of apps; Envoy Gateway, cert-manager (`ClusterIssuer` da CA local), External Secrets ligado ao OpenBao; GitLab Runner (executor Kubernetes); namespaces `payin-dev` e `payin-hml` com quotas e NetworkPolicies *default deny*.

**Pronto quando:** login único no GitLab pelo Keycloak; `task down && task up` recria o plano corporativo e o cluster sem passos manuais, com o cluster em < 15 min e todas as apps *Healthy/Synced* no Argo CD.

| Bloco | Entrega | Depende do usuário |
|---|---|---|
| F1.1 | Segredos locais, CA local, Traefik com Mailpit e painel; repasse por SNI (feature `002-corp-edge`) | Confiar na CA local no Windows (aprovação) |
| F1.2 | Plano corporativo: GitLab, Keycloak com banco próprio, OpenBao; OpenTofu dos três; SSO do GitLab | — |
| F1.3 | Cluster base e GitOps; repositório `platform/gitops` no GitLab com push mirror; recriação do zero e fechamento da fase | Aprovar a criação do `payin-gitops` (espelho por deploy key, sem token), a atualização do WSL e o `down:purge` |

## F2 — Dados e telemetria
**Repositório:** `platform/gitops` · ADRs 0014–0017, 0019

- CloudNativePG (cluster por ambiente), Strimzi (Kafka KRaft), Apicurio Registry, Valkey.
- Tópicos, usuários e bancos declarados como código; credenciais via External Secrets.
- SigNoz (Helm), OTel Collector *agent* e *gateway* com redação de dados sensíveis; métricas de cluster, Postgres e Kafka; notificações no Mailpit.

**Pronto quando:** produção e consumo Avro validados contra o registry; um banco de serviço criado por código com credencial vinda do OpenBao; logs e traces de um pod de teste pesquisáveis no SigNoz; alerta de teste chega ao e-mail local.

| Bloco | Entrega | Depende do usuário |
|---|---|---|
| F2.1 ([#20](https://github.com/diogenesjcs/payin-architecture/issues/20)) | Dados: CloudNativePG, Strimzi com Apicurio, Valkey; bancos, tópicos e usuários por código; credenciais do OpenBao (feature `005-*`) | — |
| F2.2 ([#21](https://github.com/diogenesjcs/payin-architecture/issues/21)) | Telemetria: SigNoz, OTel Collector *agent* e *gateway* com redação, alertas no Mailpit; recriação do zero e fechamento da fase (feature `006-*`) | Login no SigNoz pelo navegador; aprovar o `down:purge` |

## F3 — Golden path
**Repositórios:** `platform/ci-templates`, `platform/charts`, `platform/speckit-payin`, `libs/kotlin-commons`, `hello-kotlin` · ADRs 0020, 0023, 0024, 0027, 0029, 0034

- Preset `payin-base` do Spec Kit v1.0.0: constituição base, seções obrigatórias de spec e plano, foco de checklist em pagamentos.
- Templates de CI (`spec-check`, lint, testes, build Jib, scan, SBOM, bump gitops, smoke); os jobs de Sonar e Pact ficam prontos para ligar quando os servidores subirem (F4).
- Chart `service-base`; `kotlin-commons` v0.1 publicada no Package Registry.
- `hello-kotlin` inicializado com Spec Kit e preset; primeira feature passa por todos os portões até `Converged`; do MR ao hml usando só os templates, com OAuth2 e OTel.

**Pronto quando:** um serviço novo vai do `git init` ao hml em < 30 min reutilizando só templates, chart base, lib e preset; o `spec-check` reprova um MR sem spec, com ambiguidade aberta ou com checklist não aprovado.

| Bloco | Entrega | Depende do usuário |
|---|---|---|
| F3.1 ([#22](https://github.com/diogenesjcs/payin-architecture/issues/22)) | Runner de integração, templates de CI, chart `service-base` e preset (feature `007-golden-path-platform`) | — |
| F3.2 ([#23](https://github.com/diogenesjcs/payin-architecture/issues/23)) | `kotlin-commons`, `task service:new` e `hello-kotlin` até o hml; fechamento da fase (feature `008-golden-path-service`) | Aprovar a criação dos cinco espelhos públicos no GitHub |

## F4 — Domínio pay-in
**Repositórios:** `services/*`, `contracts/*` · ADRs 0015, 0016, 0020–0022, 0032, 0033

| # | Feature | Serviço(s) | Destaques |
|---|---|---|---|
| — | *Cada feature abaixo é uma pasta `specs/NNN-*` no repositório do serviço, seguindo o [processo SDD](sdd-process.md)* | | |
| 4.0 | Event store e Decider | kotlin-commons | Append com versão esperada, leitura de stream, subscriptions com visibilidade por transação, checkpoints, upcasters; testes de concorrência |
| 4.1 | Cobrança Pix com idempotência | orchestrator | Agregado com event sourcing (decide/evolve), `Idempotency-Key`, reidratação por id |
| 4.2 | Simulador de PSP e recepção de webhooks | simulator, gateway | HMAC, deduplicação, falhas injetáveis |
| 4.3 | Subscriptions: publicação de integração e projeções | orchestrator, gateway | Event store como outbox, eventos de integração Avro, `payment_summary`, `business_metrics` e primeiro mapa de fluxo no Grafana, trace ponta a ponta |
| 4.4 | Cartão: autorização, captura e estorno parcial | orchestrator, gateway | Invariantes com property testing |
| 4.5 | Roteamento e fallback entre adquirentes | orchestrator | Circuit breaker, timeout budget, consulta de status |
| 4.6 | Expiração de cobranças Pix | orchestrator | Jobs agendados idempotentes |
| 4.7 | Conciliação diária | reconciliation, orchestrator | Streaming do S3 contra a projeção `ledger`; `SettlementConfirmed` e divergências gravadas no stream |
| 4.7b | Ledger em partidas dobradas | orchestrator | Projeção `ledger` com invariantes (débitos = créditos) |
| 4.8 | Webhooks para clientes (merchants) | orchestrator | Retentativas com backoff, assinatura, DLQ |
| 4.9 | Visão de negócio e SLOs | todos | Painéis completos (mapa, funil, KPIs, saúde dos dados), métricas OTel do catálogo, alertas de negócio e burn rate no SigNoz, teste projeção × ledger × OTel |
| 4.10 | Evolução de eventos e rebuild | orchestrator | Upcasting de evento v1→v2, rebuild blue/green de projeção, consulta temporal |
| 4.11 | Dados pessoais e crypto-shredding | orchestrator | Cofre de PII com chave por titular (transit), exclusão por destruição de chave |

**Itens adiados da infraestrutura** ([ADR-0039](adr/0039-roadmap-condensado-e-sdd-por-bloco.md)), entregues como pré-requisito de uma feature:

| Item | Antes da feature |
|---|---|
| `hello-go` e template de CI Go (ko) | 4.2 (simulador, primeiro serviço Go) |
| Grafana OSS da visão de negócio (ADR-0033) | 4.3 |
| LocalStack, com validação de licença (plano B SeaweedFS) (ADR-0018) | 4.7 |
| SonarQube CE, Pact Broker e `can-i-deploy` (ADRs 0024, 0026) | 4.4 (primeiro contrato entre serviços) |
| k6-operator e cenários; scripts de caos; failover e restore do PostgreSQL (ADRs 0014, 0025) | Critério de pronto da F4 |

**Pronto quando:** cenários de carga e caos em hml terminam com zero cobranças duplicadas, zero eventos perdidos, projeções reconstruídas idênticas às originais, conciliação sem divergências não explicadas e totais dos painéis de negócio idênticos ao ledger.

## F5 — Evoluções (backlog)

- Spike com banco de eventos dedicado (KurrentDB) comparando com o event store em PostgreSQL (ADR-0032).
- Service mesh (reavaliar ADR-0030).
- Assinatura de imagens (cosign) e política de admissão (verificação de assinatura).
- Credenciais dinâmicas de banco via cofre.
- Bot de atualização de dependências (Renovate), inclusive versão do Spec Kit e do preset.
- Visualização por eBPF como complemento à observabilidade.
- SDD: avaliar workflows do Spec Kit com revisão automatizada e o modelo de specs vivas (living spec / OpenSpec) para evolução dos serviços (ADR-0034).
- Torre de controle própria: app web que anima o modelo C4 com eventos ao vivo (alternativa ao mapa do Grafana, ADR-0033).
- Ambiente `payin-prd` simulado com aprovação por grupo distinto.

## Orçamento de recursos

Estimativas para planejamento; valores reais medidos e registrados ao fim de cada fase.

| Componente | Perfil `core` | Perfil `full` |
|---|---|---|
| GitLab CE | 4,5 GB | 4,5 GB |
| Keycloak + OpenBao + Mailpit | 1,3 GB | 1,3 GB |
| Nós do kind + base (Argo, gateway, cert-manager, ESO) | 2,5 GB | 2,5 GB |
| Postgres (dev / dev+hml com réplica) | 0,6 GB | 1,5 GB |
| Kafka (1 broker / 3 brokers) + Apicurio | 1,8 GB | 4,5 GB |
| Valkey + LocalStack | 0,6 GB | 0,6 GB |
| SigNoz (ClickHouse, query, collector) + OTel | 3,5 GB | 4 GB |
| Grafana (visão de negócio) | 0,3 GB | 0,3 GB |
| Serviços (dev / dev+hml) | 1,5 GB | 3 GB |
| Jobs de CI (pico) | 2 GB | 3 GB |
| SonarQube + Pact Broker | — | 2,8 GB |
| k6 (durante testes) | — | 1 GB |
| **Total estimado** | **~18,5 GB** | **~29,5 GB** |

### Valores medidos

| Fase | Data | Memória em uso | Disco | Recriação do zero | Observações |
|---|---|---|---|---|---|
| F0 | 2026-12-21 | Nenhum serviço residente; 23,5 GiB visíveis no WSL | 2,0 GB (ferramentas) | 46 s (distro limpa até `task doctor`) | [F0.3](https://github.com/diogenesjcs/payin-architecture/issues/3), [F0.4](https://github.com/diogenesjcs/payin-architecture/issues/4) |
| F1 | 2026-12-22 | 6,5 GiB (memória anônima dos cgroups): plano corporativo 3,6 GiB (GitLab 2,8), cluster 3,0 GiB (control-plane 1,7, workers 0,7 + 0,6) | ~12 GB no Docker (imagens 5,9 GB, volumes 6,2 GB) | Tudo do zero (`down:purge` → `up:corp`, `vault:init`, `tofu:apply`, `github:mirror`, `cluster:up`): 531 s. Só o cluster (`cluster:recreate`): 292 s. `task down && task up`: 133 s | [F1.1](https://github.com/diogenesjcs/payin-architecture/issues/6), [F1.2](https://github.com/diogenesjcs/payin-architecture/issues/18), [F1.3](https://github.com/diogenesjcs/payin-architecture/issues/19). Exige WSL 3.x (kernel 6.x, cgroup v2): no 2.2 o kindnet não aplica NetworkPolicy |
| F2.1 | 2026-12-22 | 10,6 GiB: plano corporativo 3,5 GiB, cluster 7,1 GiB (control-plane 1,8, workers 3,2 + 2,2) com PostgreSQL, Kafka (1 + 3 nós), Apicurio e Valkey em dev e hml | ~26 GB no Docker (imagens 6,8 GB, volumes 13,8 GB, cache de build 5,3 GB) | Só o cluster (`cluster:recreate`): 718 s e 679 s. Correção (F2.2): a maior espera isolada não era o download de imagens, e sim o primeiro *checkpoint* do PostgreSQL (209 s), já corrigido | [F2.1](https://github.com/diogenesjcs/payin-architecture/issues/20). Parcial da F2; a medição da fase fecha na F2.2 |
| F2.2 | 2026-12-22 | 12,2 GiB: plano corporativo 3,3 GiB, cluster 8,9 GiB (control-plane 2,1, workers 3,7 + 3,1), com SigNoz, ClickHouse e OTel Collector | ~34 GB no Docker (imagens 8,0 GB, volumes 19,8 GB, cache de build 5,9 GB) | Só o cluster (`cluster:recreate`): cerca de 770 s e 729 s. A subida do zero (`down:purge`) foi dispensada nesta fase | [F2.2](https://github.com/diogenesjcs/payin-architecture/issues/21). O WSL retém cache e aperta uma máquina de 32 GB durante a recriação |
| F3 | 2026-12-22 | 14,1 GiB em repouso, com `hello-kotlin` em dev e hml; pico de 17,6 GiB com até 7 jobs de CI (medido com `free` no WSL, que conta mais que a memória anônima das linhas acima) | ~47 GB no Docker (imagens 8,1 GB, volumes 32,6 GB, cache de build 5,9 GB) | Não medida: os projetos novos ainda não têm espelho no GitHub, e o `down:purge` os apagaria | Serviço novo do `git init` ao hml em 613 s. [F3.1](https://github.com/diogenesjcs/payin-architecture/issues/22), [F3.2](https://github.com/diogenesjcs/payin-architecture/issues/23) |

O perfil `full` excede os 24 GB do WSL se tudo rodar ao mesmo tempo: SonarQube e k6 rodam em janelas diferentes, e o hml só sobe quando for usado. **Gatilho:** se o uso medido no `core` passar de 20 GB, aplicar as alternativas leves registradas nas ADRs (k3d no lugar de kind; retenção menor no SigNoz).
