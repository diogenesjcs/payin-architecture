# Visão de arquitetura

Estrutura inspirada no arc42. Os diagramas C4 são mantidos como código em [LikeC4](../../c4/) e publicados como site interativo no GitHub Pages ([ADR-0031](../adr/0031-diagramas-como-codigo-com-likec4.md)); as imagens abaixo são instantâneos gerados a partir do mesmo modelo. Diagramas de sequência e de estados continuam em Mermaid.

## 1. Objetivos

| # | Objetivo | Como medimos |
|---|---|---|
| O1 | Simular localmente uma plataforma de pay-in com fidelidade corporativa | Mesmo fluxo de trabalho de uma empresa: MR → CI → GitOps → ambientes |
| O2 | Garantir consistência financeira em sistema distribuído | Zero cobranças duplicadas e zero perdas em testes de caos e carga |
| O3 | Visibilidade operacional completa | Todo fluxo rastreável ponta a ponta (API → Kafka → webhook) em um único trace |
| O4 | Ambiente reprodutível | Do zero ao ambiente completo com `task up`, sem passos manuais |
| O5 | Desenvolvimento orientado a especificação | Toda feature com spec, plano e tarefas versionados |

## 2. Restrições

| Restrição | Impacto |
|---|---|
| Uma única estação de trabalho (Windows 11, WSL2, 32 GB RAM, 12 núcleos) | Orçamento de ~24 GB para o WSL; perfis `core` e `full` ([roadmap](../roadmap.md#orçamento-de-recursos)) |
| Apenas software gratuito e de licença aberta (ou gratuita para uso não comercial interno) | Exclui APMs comerciais e edições pagas |
| Sem nuvem pública | Serviços de nuvem simulados localmente (S3/SQS compatíveis) |
| Linguagens: Kotlin (majoritária) e Go | Ferramental de build, testes e qualidade para ambos |

## 3. Contexto (C4 nível 1)

[![Contexto do sistema](../images/c4/index.png)](https://diogenesjcs.github.io/payin-architecture/#/view/index/)

> Versão interativa: [Contexto do sistema](https://diogenesjcs.github.io/payin-architecture/#/view/index/)

## 4. Containers (C4 nível 2)

[![Containers da Plataforma Pay-in](../images/c4/payinContainers.png)](https://diogenesjcs.github.io/payin-architecture/#/view/payinContainers/)

> Versão interativa: [Containers da Plataforma Pay-in](https://diogenesjcs.github.io/payin-architecture/#/view/payinContainers/)

### Responsabilidades

| Container | Linguagem | Responsabilidade | Por que nesta linguagem |
|---|---|---|---|
| payment-orchestrator | Kotlin | API pública, agregado de pagamento com **event sourcing** (decide/evolve), idempotência, roteamento e fallback, subscriptions (projeções e publicação de eventos de integração) | Regras de negócio ricas; tipagem expressiva (sealed classes); ecossistema JVM corporativo |
| provider-gateway | Go | Adaptadores HTTP para provedores, recepção e validação (HMAC) de webhooks, deduplicação | Borda de alto throughput, baixa latência, binário pequeno |
| provider-simulator | Go | Simular PSP e adquirentes com latência, erros, timeouts, webhooks duplicados e fora de ordem | Ferramenta de teste leve; concorrência simples |
| reconciliation | Go | Comparar arquivo de liquidação com a projeção de ledger e publicar liquidações e divergências (viram eventos no stream do pagamento) | Processamento em streaming de arquivos grandes; job curto |

### Componentes do payment-orchestrator (C4 nível 3)

O orchestrator persiste o pagamento com **event sourcing** ([ADR-0032](../adr/0032-event-sourcing-do-pagamento.md)): o *decider* valida comandos contra o estado reidratado do stream, grava eventos com versão esperada, e *subscriptions* publicam eventos de integração e mantêm os read models.

[![Componentes do payment-orchestrator](../images/c4/orchestratorComponents.png)](https://diogenesjcs.github.io/payin-architecture/#/view/orchestratorComponents/)

[![Fluxo de event sourcing](../images/c4/eventSourcingFlow.png)](https://diogenesjcs.github.io/payin-architecture/#/view/eventSourcingFlow/)

## 5. Plataforma (visão de implantação)

[![Implantação local](../images/c4/localEnvironment.png)](https://diogenesjcs.github.io/payin-architecture/#/view/localEnvironment/)

> Versão interativa: [Implantação local](https://diogenesjcs.github.io/payin-architecture/#/view/localEnvironment/)

Detalhes: [plataforma de engenharia](https://diogenesjcs.github.io/payin-architecture/#/view/engineeringPlatform/), [observabilidade](https://diogenesjcs.github.io/payin-architecture/#/view/observability/), [payin-dev e dados](https://diogenesjcs.github.io/payin-architecture/#/view/devNamespace/).

O **plano corporativo** fica fora do cluster de propósito: em empresas, SCM, IdP e cofre de segredos são serviços centrais, compartilhados por vários clusters, e não vivem no cluster de aplicação ([ADR-0003](../adr/0003-ambiente-local-com-fidelidade-corporativa.md)).

DNS: `*.localtest.me` resolve para `127.0.0.1`; ex.: `gitlab.localtest.me`, `sso.localtest.me`, `argocd.localtest.me`, `signoz.localtest.me`, `insights.localtest.me`, `api.dev.localtest.me`.

## 6. Fluxos principais

### 6.1 Cobrança Pix com confirmação assíncrona

Visão dinâmica interativa: [pixChargeFlow](https://diogenesjcs.github.io/payin-architecture/#/view/pixChargeFlow/) · fallback de cartão: [cardFallbackFlow](https://diogenesjcs.github.io/payin-architecture/#/view/cardFallbackFlow/)

```mermaid
sequenceDiagram
    autonumber
    participant C as Cliente
    participant O as orchestrator
    participant DB as Postgres
    participant K as Kafka
    participant G as provider-gateway
    participant P as PSP (simulado)

    C->>O: POST /payment-intents (Idempotency-Key)
    O->>DB: append payment-{id} v1 PaymentInitiated
    O->>G: solicita QR dinâmico
    G->>P: cria cobrança
    P-->>G: QR + txid
    G-->>O: QR
    O->>DB: append v2 PixChargeIssued (expectedVersion=1)
    O-->>C: 201 + QR (estado calculado do agregado)
    P->>G: webhook "pago" (HMAC, pode duplicar)
    G->>G: valida assinatura, deduplica
    G->>K: ProviderPaymentConfirmed
    K->>O: consome → comando CapturePayment (causation_id)
    O->>DB: lê stream, decide, append v3 PaymentCaptured (expectedVersion=2)
    Note over O,DB: duplicata: transição já aplicada → nenhum evento novo
    DB-->>O: subscription integration-publisher
    O->>K: PaymentCaptured.v1 (evento de integração, Avro)
    DB-->>O: subscriptions de projeção (payment_summary, ledger)
```

### 6.2 Máquina de estados do pagamento

O estado é **derivado** do stream de eventos (`evolve`); cada transição corresponde a um evento de domínio do catálogo da [ADR-0032](../adr/0032-event-sourcing-do-pagamento.md). Visão dinâmica interativa: [eventSourcingFlow](https://diogenesjcs.github.io/payin-architecture/#/view/eventSourcingFlow/) · componentes: [orchestratorComponents](https://diogenesjcs.github.io/payin-architecture/#/view/orchestratorComponents/)

```mermaid
stateDiagram-v2
    [*] --> CREATED
    CREATED --> PENDING: PixChargeIssued / CardAuthorizationRequested
    CREATED --> FAILED: PaymentFailed
    PENDING --> AUTHORIZED: PaymentAuthorized
    PENDING --> CAPTURED: PaymentCaptured (Pix)
    PENDING --> FAILED: PaymentFailed
    PENDING --> EXPIRED: PaymentExpired
    AUTHORIZED --> CAPTURED: PaymentCaptured
    AUTHORIZED --> CANCELED: PaymentCanceled
    CAPTURED --> PARTIALLY_REFUNDED: PaymentRefunded (parcial)
    CAPTURED --> REFUNDED: PaymentRefunded (total)
    PARTIALLY_REFUNDED --> REFUNDED: PaymentRefunded (saldo)
    FAILED --> [*]
    EXPIRED --> [*]
    CANCELED --> [*]
    REFUNDED --> [*]
```

### 6.3 Esteira de entrega

Visão dinâmica interativa: [deliveryFlow](https://diogenesjcs.github.io/payin-architecture/#/view/deliveryFlow/)

```mermaid
flowchart LR
    spec["specs/NNN<br/>Spec Kit até Converged"] --> mr["Merge request"] --> sc["spec-check"] --> lint["lint"] --> unit["unit"] --> it["integração<br/>Testcontainers"] --> ct["contrato<br/>Pact"] --> sq["quality gate<br/>Sonar"]
    sq --> img["imagem<br/>Jib / ko"] --> scan["scan + SBOM<br/>Trivy"] --> push["registry"]
    push --> bump["bump tag<br/>repo gitops (dev)"] --> argo["Argo CD sync"] --> smoke["smoke test"]
    smoke --> promo{"promover<br/>hml?"} --> load["teste de carga k6<br/>thresholds p99/erros"]
```

### 6.4 Visão de negócio em tempo real e histórica

O SigNoz mostra a saúde técnica. A visão de negócio ([ADR-0033](../adr/0033-visualizacao-de-negocio-em-tempo-real.md)) vem de uma projeção do event store (`business_metrics`), exata e reconstruível, exibida no Grafana. Os alertas de negócio continuam no SigNoz, a partir de métricas OTel. Indicadores e definições estão no [catálogo de métricas de negócio](../business-metrics.md).

[![Visão de negócio](../images/c4/businessInsights.png)](https://diogenesjcs.github.io/payin-architecture/#/view/businessInsights/)

[![Fluxo das métricas de negócio](../images/c4/businessMetricsFlow.png)](https://diogenesjcs.github.io/payin-architecture/#/view/businessMetricsFlow/)

| Painel | Pergunta que responde |
|---|---|
| Mapa do fluxo de negócio | Como está o sistema agora? Volume e aprovação em cada caminho merchant → orquestrador → provedores → conciliação |
| Funil do pagamento | Onde os pagamentos param ou se perdem? |
| KPIs com histórico | Como hoje se compara com ontem e com a semana passada? Algum merchant ou provedor fora do padrão? |
| Saúde dos dados | Os números estão atualizados? Atraso de cada projeção |

## 7. Atributos de qualidade

| Atributo | Cenário | Resposta esperada | Decisões relacionadas |
|---|---|---|---|
| Consistência | Cliente reenvia a mesma requisição 5 vezes por timeout | Uma única cobrança; mesmas respostas | [ADR-0021](../adr/0021-padroes-de-consistencia-de-pagamentos.md) |
| Consistência | Webhook do PSP chega duplicado e fora de ordem | Estado final correto, sem transição inválida | [ADR-0021](../adr/0021-padroes-de-consistencia-de-pagamentos.md), [ADR-0032](../adr/0032-event-sourcing-do-pagamento.md) |
| Consistência | Dois comandos concorrentes no mesmo pagamento (ex.: captura e cancelamento) | Um vence pela versão esperada; o outro é reavaliado sobre o novo estado | [ADR-0032](../adr/0032-event-sourcing-do-pagamento.md) |
| Auditabilidade | Disputa sobre um pagamento de 90 dias atrás | Estado em qualquer instante reconstruído a partir do stream, com autor e causa de cada evento | [ADR-0032](../adr/0032-event-sourcing-do-pagamento.md) |
| Evolutividade | Nova visão de dados (ex.: métricas por bandeira) | Nova projeção construída por replay, sem migração | [ADR-0032](../adr/0032-event-sourcing-do-pagamento.md) |
| Privacidade | Pedido de exclusão de dados pessoais | Crypto-shredding: eventos íntegros, dados ilegíveis | [ADR-0032](../adr/0032-event-sourcing-do-pagamento.md) |
| Disponibilidade | Adquirente primário fica indisponível | Circuit breaker abre e roteia para o secundário em < 2 s | [ADR-0021](../adr/0021-padroes-de-consistencia-de-pagamentos.md) |
| Resiliência | Primário do Postgres é derrubado | Failover automático; nenhuma transação confirmada perdida | [ADR-0014](../adr/0014-postgresql-com-cloudnativepg.md) |
| Desempenho | 200 req/s de criação de cobrança em hml | p99 < 300 ms, erros < 0,1% | [ADR-0025](../adr/0025-testes-de-carga-com-k6.md) |
| Visibilidade de negócio | Taxa de aprovação do adquirente A cai após um deploy | Queda visível no mapa em segundos, com a anotação do deploy no mesmo gráfico; alerta no e-mail local em até 5 min | [ADR-0033](../adr/0033-visualizacao-de-negocio-em-tempo-real.md) |
| Exatidão | TPV do painel comparado ao ledger ao fim do dia | Valores idênticos (mesma fonte de eventos) | [ADR-0033](../adr/0033-visualizacao-de-negocio-em-tempo-real.md) |
| Observabilidade | Incidente de latência | Do alerta ao trace e aos logs da requisição em < 3 cliques | [ADR-0019](../adr/0019-observabilidade-opentelemetry-signoz.md) |
| Segurança | Token de serviço vazado | Expira em minutos; escopo mínimo; segredo rotacionável no cofre | [ADR-0011](../adr/0011-identidade-com-keycloak.md), [ADR-0013](../adr/0013-segredos-com-openbao-e-external-secrets.md) |
| Segurança | Log com número de cartão | Mascarado no Collector antes de persistir | [ADR-0019](../adr/0019-observabilidade-opentelemetry-signoz.md) |
| Reprodutibilidade | Máquina formatada | Ambiente completo restaurado com `task up` | [ADR-0028](../adr/0028-iac-com-opentofu-e-taskfile.md) |

## 8. Riscos e dívidas conhecidas

| Risco | Mitigação |
|---|---|
| Consumo de memória excede a máquina | Perfis `core`/`full`; SonarQube e k6 sob demanda; limites de recursos em todo chart |
| Fidelidade limitada de um cluster de nó único físico | Testes de caos focados em processos (pods, primário do banco), não em hardware |
| Mudanças de licença em componentes open source | Preferência por projetos sob fundações neutras; alternativas registradas nas ADRs |
| Event sourcing mal implementado (ordenação global, upcasting, projeções) | Testes de concorrência dedicados para subscriptions; revisão do catálogo de eventos em toda spec; rebuild blue/green ensaiado |
| Painel de negócio parado parecendo sistema saudável | Painel de atraso das projeções no topo de todo painel ao vivo; alertas independentes via métricas OTel |
| Atraso de projeções visível ao cliente | Leitura por id reidrata do stream; alertas de atraso por subscription |
| Complexidade operacional alta para um único mantenedor | Fases incrementais com critério de pronto; tudo automatizado antes de avançar |
