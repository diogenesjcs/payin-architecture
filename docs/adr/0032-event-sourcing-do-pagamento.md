# ADR-0032: Event sourcing para o estado do pagamento, com event store em PostgreSQL

- **Status:** Aceita
- **Data:** 2026-12-20
- **Substitui:** itens 2 (transactional outbox) e 4 (persistência da máquina de estados) da [ADR-0021](0021-padroes-de-consistencia-de-pagamentos.md)
- **Relacionadas:** ADR-0014, ADR-0015, ADR-0016, ADR-0019, ADR-0020, ADR-0021, ADR-0033

## Contexto e problema

O estado do pagamento era persistido como **linha atualizada** (tabela `payments`) com outbox para publicar eventos. O ambiente-alvo usa **event sourcing**: o estado do pagamento é derivado de uma sequência imutável de eventos de domínio gravados em um event store.

Em pagamentos, o histórico é tão importante quanto o estado atual. Disputas, chargebacks, auditorias, conciliação e incidentes precisam responder *o que aconteceu, em que ordem, por quê e a pedido de quem*. Com estado mutável, essas respostas dependem de logs e tabelas de auditoria paralelas, que podem divergir do estado.

## Direcionadores

- Fidelidade ao modelo de persistência do ambiente-alvo.
- Auditoria completa e consultas temporais ("qual era o estado às 14h03?").
- Fonte única da verdade para estado e eventos (sem dual write).
- Possibilidade de criar novas visões dos dados sem migração (replay).
- Operar com a infraestrutura já decidida (PostgreSQL via CloudNativePG, Kafka).
- Compreender o padrão a fundo, independentemente da ferramenta usada no ambiente-alvo.

## Opções consideradas

1. Event sourcing no agregado de pagamento, com **event store próprio em PostgreSQL**
2. Event sourcing com **banco de eventos dedicado** (KurrentDB, antigo EventStoreDB)
3. Event sourcing com **framework CQRS/ES da JVM** (Axon Framework + Axon Server)
4. Manter estado mutável + outbox (decisão original da ADR-0021)
5. Event sourcing em **todos** os agregados do sistema

## Decisão

**Escolhida: opção 1.** Event sourcing **somente no agregado de pagamento**, com event store próprio sobre PostgreSQL, implementado como módulo `eventstore` da biblioteca interna `kotlin-commons`, sem framework.

### Escopo

| Usa event sourcing | Continua com estado tradicional |
|---|---|
| Pagamento (criação, autorização, captura, expiração, cancelamento, estornos, liquidação, divergências) | Registros de idempotência da API, configuração de merchants e roteamento, checkpoints, dados pessoais (cofre de PII) |

### Modelo de armazenamento

```sql
create table event_store.events (
  global_position      bigint generated always as identity primary key,
  transaction_id       xid8        not null default pg_current_xact_id(),
  stream_id            text        not null,          -- payment-{paymentId}
  stream_version       int         not null,          -- 1, 2, 3...
  event_id             uuid        not null unique,
  event_type           text        not null,          -- PaymentCaptured
  event_schema_version smallint    not null,          -- para upcasting
  payload              jsonb       not null,
  metadata             jsonb       not null,          -- correlation_id, causation_id, command_id,
                                                      -- actor, idempotency_key, traceparent
  recorded_at          timestamptz not null default now(),
  unique (stream_id, stream_version)
);

create table event_store.checkpoints (
  subscription  text   primary key,                  -- ex.: projection.payment_summary
  last_tx_id    xid8   not null,
  last_position bigint not null,
  updated_at    timestamptz not null default now()
);
```

### Regras de escrita

