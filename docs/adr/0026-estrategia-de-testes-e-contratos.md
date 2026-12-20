# ADR-0026: Estratégia de testes e testes de contrato com Pact

- **Status:** Aceita
- **Data:** 2026-12-20
- **Relacionadas:** ADR-0006, ADR-0016, ADR-0024, ADR-0025

## Contexto e problema

Serviços em linguagens diferentes, comunicando-se por HTTP e por eventos, com regras financeiras críticas. É preciso definir quais tipos de teste existem, onde rodam e o que garantem, evitando depender de ambientes compartilhados frágeis para detectar quebras.

## Direcionadores

- Confiança para deploy contínuo.
- Feedback rápido no merge request.
- Detecção de quebra de contrato antes da integração.

## Opções consideradas

1. Pirâmide: unidade + integração com Testcontainers + contrato (Pact) + smoke/E2E mínimo + carga + caos
2. Ênfase em testes E2E em ambiente compartilhado
3. Apenas unidade e integração

## Decisão

**Escolhida: opção 1.**

| Nível | Ferramenta | Onde roda | Garante |
|---|---|---|---|
| Unidade | JUnit 5/Kotest/MockK; `testing` (Go) | MR | Regras de domínio, máquina de estados, cálculos de dinheiro |
| Propriedade | Kotest property testing | MR | Invariantes (ex.: soma de estornos ≤ valor capturado) |
| Integração | Testcontainers (Postgres, Kafka, Valkey) | MR (runner `integration`) | Repositórios, outbox, consumidores idempotentes |
| Arquitetura | ArchUnit | MR | Domínio não depende de infraestrutura |
| Contrato HTTP | Pact (consumer-driven) + Pact Broker | MR + `can-i-deploy` antes do deploy | orchestrator ↔ provider-gateway compatíveis |
| Contrato de eventos | Compatibilidade de schema no registry | MR | Eventos Avro não quebram consumidores |
| Smoke | Testes HTTP pós-deploy | Após sync do Argo (dev/hml) | Serviço no ar e fluxo feliz funcionando |
| Carga | k6 | hml (manual) | Latência e capacidade (ADR-0025) |
| Caos | Scripts de falha (matar pods, primário do banco, provedor lento via simulador) | hml (manual) | Padrões da ADR-0021 sob falha |

## Consequências

- ✅ A maioria das quebras é detectada no MR, sem ambiente compartilhado.
- ✅ `can-i-deploy` impede deploy de versão incompatível.
- ⚠️ Pact Broker é mais um componente (leve, ~300 MB).
- ⚠️ Testes de integração exigem DinD (ADR-0006).

## Prós e contras das opções

### Pirâmide com contratos
- ✅ Rápida, confiável, escala com o número de serviços.
- ❌ Exige disciplina para manter contratos.

### Ênfase em E2E
- ✅ Testa o sistema real.
- ❌ Lento, instável, falhas difíceis de diagnosticar.

### Só unidade e integração
- ✅ Simples.
- ❌ Quebras entre serviços só aparecem após o deploy.
