# ADR-0014: PostgreSQL operado por CloudNativePG

- **Status:** Aceita
- **Data:** 2026-12-20
- **Relacionadas:** ADR-0021, ADR-0032

## Contexto e problema

Os pagamentos exigem banco relacional com transações ACID (intents, outbox e ledger na mesma transação). Em produção seria um serviço gerenciado com réplicas e failover; localmente é preciso reproduzir esse comportamento para testar resiliência.

## Direcionadores

- ACID e bom suporte a locks e `SKIP LOCKED` (relay do outbox).
- Alta disponibilidade e failover testáveis.
- Backup e restore declarativos.
- Imagens mantidas e licença aberta.

## Opções consideradas

1. PostgreSQL via operador CloudNativePG
2. PostgreSQL via chart genérico de um catálogo de terceiros
3. Outro operador de Postgres
4. MySQL

## Decisão

**Escolhida: CloudNativePG**, com um cluster por ambiente (1 primário + 1 réplica), um banco por serviço (sem banco compartilhado), PgBouncer gerenciado pelo operador e backups para o armazenamento S3 compatível (ADR-0018). Migrações de schema versionadas no repositório de cada serviço (Flyway no Kotlin).

## Consequências

- ✅ Failover automático demonstrável (derrubar o primário em teste de caos).
- ✅ Credenciais gerenciadas pelo operador; métricas nativas.
- ✅ Projeto da CNCF, imagens oficiais.
- ⚠️ Réplicas dobram o consumo; perfil `core` usa 1 instância em dev.

## Prós e contras das opções

### CloudNativePG
- ✅ Kubernetes-nativo, sem dependências externas; HA, backup e PITR declarativos.
- ❌ Curva de aprendizado de CRDs.

### Chart genérico de catálogo
- ✅ Instalação trivial.
- ❌ Um catálogo popular mudou recentemente sua política de distribuição de imagens gratuitas; risco de imagens sem atualização; HA limitada.

### Outro operador
- ✅ Opções maduras existem.
- ❌ Dependências extras (ex.: gerenciadores de HA externos) e menos atividade da comunidade.

### MySQL
- ✅ Muito usado.
- ❌ Postgres é a escolha mais frequente para novos sistemas financeiros; recursos como `SKIP LOCKED`, JSONB e tipos ricos favorecem o domínio.