1. **Um stream por pagamento:** `payment-{paymentId}`.
2. **Append com versão esperada:** o comando carrega o agregado (lê o stream), valida a transição na máquina de estados (`sealed class` + `when` exaustivo), produz eventos e grava com `stream_version = versão_lida + n`. Violação da constraint única = **conflito de concorrência** → recarregar e reexecutar o comando (até 3 tentativas), nunca sobrescrever.
3. **Eventos são fatos no passado** (`PaymentCaptured`, não `CapturePayment`) e **nunca são alterados nem apagados**, com a exceção controlada do crypto-shredding descrito abaixo.
4. **Estado = fold dos eventos:** `fun evolve(state: PaymentState, event: PaymentEvent): PaymentState` é pura e coberta por testes de propriedade.
5. **Decisão separada de evolução:** `fun decide(command, state): List<PaymentEvent>` contém as regras (Decider pattern), o que torna o domínio testável sem banco no esquema *given eventos / when comando / then eventos*.

### Catálogo inicial de eventos de domínio

| Evento | Transição |
|---|---|
| `PaymentInitiated` | → CREATED |
| `PixChargeIssued` / `CardAuthorizationRequested` | CREATED → PENDING |
| `ProviderRouted` / `ProviderFallbackTriggered` | (sem mudança de estado; registra decisão de roteamento) |
| `PaymentAuthorized` | PENDING → AUTHORIZED |
| `PaymentCaptured` | PENDING/AUTHORIZED → CAPTURED |
| `PaymentFailed` | CREATED/PENDING → FAILED |
| `PaymentExpired` | PENDING → EXPIRED |
| `PaymentCanceled` | AUTHORIZED → CANCELED |
| `PaymentRefunded` (com valor) | CAPTURED/PARTIALLY_REFUNDED → PARTIALLY_REFUNDED/REFUNDED |
| `SettlementConfirmed` | (registra liquidação) |
| `ReconciliationDiscrepancyDetected` | (registra divergência) |

### Leitura: subscriptions e ordenação global

Sequências do PostgreSQL **não garantem ordem de commit**: uma transação com `global_position` 10 pode confirmar depois de outra com 11, e um leitor que já passou do 11 perderia o 10. Por isso as subscriptions leem apenas eventos de transações **já visíveis para todos**:

```sql
select * from event_store.events
where (transaction_id, global_position) > (:last_tx_id, :last_position)
  and transaction_id < pg_snapshot_xmin(pg_current_snapshot())
order by transaction_id, global_position
limit :batch;
```

Cada subscription grava seu checkpoint **na mesma transação** do efeito que produz (read model), o que dá efeito exatamente-uma-vez dentro do PostgreSQL.

### Subscriptions definidas

| Subscription | Efeito | Substitui |
|---|---|---|
| `integration-publisher` | Traduz eventos de domínio em **eventos de integração** Avro (ADR-0016) e publica no Kafka; idempotente por `event_id` | O relay da outbox: **o event store é a outbox** |
| `projection.payment_summary` | Read model para listagens e buscas por merchant, status e período | A tabela `payments` |
| `projection.ledger` | Lançamentos contábeis em partidas dobradas (autorizado, capturado, estornado, liquidado) | O ledger mutável |
| `projection.provider_metrics` | Agregados por provedor para o roteamento | — |
| `projection.business_metrics` | Agregados de negócio por minuto, hora e dia para os painéis (adicionada pela [ADR-0033](0033-visualizacao-de-negocio-em-tempo-real.md)) | Painéis de negócio sobre telemetria |

### Consistência de leitura

- `GET /payments/{id}` **reidrata o agregado a partir do stream** (consistência forte; streams curtos, tipicamente 5–20 eventos).
- Listagens e buscas usam projeções (consistência eventual, atraso monitorado).
- Respostas de comandos retornam o estado calculado após o append, sem depender de projeções.

### Eventos de domínio × eventos de integração

- **Domínio:** gravados no event store em JSONB, modelo interno livre para evoluir; nunca saem do serviço.
- **Integração:** contrato público no Kafka em Avro, com compatibilidade verificada no registry (ADR-0016); mapeamento explícito na subscription `integration-publisher`.
- Essa separação impede que mudanças no modelo interno quebrem consumidores.

### Evolução de eventos (versionamento)

- `event_schema_version` em cada evento; **upcasters** convertem versões antigas para a atual na leitura.
- Mudanças compatíveis (campo novo com padrão) incrementam a versão; mudanças semânticas criam **novo tipo de evento**.
- Eventos gravados nunca são reescritos para migrar formato.

