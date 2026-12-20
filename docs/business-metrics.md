# Catálogo de métricas de negócio

Documento vivo: toda spec que cria ou altera um evento de domínio revisa este catálogo. Decisão de arquitetura em [ADR-0033](adr/0033-visualizacao-de-negocio-em-tempo-real.md).

**Regra:** cada indicador tem **uma definição exata** (projeção `business_metrics` no PostgreSQL, usada nos painéis) e, quando serve para alerta, **uma aproximação em tempo real** (métrica OpenTelemetry, usada no SigNoz). Valores monetários sempre em unidades mínimas (centavos).

## Indicadores

| Indicador | Definição exata (projeção) | Métrica OTel (alerta) | Dimensões |
|---|---|---|---|
| **TPV** (volume em valor) | Soma de `amount_minor` em `stage = captured` menos `stage = refunded` | `payin.payments.amount` (stage) | método, provedor, merchant* |
| **Quantidade de pagamentos** | Contagem de `stage = captured` | `payin.payments.captured` | método, provedor, merchant* |
| **Ticket médio** | TPV ÷ quantidade | — | método, merchant* |
| **Taxa de aprovação** | `authorized` ÷ (`authorized` + `failed` com categoria de recusa) | `payin.payments.authorized` e `payin.payments.failed` | método, provedor |
| **Conversão Pix** | `captured` ÷ `issued` (método pix), por coorte de criação | `payin.payments.captured` ÷ `payin.pix.charges.issued` | provedor |
| **Taxa de expiração Pix** | `expired` ÷ `issued` | `payin.payments.expired` | — |
| **Taxa de fallback** | `fallback` ÷ tentativas de roteamento | `payin.provider.fallbacks` | provedor de origem → destino, motivo |
| **Tempo de confirmação** | p50/p95 de `captured_at − created_at` em `payment_summary` | `payin.payment.confirmation.duration` (histograma, s) | método, provedor |
| **Motivos de recusa** | Contagem de `failed` por `reason` | `payin.payments.failed` (decline_category) | método, provedor |
| **Estornos** | Contagem e soma de `refunded` (parcial e total) | `payin.payments.refunded` | método, tipo |
| **Pagamentos em voo** | `payment_summary` por status não final | — | status, idade |
| **Pendentes antigos** | `payment_summary` com status `PENDING` há mais de 5 min | `payin.payments.stuck` (gauge, job periódico) | método, provedor |
| **Divergências de conciliação** | Contagem de `ReconciliationDiscrepancyDetected` por tipo | `payin.reconciliation.discrepancies` | tipo |
| **Entrega de webhooks a merchants** | Sucesso ÷ tentativas; mensagens em DLQ | `payin.webhook.deliveries` (outcome) | outcome |
| **Atraso das projeções** | `now() − updated_at` e diferença de posição em `checkpoints` | `payin.eventstore.subscription.lag` | subscription |

\* `merchant` existe só na projeção. Ele é proibido como atributo OTel por causa da cardinalidade.

## Valores fechados das dimensões

| Dimensão | Valores |
|---|---|
| `method` | `pix`, `card` |
| `provider` | `psp`, `acquirer_a`, `acquirer_b`, `none` |
| `stage` | `initiated`, `issued`, `authorized`, `captured`, `failed`, `expired`, `canceled`, `refunded`, `settled`, `fallback` |
| `decline_category` | `insufficient_funds`, `do_not_honor`, `invalid_card`, `fraud_suspected`, `expired_card`, `provider_unavailable`, `timeout`, `other` |
| `fallback_reason` | `circuit_open`, `timeout`, `5xx`, `rate_limited` |

Valores novos exigem mudança neste catálogo e na lista permitida do Collector.

## Mapeamento evento → estágio

| Evento de domínio (ADR-0032) | Estágio |
|---|---|
| `PaymentInitiated` | `initiated` |
| `PixChargeIssued` / `CardAuthorizationRequested` | `issued` |
| `ProviderFallbackTriggered` | `fallback` |
| `PaymentAuthorized` | `authorized` |
| `PaymentCaptured` | `captured` |
| `PaymentFailed` | `failed` |
| `PaymentExpired` | `expired` |
| `PaymentCanceled` | `canceled` |
| `PaymentRefunded` | `refunded` |
| `SettlementConfirmed` | `settled` |

## Alertas de negócio iniciais (SigNoz)

| Alerta | Condição | Severidade |
|---|---|---|
| Aprovação baixa por provedor | Taxa de aprovação < 85% por 5 min, com volume mínimo de 20 tentativas | Alta |
| Fallback elevado | Taxa de fallback > 10% por 10 min | Média |
| Pix não confirma | Conversão Pix dos últimos 15 min < 60% | Alta |
| Pendentes acumulando | `payin.payments.stuck` > 50 | Alta |
| Projeção atrasada | Atraso de qualquer subscription > 60 s | Alta |
| Divergência de conciliação | Qualquer divergência não explicada | Média |

## Verificação

Após cada cenário de carga em hml, um teste compara os totais da projeção com os contadores OTel e com o ledger. A projeção deve bater exatamente com o ledger. Os contadores OTel podem divergir até 1%; acima disso, a diferença é investigada.
