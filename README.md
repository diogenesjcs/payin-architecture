# Payin Platform — Arquitetura

Laboratório de uma **plataforma de recebimentos (pay-in)**: Pix dinâmico, cartão (autorização, captura e estorno), webhooks de provedores e conciliação. Tudo roda **localmente**, mas com a fidelidade de um ambiente corporativo: SCM e CI/CD self-hosted, GitOps, identidade centralizada, gestão de segredos, observabilidade com OpenTelemetry, testes de contrato e de carga.

Este repositório reúne as **decisões arquiteturais** e o **plano de construção**. O código de cada serviço e da plataforma fica em repositórios próprios, que serão criados conforme o [roadmap](docs/roadmap.md).

> O projeto é desenvolvido com **Spec-Driven Development (SDD)**: cada mudança relevante nasce como especificação versionada (constituição → spec → plano → tarefas) antes de virar código. Veja a [ADR-0002](docs/adr/0002-spec-driven-development.md) e o [processo](docs/sdd-process.md).

## Por onde começar

| Documento | Conteúdo |
|---|---|
| [Visão de arquitetura](docs/architecture/overview.md) | Objetivos, restrições, contexto, containers, fluxos principais e atributos de qualidade |
| [Registro de decisões (ADRs)](docs/adr/README.md) | Cada decisão com contexto, opções avaliadas, prós e contras e consequências |
| [Roadmap](docs/roadmap.md) | Fases de construção, critérios de pronto e orçamento de recursos |
| [Processo SDD](docs/sdd-process.md) | Como especificações guiam o desenvolvimento assistido por LLM |
| [Glossário](docs/glossary.md) | Termos de pagamentos e de plataforma |

## Stack em uma página

| Camada | Tecnologia |
|---|---|
| Linguagens | **Kotlin** (serviços de domínio) e **Go** (borda, alto throughput e jobs) |
| Frameworks | Spring Boot (Kotlin), biblioteca padrão + bibliotecas mínimas (Go) |
| SCM / CI | GitLab CE self-hosted, GitLab Runner (executor Kubernetes), espelhamento para GitHub |
| CD | Argo CD (GitOps) + Helm |
| Runtime | Kubernetes local com kind (1 control-plane + 2 workers) sobre WSL2 |
| Borda | Gateway API + Envoy Gateway, cert-manager com CA local |
| Identidade | Keycloak (OIDC/OAuth2): SSO das ferramentas e autenticação entre serviços |
| Segredos | OpenBao + External Secrets Operator |
| Dados | PostgreSQL (CloudNativePG), Apache Kafka (Strimzi, KRaft), Valkey, Apicurio Registry (Avro) |
| Observabilidade | OpenTelemetry (SDKs + Collector) → SigNoz |
| Qualidade | detekt, ktlint, golangci-lint, SonarQube CE, Trivy, Gitleaks, SBOM |
| Testes | JUnit 5/Kotest, Testcontainers, Pact, k6 |
| IaC | OpenTofu + Taskfile |

## Princípios

1. **Tudo como código e recriável com um comando**: infraestrutura, configuração das ferramentas, dashboards, alertas.
2. **Fidelidade corporativa acima de conveniência**: se uma empresa faria de um jeito, fazemos igual, só que menor.
3. **Dinheiro nunca se perde e nunca é cobrado duas vezes**: idempotência, outbox e conciliação são requisitos, não extras.
4. **Nenhum dado sensível em texto plano**: segredos fora do Git; PAN e documentos mascarados antes de qualquer log ou trace.
5. **Observável por padrão**: todo serviço nasce emitindo traces, métricas e logs correlacionados.
6. **Spec antes de código**: decisões em ADR, comportamento em spec, implementação guiada por tarefas.

## Status

📐 **Fase de arquitetura.** Decisões registradas; implementação começa pela fase F0 do [roadmap](docs/roadmap.md).
