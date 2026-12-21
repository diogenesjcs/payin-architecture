# Payin Platform — Arquitetura

Laboratório de uma **plataforma de recebimentos (pay-in)**: Pix dinâmico, cartão (autorização, captura e estorno), webhooks de provedores e conciliação. Tudo roda **localmente**, mas com a fidelidade de um ambiente corporativo: SCM e CI/CD self-hosted, GitOps, identidade centralizada, gestão de segredos, observabilidade com OpenTelemetry, testes de contrato e de carga.

Este repositório reúne as **decisões arquiteturais** e o **plano de construção**. O código de cada serviço e da plataforma fica em repositórios próprios, que serão criados conforme o [roadmap](docs/roadmap.md).

> O projeto é desenvolvido com **Spec-Driven Development (SDD)**: cada mudança relevante nasce como especificação versionada (constituição → spec → plano → tarefas) antes de virar código, usando o **GitHub Spec Kit** com portões obrigatórios. Veja a [ADR-0034](docs/adr/0034-sdd-com-github-spec-kit.md) e o [processo](docs/sdd-process.md).

## Diagramas

Modelo C4 mantido como código em [LikeC4](c4/) e publicado como site interativo: **[diogenesjcs.github.io/payin-architecture](https://diogenesjcs.github.io/payin-architecture/)**.

[![Contexto do sistema](docs/images/c4/index.png)](https://diogenesjcs.github.io/payin-architecture/#/view/index/)

| Visão | Tipo |
|---|---|
| [Contexto do sistema](https://diogenesjcs.github.io/payin-architecture/#/view/index/) | C4 nível 1 |
| [Containers da Plataforma Pay-in](https://diogenesjcs.github.io/payin-architecture/#/view/payinContainers/) | C4 nível 2 |
| [Componentes do payment-orchestrator (event sourcing)](https://diogenesjcs.github.io/payin-architecture/#/view/orchestratorComponents/) | C4 nível 3 |
| [Plataforma de engenharia](https://diogenesjcs.github.io/payin-architecture/#/view/engineeringPlatform/) | C4 nível 2 |
| [Observabilidade](https://diogenesjcs.github.io/payin-architecture/#/view/observability/) | C4 nível 2 |
| [Visão de negócio](https://diogenesjcs.github.io/payin-architecture/#/view/businessInsights/) | C4 nível 2 |
| [Cobrança Pix (fluxo)](https://diogenesjcs.github.io/payin-architecture/#/view/pixChargeFlow/) | Dinâmica |
| [Cartão com fallback (fluxo)](https://diogenesjcs.github.io/payin-architecture/#/view/cardFallbackFlow/) | Dinâmica |
| [Escrita e leitura com event sourcing (fluxo)](https://diogenesjcs.github.io/payin-architecture/#/view/eventSourcingFlow/) | Dinâmica |
| [Do merge request ao ambiente (fluxo)](https://diogenesjcs.github.io/payin-architecture/#/view/deliveryFlow/) | Dinâmica |
| [Implantação local](https://diogenesjcs.github.io/payin-architecture/#/view/localEnvironment/) · [payin-dev e dados](https://diogenesjcs.github.io/payin-architecture/#/view/devNamespace/) | Implantação |

Para editar localmente: `npm install` e `npm run c4:dev` (pré-visualização com recarga automática). Para atualizar as imagens: `npm run c4:build && npm run c4:snapshots`.

## Por onde começar

| Documento | Conteúdo |
|---|---|
| [Modelo C4 (LikeC4)](c4/) | Fonte única dos diagramas: elementos, relacionamentos, visões e implantação |
| [Visão de arquitetura](docs/architecture/overview.md) | Objetivos, restrições, contexto, containers, fluxos principais e atributos de qualidade |
| [Registro de decisões (ADRs)](docs/adr/README.md) | Cada decisão com contexto, opções avaliadas, prós e contras e consequências |
| [Métricas de negócio](docs/business-metrics.md) | Catálogo de indicadores: definição exata, métrica de alerta, dimensões e alertas |
| [Roadmap](docs/roadmap.md) | Fases de construção, etapas, critérios de pronto e orçamento de recursos |
| [Acompanhamento](https://github.com/diogenesjcs/payin-architecture/milestones) | Milestones (fases) e issues (etapas): onde o trabalho está e o que vem a seguir |
| [Convenções](docs/conventions.md) | Endereços, portas, repositórios, namespaces, nomes de artefatos e segredos locais |
| [AGENTS.md](AGENTS.md) | Regras e protocolo de sessão para agentes de código |
| [Processo SDD](docs/sdd-process.md) | Passo a passo com GitHub Spec Kit: instalação, portões, preset, CI e defeitos |
| [Glossário](docs/glossary.md) | Termos de pagamentos e de plataforma |

## Stack em uma página

| Camada | Tecnologia |
|---|---|
| Linguagens | **Kotlin** (serviços de domínio) e **Go** (borda, alto throughput e jobs) |
| Frameworks | Spring Boot (Kotlin), biblioteca padrão + bibliotecas mínimas (Go) |
| SCM / CI | GitLab CE self-hosted, GitLab Runner (executor Kubernetes), espelhamento para GitHub |
| CD | Argo CD (GitOps) + Helm |
| Runtime | Kubernetes local com kind (1 control-plane + 2 workers) sobre WSL2 |
| Borda | Traefik no host (plano corporativo e repasse por SNI) + Gateway API com Envoy Gateway no cluster, cert-manager com CA local |
| Identidade | Keycloak (OIDC/OAuth2): SSO das ferramentas e autenticação entre serviços |
| Segredos | OpenBao + External Secrets Operator |
| Persistência do pagamento | **Event sourcing** com event store próprio em PostgreSQL; projeções como read models |
| Dados | PostgreSQL (CloudNativePG), Apache Kafka (Strimzi, KRaft), Valkey, Apicurio Registry (Avro) |
| Observabilidade | OpenTelemetry (SDKs + Collector) → SigNoz (técnica e alertas) |
| Visão de negócio | Grafana OSS sobre a projeção `business_metrics`: mapa do fluxo, funil e KPIs em tempo real e histórico |
| Qualidade | detekt, ktlint, golangci-lint, SonarQube CE, Trivy, Gitleaks, SBOM |
| Testes | JUnit 5/Kotest, Testcontainers, Pact, k6 |
| Processo | SDD com GitHub Spec Kit (Claude Code), preset da organização e `spec-check` no CI |
| IaC | OpenTofu + Taskfile |

## Princípios

1. **Tudo como código e recriável com um comando**: infraestrutura, configuração das ferramentas, dashboards, alertas.
2. **Fidelidade corporativa acima de conveniência**: se uma empresa faria de um jeito, fazemos igual, só que menor.
3. **Dinheiro nunca se perde e nunca é cobrado duas vezes**: idempotência, event sourcing e conciliação são requisitos, não extras.
4. **O histórico é a fonte da verdade**: o estado do pagamento é derivado de eventos imutáveis, auditáveis a qualquer momento.
5. **Nenhum dado sensível em texto plano**: segredos fora do Git; PAN e documentos mascarados antes de qualquer log ou trace.
6. **Observável por padrão**: todo serviço nasce emitindo traces, métricas e logs correlacionados.
7. **Spec antes de código**: decisões em ADR, comportamento em spec, implementação guiada por tarefas.

## Status

📐 **Fase de arquitetura.** Decisões registradas; implementação começa pela fase F0 do [roadmap](docs/roadmap.md).