### Dados pessoais (LGPD)

- Eventos **não** carregam dados pessoais em claro: só identificadores (`payer_ref`) e tokens de cartão.
- Dados do pagador ficam em um **cofre de PII** (tabela própria, cifrada por chave por titular via mecanismo *transit* do OpenBao).
- Pedido de exclusão = destruir a chave do titular (**crypto-shredding**): os eventos permanecem íntegros e os dados ficam ilegíveis.

### Idempotência

- `Idempotency-Key` na API continua (ADR-0021, item 1).
- Comandos originados de eventos externos (ex.: `ProviderPaymentConfirmed` do Kafka) carregam `command_id` derivado do `event_id` de origem, gravado em `metadata.causation_id`. Reprocessamento é detectado pela máquina de estados (transição já aplicada) e pela presença do `causation_id` no stream.

### Snapshots

Não utilizados: streams de pagamento são curtos. **Gatilho:** p99 de carregamento de agregado > 20 ms ou streams com mais de 100 eventos.

### Operação

- **Rebuild de projeção (blue/green):** criar `payment_summary_v2`, reprocessar do início com nova subscription, comparar contagens e somas, trocar a leitura e remover a v1.
- **Métricas:** latência de append, taxa de conflitos de concorrência, atraso por subscription (posições e segundos), duração de rebuild, tamanho de streams.
- **Traces:** `traceparent` em `metadata` e spans das subscriptions ligados (*span links*) ao trace que originou o evento.
- **Crescimento:** particionamento de `events` por mês de `recorded_at` quando o volume justificar.

### Alternativa dedicada

Um spike com **KurrentDB** está previsto na fase F8 para comparar ergonomia e operação com um banco de eventos dedicado, sem mudar a decisão atual.

## Consequências

- ✅ Auditoria completa e consultas temporais nativas; o stream explica cada estado.
- ✅ Fim do dual write e da outbox separada: evento e estado são a mesma escrita.
- ✅ Novas projeções sem migração de dados (replay).
- ✅ Domínio testável sem infraestrutura (given/when/then sobre eventos).
- ⚠️ Mais conceitos para dominar e operar: projeções, checkpoints, upcasting, rebuild.
- ⚠️ Consistência eventual em listagens; exige atenção na API e monitoramento do atraso.
- ⚠️ Ordenação global no PostgreSQL exige a técnica de visibilidade por transação; implementar errado perde eventos silenciosamente (coberto por testes de concorrência dedicados).
- ⚠️ Erros de modelagem de eventos são permanentes; revisão de catálogo de eventos passa a ser parte obrigatória das specs.
- 🔁 Revisitar o armazenamento (KurrentDB ou outro) se throughput de append, recursos de subscription ou operação de projeções se tornarem gargalo.

## Prós e contras das opções

### Event store próprio em PostgreSQL
- ✅ Reaproveita CNPG (HA, backup, PITR); transações ACID com read models no mesmo banco.
- ✅ Ensina os fundamentos (concorrência otimista, ordenação, checkpoints).
- ❌ Subscriptions, upcasting e rebuild precisam ser implementados e testados.

### KurrentDB
- ✅ Feito para o padrão: streams, subscriptions persistentes e projeções nativas.
- ❌ Mais um banco para operar; read models ficam em outro banco (sem transação conjunta); licenciamento das versões recentes a validar.

### Axon Framework + Axon Server
- ✅ CQRS/ES completo e popular na JVM; sagas e roteamento de comandos prontos.
- ❌ Muito opinativo e invasivo no domínio; recursos do servidor em edição comercial; esconde os fundamentos.

### Estado mutável + outbox
- ✅ Mais simples; menos conceitos.
- ❌ Não reflete o ambiente-alvo; auditoria paralela pode divergir do estado.

### Event sourcing em todos os agregados
- ✅ Modelo uniforme.
- ❌ Custo sem benefício em dados de configuração e controle; complexidade desnecessária.
