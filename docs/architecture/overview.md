# Visão de arquitetura

Estrutura inspirada no arc42, com diagramas no modelo C4 (renderizados em Mermaid).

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

```mermaid
flowchart LR
    merchant["Cliente / App<br/>(consumidor da API)"]
    ops["Time de engenharia<br/>(dev, on-call)"]
    subgraph payin["Plataforma Pay-in"]
      core["Serviços de pagamento"]
    end
    psp["Provedor Pix (PSP)<br/>(simulado)"]
    acq["Adquirentes de cartão<br/>(simulados, 2 provedores)"]
    storage["Armazenamento de arquivos<br/>(S3 compatível)"]

    merchant -- "cria cobranças, consulta status<br/>(HTTPS + OAuth2)" --> core
    core -- "webhooks de status" --> merchant
    core -- "gera QR dinâmico" --> psp
    psp -- "webhook de pagamento" --> core
    core -- "autoriza / captura / estorna" --> acq
    acq -- "arquivo de liquidação" --> storage
    storage -- "conciliação diária" --> core
    ops -- "observa, opera, faz deploy" --> payin
```

## 4. Containers (C4 nível 2)

```mermaid
flowchart TB
    subgraph edge["Borda"]
      gw["Envoy Gateway<br/>(Gateway API, TLS)"]
    end

    subgraph svc["Serviços"]
      orch["payment-orchestrator<br/>Kotlin · Spring Boot<br/>intents, estados, idempotência, roteamento"]
      pgw["provider-gateway<br/>Go<br/>adaptadores de provedores, recepção de webhooks"]
      sim["provider-simulator<br/>Go<br/>PSP e adquirentes simulados com falhas injetáveis"]
      rec["reconciliation<br/>Go · CronJob<br/>liquidação vs. ledger"]
    end

    subgraph data["Dados"]
      pg[("PostgreSQL<br/>CloudNativePG")]
      kafka[["Kafka (Strimzi)<br/>+ Apicurio Registry"]]
      vk[("Valkey<br/>deduplicação")]
      s3[("S3 compatível")]
    end

    idp["Keycloak"]
    otel["OTel Collector → SigNoz"]

    gw --> orch
    gw --> pgw
    orch -- "outbox → eventos" --> kafka
    orch --> pg
    orch -- "comandos" --> pgw
    pgw --> sim
    sim -- "webhooks" --> gw
    pgw -- "eventos de provedor" --> kafka
    kafka -- "atualiza estado" --> orch
    pgw --> vk
    rec --> s3
    rec --> pg
    orch -. "valida JWT" .-> idp
    pgw -. "valida JWT" .-> idp
    svc -. "OTLP" .-> otel
```

### Responsabilidades

| Container | Linguagem | Responsabilidade | Por que nesta linguagem |
|---|---|---|---|
| payment-orchestrator | Kotlin | API pública, máquina de estados, idempotência, roteamento e fallback entre provedores, outbox | Regras de negócio ricas; tipagem expressiva (sealed classes); ecossistema JVM corporativo |
| provider-gateway | Go | Adaptadores HTTP para provedores, recepção e validação (HMAC) de webhooks, deduplicação | Borda de alto throughput, baixa latência, binário pequeno |
| provider-simulator | Go | Simular PSP e adquirentes com latência, erros, timeouts, webhooks duplicados e fora de ordem | Ferramenta de teste leve; concorrência simples |
| reconciliation | Go | Comparar arquivo de liquidação com ledger e emitir divergências | Processamento em streaming de arquivos grandes; job curto |

## 5. Plataforma (visão de implantação)

```mermaid
flowchart TB
    subgraph host["Windows 11 · WSL2 (Ubuntu 24.04) · Docker"]
      subgraph corp["Plano corporativo (docker compose)"]
        gitlab["GitLab CE<br/>repos · CI · registry · packages"]
        kc["Keycloak"]
        bao["OpenBao"]
        sonar["SonarQube CE<br/>(perfil full)"]
        pact["Pact Broker"]
      end
      subgraph kind["Cluster kind (1 CP + 2 workers)"]
        direction TB
        base["envoy-gateway · cert-manager · argo-cd · external-secrets"]
        dataops["cnpg · strimzi · apicurio · valkey · s3"]
        obs["otel-collector · signoz"]
        runner["gitlab-runner (executor k8s)"]
        k6["k6-operator"]
        dev["ns: payin-dev"]
        hml["ns: payin-hml"]
      end
    end
    gitlab <--> runner
    gitlab -- "repo gitops" --> base
    kc -. "OIDC" .-> gitlab
    kc -. "OIDC" .-> base
    bao -. "segredos" .-> base
```

