# ADR-0021: Padrões de consistência: idempotência, outbox e máquina de estados

- **Status:** Aceita · itens 2 e 4 substituídos pela [ADR-0032](0032-event-sourcing-do-pagamento.md)
- **Data:** 2026-12-20
- **Relacionadas:** ADR-0014, ADR-0015, ADR-0017, ADR-0032

> **Nota (2026-12-20):** com a adoção de event sourcing no agregado de pagamento ([ADR-0032](0032-event-sourcing-do-pagamento.md)), o **event store passa a ser a outbox** (item 2) e o estado deixa de ser uma linha atualizada com *optimistic locking* para ser derivado dos eventos, com concorrência controlada por versão esperada do stream (item 4). Os demais itens continuam válidos.

## Contexto e problema

Em pagamentos, os modos de falha comuns de sistemas distribuídos (timeouts, retentativas, mensagens duplicadas ou fora de ordem, quedas entre "gravar no banco" e "publicar evento") viram **cobranças duplicadas ou dinheiro perdido**. É preciso um conjunto de padrões obrigatórios para todos os serviços.

## Direcionadores

- Nenhuma cobrança duplicada; nenhum evento perdido.
- Tolerância a entrega *at-least-once* e fora de ordem.
- Auditabilidade de cada mudança de estado.

## Opções consideradas

1. Transactional outbox + consumidores idempotentes + máquina de estados explícita + chave de idempotência na API
2. Dual write (gravar no banco e publicar no Kafka na sequência)
3. Transações distribuídas (2PC/XA)
4. Event sourcing completo

## Decisão

**Escolhida: opção 1**, com estas regras (incluídas na constituição de cada repositório):

1. **Chave de idempotência na API:** `Idempotency-Key` obrigatório em `POST`. Armazenado com hash do corpo e resposta; repetição com o mesmo corpo devolve a mesma resposta; com corpo diferente devolve `422`. Retenção de 24 h.
2. ~~**Transactional outbox:**~~ *(substituído pela ADR-0032: o event store é a outbox)* mudança de estado e evento gravados **na mesma transação**; um relay publica no Kafka (`FOR UPDATE SKIP LOCKED`, em lotes) e marca como enviado.
3. **Consumidores idempotentes:** tabela `processed_events (consumer, event_id)` com constraint única, gravada na mesma transação do efeito.
4. **Máquina de estados explícita** *(persistência substituída pela ADR-0032: transições viram eventos; concorrência por versão esperada do stream)*: transições válidas codificadas (`sealed class` + `when` exaustivo); transição inválida é ignorada e registrada (evento atrasado), nunca aplicada; *optimistic locking* por versão.
5. **Dinheiro em unidades mínimas** (`Long` de centavos + moeda ISO 4217); nunca ponto flutuante.
6. **Classificação de erros de provedor:** *retentável* (timeout, 5xx) com backoff exponencial e jitter; *definitivo* (recusa) sem retentativa; *desconhecido* (timeout após envio) vai para **consulta de status** antes de qualquer nova tentativa.
7. **Resiliência no roteamento:** timeout budget por chamada, circuit breaker por provedor, fallback para provedor secundário somente quando o erro garante que a operação não foi efetivada.
8. **Conciliação como rede de segurança:** divergências entre liquidação do provedor e estado interno são detectadas diariamente e geram eventos para tratamento.

## Consequências

- ✅ Consistência eventual garantida sem transações distribuídas.
- ✅ Padrões testáveis: cenários de duplicidade e desordem viram testes automatizados e de caos.
- ⚠️ Latência extra entre a mudança de estado e o evento (intervalo do relay); aceitável (< 1 s).
- ⚠️ Tabelas de controle (outbox, processed_events, idempotency) exigem limpeza periódica.

## Prós e contras das opções

### Outbox + idempotência + estados
- ✅ Padrão consolidado da indústria; usa só Postgres e Kafka.
- ❌ Mais código de infraestrutura (mitigado pela lib interna).

### Dual write
- ✅ Simples.
- ❌ Queda entre as duas escritas perde eventos ou publica eventos de transações revertidas.

### 2PC/XA
- ✅ Atomicidade forte.
- ❌ Kafka não participa de XA; acoplamento e indisponibilidade em cascata.

### Event sourcing completo
- ✅ Auditoria total; replay de estado.
- ❌ Complexidade alta (projeções, versionamento de eventos) desproporcional ao escopo.
