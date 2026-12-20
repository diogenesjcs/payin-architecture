# ADR-0015: Apache Kafka (KRaft) operado por Strimzi

- **Status:** Aceita
- **Data:** 2026-12-20
- **Relacionadas:** ADR-0016, ADR-0021

## Contexto e problema

Eventos de pagamento (criado, capturado, estornado), confirmações de provedores e alimentação da conciliação exigem mensageria durável, com ordenação por chave e possibilidade de reprocessar o histórico.

## Direcionadores

- Ordenação por chave (`payment_id`) e retenção para replay.
- Consumer groups para escalar consumidores.
- Padrão dominante em plataformas de pagamento orientadas a eventos.
- Operação declarativa no Kubernetes.

## Opções consideradas

1. Apache Kafka (modo KRaft) via Strimzi
2. RabbitMQ
3. Redpanda
4. NATS JetStream

## Decisão

**Escolhida: Kafka via Strimzi** (KRaft, sem ZooKeeper). Em dev: 1 broker; em hml: 3 brokers, para exercitar `min.insync.replicas` e replicação. Tópicos e usuários declarados como CRDs (`KafkaTopic`, `KafkaUser`) no repositório gitops. Convenções:

- Tópicos `payin.<dominio>.<evento>.v<N>` (ex.: `payin.payment.captured.v1`).
- Chave = `payment_id`; produtor idempotente com `acks=all`.
- Tópicos de *retry* e *DLQ* por consumidor.

## Consequências

- ✅ Replay de eventos; reprocessamento após bugs.
- ✅ Tópicos e ACLs como código.
- ⚠️ ~1,5 GB por broker; 3 brokers só no perfil `full`.
- ⚠️ Entrega *at-least-once*: consumidores obrigatoriamente idempotentes (ADR-0021).

## Prós e contras das opções

### Kafka + Strimzi
- ✅ Padrão de mercado; operador maduro (CNCF); KRaft simplifica a topologia.
- ❌ Pesado; muitos parâmetros.

### RabbitMQ
- ✅ Roteamento flexível; leve.
- ❌ Sem log retido nem replay no modelo clássico; menos usado para event sourcing/streaming.

### Redpanda
- ✅ API Kafka; leve e rápido.
- ❌ Licença não totalmente aberta; operação diferente do Kafka real.

### NATS JetStream
- ✅ Muito leve; simples.
- ❌ Baixa adoção em pagamentos; ecossistema de conectores e schemas menor.