O **plano corporativo** fica fora do cluster de propósito: em empresas, SCM, IdP e cofre de segredos são serviços centrais, compartilhados por vários clusters, e não vivem no cluster de aplicação ([ADR-0003](../adr/0003-ambiente-local-com-fidelidade-corporativa.md)).

DNS: `*.localtest.me` resolve para `127.0.0.1`; ex.: `gitlab.localtest.me`, `sso.localtest.me`, `argocd.localtest.me`, `signoz.localtest.me`, `api.dev.localtest.me`.

## 6. Fluxos principais

### 6.1 Cobrança Pix com confirmação assíncrona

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
    O->>DB: grava intent CREATED + outbox (mesma transação)
    O->>G: solicita QR dinâmico
    G->>P: cria cobrança
    P-->>G: QR + txid
    G-->>O: QR
    O->>DB: PENDING
    O-->>C: 201 + QR (expira em N min)
    P->>G: webhook "pago" (HMAC, pode duplicar)
    G->>G: valida assinatura, deduplica
    G->>K: evento ProviderPaymentConfirmed
    K->>O: consome (idempotente)
    O->>DB: CAPTURED + outbox
    O->>K: PaymentCaptured (via outbox relay)
```

### 6.2 Máquina de estados do pagamento

```mermaid
stateDiagram-v2
    [*] --> CREATED
    CREATED --> PENDING: enviado ao provedor
    CREATED --> FAILED: rejeitado na validação
    PENDING --> AUTHORIZED: cartão autorizado
    PENDING --> CAPTURED: Pix confirmado
    PENDING --> FAILED: recusado
    PENDING --> EXPIRED: prazo esgotado
    AUTHORIZED --> CAPTURED: captura
    AUTHORIZED --> CANCELED: cancelamento antes da captura
    CAPTURED --> PARTIALLY_REFUNDED: estorno parcial
    CAPTURED --> REFUNDED: estorno total
    PARTIALLY_REFUNDED --> REFUNDED: estorno do saldo
    FAILED --> [*]
    EXPIRED --> [*]
    CANCELED --> [*]
    REFUNDED --> [*]
```

### 6.3 Esteira de entrega

```mermaid
flowchart LR
    mr["Merge request"] --> lint["lint"] --> unit["unit"] --> it["integração<br/>Testcontainers"] --> ct["contrato<br/>Pact"] --> sq["quality gate<br/>Sonar"]
    sq --> img["imagem<br/>Jib / ko"] --> scan["scan + SBOM<br/>Trivy"] --> push["registry"]
    push --> bump["bump tag<br/>repo gitops (dev)"] --> argo["Argo CD sync"] --> smoke["smoke test"]
    smoke --> promo{"promover<br/>hml?"} --> load["teste de carga k6<br/>thresholds p99/erros"]
```

## 7. Atributos de qualidade

| Atributo | Cenário | Resposta esperada | Decisões relacionadas |
|---|---|---|---|
| Consistência | Cliente reenvia a mesma requisição 5 vezes por timeout | Uma única cobrança; mesmas respostas | [ADR-0021](../adr/0021-padroes-de-consistencia-de-pagamentos.md) |
| Consistência | Webhook do PSP chega duplicado e fora de ordem | Estado final correto, sem transição inválida | [ADR-0021](../adr/0021-padroes-de-consistencia-de-pagamentos.md) |
| Disponibilidade | Adquirente primário fica indisponível | Circuit breaker abre e roteia para o secundário em < 2 s | [ADR-0021](../adr/0021-padroes-de-consistencia-de-pagamentos.md) |
| Resiliência | Primário do Postgres é derrubado | Failover automático; nenhuma transação confirmada perdida | [ADR-0014](../adr/0014-postgresql-com-cloudnativepg.md) |
| Desempenho | 200 req/s de criação de cobrança em hml | p99 < 300 ms, erros < 0,1% | [ADR-0025](../adr/0025-testes-de-carga-com-k6.md) |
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
| Complexidade operacional alta para um único mantenedor | Fases incrementais com critério de pronto; tudo automatizado antes de avançar |
