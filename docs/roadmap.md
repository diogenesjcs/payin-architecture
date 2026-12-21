# Roadmap

Cada fase só começa quando a anterior cumpre seu **critério de pronto**. Toda fase é especificada em SDD (spec → plano → tarefas) no repositório onde será implementada.

**Execução em etapas** ([ADR-0035](adr/0035-bootstrap-e-acompanhamento-de-etapas.md)): cada fase é um milestone e cada etapa, do tamanho de uma sessão, é uma issue com pré-requisitos, verificação e critério de saída. O progresso fica no tracker ([milestones](https://github.com/diogenesjcs/payin-architecture/milestones) até a etapa F1.8; depois, no GitLab), e o protocolo de sessão está no [AGENTS.md](../AGENTS.md). As etapas de F0 e F1 já estão criadas; as das demais fases são criadas pela etapa `Fn.0` de cada uma, que também fixa as versões ([ADR-0036](adr/0036-politica-de-versoes.md)).

```mermaid
flowchart LR
    F0["F0<br/>Estação"] --> F1["F1<br/>Plano corporativo"] --> F2["F2<br/>Cluster e GitOps"] --> F3["F3<br/>Dados"] --> F4["F4<br/>Observabilidade"] --> F5["F5<br/>Golden path"] --> F6["F6<br/>Qualidade"] --> F7["F7<br/>Domínio pay-in"] --> F8["F8<br/>Evoluções"]
```

## F0 — Estação de trabalho
**Repositório:** `payin-infra` no GitHub (vira `platform/infra` na etapa F1.8)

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

## F1 — Plano corporativo
**Repositório:** `payin-infra` (GitHub até a F1.8) · ADRs 0003, 0005, 0010, 0011, 0013, 0028, 0035, 0037

- Borda do host com Traefik: TLS do plano corporativo e repasse por SNI ao kind (ADR-0037).
- Compose: GitLab CE (registry e packages habilitados, tuning de memória), Keycloak, OpenBao (unseal automatizado), Mailpit.
- CA local e certificados para `*.localtest.me`.
- OpenTofu: realms/clients/grupos no Keycloak; grupos/projetos/proteções/mirrors no GitLab; políticas no OpenBao.
- SSO do GitLab via Keycloak.

- Migração para o GitLab: `payin-architecture` e `payin-infra` importados com issues e milestones; push mirror para o GitHub; estado do OpenTofu no GitLab (ADR-0035).

**Pronto quando:** login único no GitLab via Keycloak; `task down && task up:corp` recria tudo sem passos manuais; mirror para o GitHub funcionando.

| Etapa | Entrega | Depende do usuário |
|---|---|---|
| F1.0 | Versões fixadas dos componentes da fase; decisões abertas confirmadas | — |
| F1.1 | `task secrets:init`, CA local, Traefik com Mailpit como primeiro destino | Confiar na CA local no Windows (aprovação) |
| F1.2 | GitLab CE com registry, packages, SSH e tuning de memória | — |
| F1.3 | Keycloak com banco próprio | — |
| F1.4 | OpenBao com unseal automatizado | — |
| F1.5 | OpenTofu do Keycloak: realms `corp` e `payin`, grupos, clients das ferramentas | — |
| F1.6a | SSO do GitLab pelo Keycloak | — |
| F1.6b | OpenTofu do GitLab: grupos, projetos e proteções | — |
| F1.7 | OpenTofu do OpenBao: engines, políticas e login OIDC | — |
| F1.8a | Importação no GitLab e push mirror para o GitHub | Token do GitHub para o mirror; aprovação para ligar o mirror |
| F1.8b | Estado do OpenTofu no GitLab; tracker e remotes trocados | Aprovação para desativar issues no GitHub |
| F1.9 | Recriação do zero sem passos manuais; memória medida; fase fechada | — |

## F2 — Cluster base e GitOps
**Repositórios:** `platform/infra`, `platform/gitops` · ADRs 0004, 0006, 0007, 0008, 0009, 0010, 0013

- kind (1 CP + 2 workers), reescrita de DNS interna, confiança na CA.
- Argo CD (SSO) com app of apps; tudo a seguir instalado por GitOps.
- Envoy Gateway, cert-manager (`ClusterIssuer` da CA local), External Secrets ligado ao OpenBao.
- GitLab Runner (executor Kubernetes) registrado via OpenTofu.
- Namespaces `payin-dev` e `payin-hml` com quotas e NetworkPolicies *default deny*.

**Pronto quando:** recriar o cluster do zero leva < 15 min e termina com todas as apps *Healthy/Synced* no Argo CD.

## F3 — Dados e mensageria
**Repositório:** `platform/gitops` · ADRs 0014–0018

- CloudNativePG (cluster por ambiente, backup para S3), Strimzi (Kafka KRaft), Apicurio Registry, Valkey, LocalStack (validação de licença; plano B SeaweedFS).
- Tópicos, usuários e bancos declarados como código; credenciais via External Secrets.

**Pronto quando:** failover do Postgres demonstrado sem perda de transações confirmadas; restore de backup testado; produção e consumo Avro validados contra o registry.

## F4 — Observabilidade
**Repositório:** `platform/gitops` · ADR 0019

- SigNoz (Helm), OTel Collector *agent* (DaemonSet) e *gateway* com redação de dados sensíveis e tail sampling.
- Métricas de cluster, Postgres, Kafka, Keycloak e GitLab.
- SSO, painéis e alertas versionados; notificações no Mailpit.
- Grafana OSS (ADR-0033): SSO pelo Keycloak, fonte PostgreSQL somente leitura, painéis carregados do Git por ConfigMap, anotações de sync do Argo CD.

**Pronto quando:** logs de qualquer pod pesquisáveis; um serviço de teste instrumentado aparece no mapa de serviços com trace → logs correlacionados; alerta de teste chega ao e-mail local; um painel de exemplo no Grafana é provisionado a partir do Git e mostra a anotação de um deploy.

## F5 — Golden path
**Repositórios:** `platform/ci-templates`, `platform/charts`, `platform/speckit-payin`, `libs/kotlin-commons`, serviços *hello* · ADRs 0020, 0022–0024, 0027, 0029, 0034

- Preset `payin-base` do Spec Kit v1.0.0: constituição base, seções obrigatórias de spec e plano, foco de checklist em pagamentos.
- Templates de CI (`spec-check`, lint, testes, Sonar, build Jib/ko, scan, SBOM, bump gitops, smoke).
- Chart `service-base`.
- `kotlin-commons` v0.1 publicada no Package Registry.
- `hello-kotlin` e `hello-go`: inicializados com Spec Kit e preset; primeira feature passa por todos os portões até `Converged`; do MR ao hml usando apenas os templates, com OAuth2 e OTel.

**Pronto quando:** um serviço novo vai do `git init` ao hml em < 30 min reutilizando só templates, chart base, lib e preset; o `spec-check` reprova um MR sem spec, com ambiguidade aberta ou com checklist não aprovado.

## F6 — Qualidade contínua
**Repositórios:** `platform/infra`, `quality/load-tests` · ADRs 0024–0026

- SonarQube CE e Pact Broker (perfil `full`); `can-i-deploy` no pipeline.
- k6-operator; cenários smoke/load/stress/spike com thresholds; métricas no SigNoz.
- Scripts de caos (pods, primário do banco, broker Kafka, latência no simulador).

**Pronto quando:** pipeline reprova automaticamente um hello com regressão de latência injetada, quebra de contrato ou CVE crítica.

## F7 — Domínio pay-in
**Repositórios:** `services/*`, `contracts/*` · ADRs 0015, 0016, 0020–0022, 0032, 0033

| # | Feature | Serviço(s) | Destaques |
|---|---|---|---|
| — | *Cada feature abaixo é uma pasta `specs/NNN-*` no repositório do serviço, seguindo o [processo SDD](sdd-process.md)* | | |
| 7.0 | Event store e Decider | kotlin-commons | Append com versão esperada, leitura de stream, subscriptions com visibilidade por transação, checkpoints, upcasters; testes de concorrência |
| 7.1 | Cobrança Pix com idempotência | orchestrator | Agregado com event sourcing (decide/evolve), `Idempotency-Key`, reidratação por id |
| 7.2 | Simulador de PSP e recepção de webhooks | simulator, gateway | HMAC, deduplicação, falhas injetáveis |
| 7.3 | Subscriptions: publicação de integração e projeções | orchestrator, gateway | Event store como outbox, eventos de integração Avro, `payment_summary`, `business_metrics` e primeiro mapa de fluxo no Grafana, trace ponta a ponta |
| 7.4 | Cartão: autorização, captura e estorno parcial | orchestrator, gateway | Invariantes com property testing |
| 7.5 | Roteamento e fallback entre adquirentes | orchestrator | Circuit breaker, timeout budget, consulta de status |
| 7.6 | Expiração de cobranças Pix | orchestrator | Jobs agendados idempotentes |
| 7.7 | Conciliação diária | reconciliation, orchestrator | Streaming do S3 contra a projeção `ledger`; `SettlementConfirmed` e divergências gravadas no stream |
| 7.7b | Ledger em partidas dobradas | orchestrator | Projeção `ledger` com invariantes (débitos = créditos) |
| 7.8 | Webhooks para clientes (merchants) | orchestrator | Retentativas com backoff, assinatura, DLQ |
| 7.9 | Visão de negócio e SLOs | todos | Painéis completos (mapa, funil, KPIs, saúde dos dados), métricas OTel do catálogo, alertas de negócio e burn rate no SigNoz, teste projeção × ledger × OTel |
| 7.10 | Evolução de eventos e rebuild | orchestrator | Upcasting de evento v1→v2, rebuild blue/green de projeção, consulta temporal |
| 7.11 | Dados pessoais e crypto-shredding | orchestrator | Cofre de PII com chave por titular (transit), exclusão por destruição de chave |

**Pronto quando:** cenários de carga e caos em hml terminam com zero cobranças duplicadas, zero eventos perdidos, projeções reconstruídas idênticas às originais, conciliação sem divergências não explicadas e totais dos painéis de negócio idênticos ao ledger.

## F8 — Evoluções (backlog)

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

O perfil `full` excede os 24 GB do WSL se tudo rodar ao mesmo tempo: SonarQube e k6 rodam em janelas diferentes, e o hml só sobe quando for usado. **Gatilho:** se o uso medido no `core` passar de 20 GB, aplicar as alternativas leves registradas nas ADRs (k3d no lugar de kind; retenção menor no SigNoz).
