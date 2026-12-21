# Registro de decisões de arquitetura (ADRs)

Formato: [MADR](https://adr.github.io/madr/) adaptado ([modelo](template.md)). Cada ADR registra **contexto, direcionadores, opções avaliadas com prós e contras, decisão e consequências**. ADRs aceitas não são editadas: mudanças de rumo geram uma nova ADR que *substitui* a anterior.

**Status possíveis:** Proposta · Aceita · Adiada · Rejeitada · Substituída por ADR-XXXX

## Índice

### Fundamentos
| ADR | Decisão | Status |
|---|---|---|
| [0001](0001-registrar-decisoes-com-adr.md) | Registrar decisões arquiteturais com ADRs (MADR) | Aceita |
| [0002](0002-spec-driven-development.md) | Desenvolvimento orientado a especificação (SDD) | Aceita · ferramenta na 0034 |
| [0034](0034-sdd-com-github-spec-kit.md) | SDD com GitHub Spec Kit, preset da organização e portões obrigatórios | Aceita · portões da plataforma na 0039 |
| [0003](0003-ambiente-local-com-fidelidade-corporativa.md) | Ambiente local em dois planos: corporativo e runtime | Aceita |
| [0031](0031-diagramas-como-codigo-com-likec4.md) | Diagramas de arquitetura como código com LikeC4 | Aceita |
| [0035](0035-bootstrap-e-acompanhamento-de-etapas.md) | Bootstrap no GitHub e acompanhamento por milestones e issues | Aceita · migração e etapas substituídas pela 0039 |
| [0036](0036-politica-de-versoes.md) | Versões fixadas no código, verificadas na entrada de cada fase | Aceita · entrada por bloco na 0039 |
| [0039](0039-roadmap-condensado-e-sdd-por-bloco.md) | Roadmap condensado, SDD por bloco na infraestrutura e GitHub como casa da arquitetura e da infra | Aceita |

### Plataforma e entrega
| ADR | Decisão | Status |
|---|---|---|
| [0004](0004-kubernetes-local-com-kind.md) | Kubernetes local com kind | Aceita · portas na 0037 |
| [0005](0005-scm-e-ci-com-gitlab.md) | SCM e CI com GitLab CE self-hosted, espelhado no GitHub | Aceita · bootstrap na 0035; arquitetura e infra no GitHub pela 0039 |
| [0006](0006-gitlab-runner-executor-kubernetes.md) | GitLab Runner com executor Kubernetes | Aceita |
| [0007](0007-cd-gitops-com-argo-cd.md) | Entrega contínua por GitOps com Argo CD | Aceita |
| [0008](0008-empacotamento-com-helm.md) | Empacotamento de aplicações com Helm | Aceita |
| [0027](0027-ambientes-branching-e-promocao.md) | Ambientes, branching e promoção | Aceita |
| [0028](0028-iac-com-opentofu-e-taskfile.md) | IaC com OpenTofu e automação com Taskfile | Aceita |
| [0029](0029-organizacao-de-repositorios.md) | Polyrepo em grupo GitLab com templates de CI compartilhados | Aceita |

### Rede, identidade e segurança
| ADR | Decisão | Status |
|---|---|---|
| [0009](0009-borda-gateway-api-envoy-gateway.md) | Borda com Gateway API e Envoy Gateway | Aceita |
| [0010](0010-tls-e-dns-locais.md) | TLS com cert-manager e CA local; DNS via localtest.me | Aceita |
| [0037](0037-borda-do-host.md) | Borda única no host para os dois planos (Traefik com repasse por SNI) | Aceita |
| [0011](0011-identidade-com-keycloak.md) | Identidade centralizada com Keycloak | Aceita |
| [0012](0012-autenticacao-entre-servicos.md) | Autenticação entre serviços com OAuth2 client credentials | Aceita |
| [0013](0013-segredos-com-openbao-e-external-secrets.md) | Segredos com OpenBao e External Secrets Operator | Aceita |
| [0030](0030-service-mesh-adiado.md) | Service mesh (mTLS) | Adiada |

### Dados e mensageria
| ADR | Decisão | Status |
|---|---|---|
| [0014](0014-postgresql-com-cloudnativepg.md) | PostgreSQL operado por CloudNativePG | Aceita |
| [0015](0015-mensageria-kafka-strimzi.md) | Apache Kafka (KRaft) operado por Strimzi | Aceita |
| [0016](0016-schemas-de-eventos-avro-apicurio.md) | Schemas de eventos em Avro com Apicurio Registry | Aceita |
| [0017](0017-cache-e-deduplicacao-com-valkey.md) | Cache e deduplicação com Valkey | Aceita |
| [0018](0018-simulacao-de-nuvem-s3-sqs.md) | Simulação de serviços de nuvem (S3/SQS) | Aceita |
| [0021](0021-padroes-de-consistencia-de-pagamentos.md) | Padrões de consistência: idempotência, outbox, máquina de estados | Aceita · itens 2 e 4 substituídos pela 0032 |
| [0032](0032-event-sourcing-do-pagamento.md) | Event sourcing para o estado do pagamento, com event store em PostgreSQL | Aceita |

### Aplicação
| ADR | Decisão | Status |
|---|---|---|
| [0020](0020-stack-kotlin-spring-boot.md) | Serviços de domínio em Kotlin com Spring Boot | Aceita · distribuição do JDK na 0038 |
| [0038](0038-distribuicao-do-jdk.md) | Eclipse Temurin como distribuição do JDK | Aceita |
| [0022](0022-stack-go.md) | Serviços de borda e jobs em Go, biblioteca padrão primeiro | Aceita |
| [0023](0023-build-de-imagens-jib-ko.md) | Imagens sem Dockerfile: Jib (Kotlin) e ko (Go) | Aceita |

### Qualidade e operação
| ADR | Decisão | Status |
|---|---|---|
| [0019](0019-observabilidade-opentelemetry-signoz.md) | Observabilidade com OpenTelemetry e SigNoz | Aceita · painéis de negócio substituídos pela 0033 |
| [0033](0033-visualizacao-de-negocio-em-tempo-real.md) | Visualização de negócio em tempo real e histórica com Grafana sobre projeções | Aceita |
| [0024](0024-qualidade-e-seguranca-no-pipeline.md) | Quality gates e segurança no pipeline | Aceita |
| [0025](0025-testes-de-carga-com-k6.md) | Testes de carga com k6 | Aceita |
| [0026](0026-estrategia-de-testes-e-contratos.md) | Estratégia de testes e testes de contrato com Pact | Aceita |

## Decisões adiadas para as specs de cada serviço

Decisões de escopo local, tomadas na fase de `plan` de cada feature, não aqui:

- Biblioteca de acesso a dados no Kotlin (Spring Data JDBC, jOOQ ou JPA).
- Cliente Kafka no Go.
- Formato exato do arquivo de liquidação simulado.
- Política de retentativas por tipo de erro de cada provedor.
