# ADR-0019: Observabilidade com OpenTelemetry e SigNoz

- **Status:** Aceita · painéis de negócio substituídos pela [ADR-0033](0033-visualizacao-de-negocio-em-tempo-real.md)
- **Data:** 2026-12-20
- **Relacionadas:** ADR-0012, ADR-0025, ADR-0033

> **Nota (2026-12-20):** os **painéis de negócio** passam para o Grafana, lendo a projeção `business_metrics` ([ADR-0033](0033-visualizacao-de-negocio-em-tempo-real.md)). Os **alertas de negócio** continuam no SigNoz, a partir das métricas OTel. O restante desta ADR continua válido.

> **Nota (2026-12-22):** ajustes feitos na implantação (spec `006-platform-telemetry` do `payin-infra`). O agrupamento saiu do processador `batch`, hoje obsoleto, e foi para o exportador. O enriquecimento `k8s.*` e a redação ficam no *gateway*. As métricas de chamadas são calculadas antes do *tail sampling*, porque as do SigNoz contam só o que foi amostrado. O login é feito no Envoy Gateway, e o SigNoz roda sem autenticação própria: todos os que entram são administradores.

## Contexto e problema

É preciso observar traces, métricas e logs de forma correlacionada, com mapa de serviços e saúde da infraestrutura em tempo real, sem APMs comerciais. A instrumentação deve ser neutra em relação ao backend, para que o conhecimento sirva em qualquer empresa.

## Direcionadores

- Instrumentação padrão de mercado e neutra (OpenTelemetry).
- Os três sinais correlacionados (métrica → trace → log).
- Mapa de serviços e visão de infraestrutura prontos.
- Experiência de APM integrada (uma UI) com baixo esforço de montagem.
- Caber no orçamento de memória.

## Opções consideradas

1. OpenTelemetry + SigNoz
2. OpenTelemetry + pilha Grafana (Loki, Tempo, Prometheus/Mimir, Grafana)
3. OpenTelemetry + Coroot (eBPF)
4. OpenTelemetry + OpenObserve
5. Jaeger v2 (somente traces)

## Decisão

**Escolhida: OpenTelemetry + SigNoz.**

**Instrumentação**

- Kotlin: agente Java do OpenTelemetry (HTTP, JDBC, Kafka, Redis automáticos) + spans e métricas de negócio manuais via API OTel.
- Go: SDK OTel explícito (`otelhttp`, `otelsql`, instrumentação do cliente Kafka) com propagação via `context.Context`.
- Contexto de trace propagado nos **headers das mensagens Kafka**, gerando um trace único API → outbox → Kafka → consumidor → webhook.
- Logs JSON estruturados com `trace_id`/`span_id`.

**Coleta (OTel Collector em dois níveis)**

- *Agent* (DaemonSet): logs dos pods (`filelog`), métricas de nó e kubelet, atributos `k8s.*`.
- *Gateway* (Deployment): recebe OTLP; aplica `batch`, `memory_limiter`, **redação de dados sensíveis** (PAN, CPF/CNPJ, tokens, cabeçalhos de autorização) e **tail sampling** (100% de erros e lentos, amostra dos saudáveis); exporta para o SigNoz.
- O Collector é o ponto de troca: mudar de backend = mudar o exporter.

**Painéis e alertas (versionados no Git, provisionados por API)**

- Técnicos: RED por endpoint, lag de consumidores Kafka, pool de conexões, réplicas do Postgres, saturação de nós.
- ~~Negócio~~ *(painéis substituídos pela ADR-0033; alertas permanecem aqui)*: taxa de aprovação por provedor, conversão Pix (gerado → pago), latência de webhooks, fallbacks acionados, divergências de conciliação.
- SLOs com alertas de *burn rate* (ex.: 99,9% das criações de cobrança com sucesso e p99 < 300 ms).
- Notificações para servidor de e-mail local (Mailpit) e webhook, simulando on-call.

## Consequências

- ✅ Experiência próxima de um APM comercial: serviços, mapa de dependências, traces, logs, exceções, infraestrutura e alertas em uma UI.
- ✅ Instrumentação 100% OTel: portável para qualquer backend.
- ✅ Menos peças para operar que a pilha Grafana.
- ⚠️ ClickHouse como armazenamento: ~3–4 GB de RAM; retenção curta configurada (3 dias traces/logs).
- ⚠️ Ecossistema de painéis e "dashboards como código" menos maduro que o do Grafana.
- ⚠️ Sem mapa automático de componentes não instrumentados (bancos e filas só aparecem pelos spans dos clientes).
- 🔁 Revisitar se precisar de visualização via eBPF (Coroot como complemento) ou se a memória ficar crítica.

## Prós e contras das opções

### SigNoz
- ✅ Nativo de OTel; APM completo; ClickHouse escala bem; consultas com PromQL e SQL.
- ❌ Comunidade menor que a do Grafana; RAM do ClickHouse.

### Pilha Grafana
- ✅ A combinação aberta mais difundida; extremamente flexível; dashboards como código maduros.
- ❌ Quatro ou mais componentes; correlação e mapa de serviços exigem configuração manual.

### Coroot
- ✅ Mapa de arquitetura automático por eBPF, inclusive de componentes sem instrumentação; causa raiz.
- ❌ Menos flexível para painéis e métricas de negócio; depende do kernel do WSL2.

### OpenObserve
- ✅ Muito leve.
- ❌ Experiência de APM menos rica; baixa adoção corporativa.

### Jaeger v2
- ✅ Simples e leve.
- ❌ Só traces.
