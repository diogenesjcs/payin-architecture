# ADR-0017: Cache e deduplicação com Valkey

- **Status:** Aceita
- **Data:** 2026-12-20
- **Relacionadas:** ADR-0021

## Contexto e problema

O receptor de webhooks precisa deduplicar entregas repetidas em milissegundos, antes de publicar no Kafka. O orchestrator pode precisar de cache de tokens e de consultas a provedores. É preciso um armazenamento chave-valor em memória com TTL.

## Direcionadores

- Operações atômicas com TTL (`SET NX EX`).
- Protocolo compatível com clientes Redis (Kotlin e Go).
- Licença aberta.

## Opções consideradas

1. Valkey
2. Redis
3. Deduplicação apenas no Postgres (constraint única)

## Decisão

**Escolhida: Valkey** (fork de licença BSD, compatível com o protocolo Redis), 1 instância por ambiente. O Valkey é uma **otimização de caminho rápido**; a garantia final de idempotência continua no Postgres (constraint única), ver ADR-0021.

## Consequências

- ✅ Deduplicação barata na borda; clientes Redis padrão funcionam.
- ✅ Licença aberta sob fundação neutra.
- ⚠️ Perda do Valkey não pode causar duplicidade: por isso a constraint no banco é obrigatória.

## Prós e contras das opções

### Valkey
- ✅ Compatível, aberto, ativo.
- ❌ Divergência futura de recursos em relação ao Redis.

### Redis
- ✅ Referência histórica; mais material.
- ❌ Licenciamento mudou duas vezes nos últimos anos (hoje AGPL nas versões novas); risco de governança.

### Só Postgres
- ✅ Um componente a menos; consistência forte.
- ❌ Carga extra no banco em picos de webhooks; não exercita o padrão de duas camadas comum em produção.
