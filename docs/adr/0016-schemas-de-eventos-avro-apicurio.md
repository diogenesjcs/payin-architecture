# ADR-0016: Schemas de eventos em Avro com Apicurio Registry

- **Status:** Aceita
- **Data:** 2026-12-20
- **Relacionadas:** ADR-0015, ADR-0026

## Contexto e problema

Eventos são contratos entre serviços em linguagens diferentes (Kotlin e Go). Sem schema, mudanças quebram consumidores silenciosamente. É preciso formato tipado, evolução controlada e validação de compatibilidade.

## Direcionadores

- Compatibilidade verificável (backward/forward) antes do deploy.
- Suporte em Kotlin/JVM e Go.
- Registry com licença aberta.

## Opções consideradas

1. Avro + Apicurio Registry
2. Protobuf + Apicurio Registry
3. JSON Schema + registry
4. JSON sem schema

## Decisão

**Escolhida: Avro + Apicurio Registry**, com regra de compatibilidade `BACKWARD` por padrão. Os schemas vivem em um repositório de contratos (`contracts/events`), publicados pelo CI; classes Kotlin geradas no build; Go usa geração de código a partir dos mesmos `.avsc`. A compatibilidade é validada no pipeline (job `schema-check`) antes do merge.

## Consequências

- ✅ Quebra de contrato detectada no merge request, não em produção.
- ✅ Payload compacto; schema evolui com valores padrão.
- ⚠️ Tooling Avro em Go é menos ergonômico que na JVM.
- ⚠️ Mensagens binárias: depuração exige ferramenta que leia o registry.

## Prós e contras das opções

### Avro + Apicurio
- ✅ Combinação tradicional no ecossistema Kafka/JVM; registry Apache 2.0 com API compatível com outros registries.
- ❌ Ergonomia em Go.

### Protobuf + Apicurio
- ✅ Excelente em Go e para gRPC.
- ❌ Menos comum em pipelines Kafka de empresas JVM; evolução por números de campo exige disciplina.

### JSON Schema
- ✅ Legível; fácil de depurar.
- ❌ Payload maior; validação de compatibilidade menos robusta.

### JSON sem schema
- ✅ Zero cerimônia.
- ❌ Contratos implícitos; quebras silenciosas.
