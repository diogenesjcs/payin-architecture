# ADR-0020: Serviços de domínio em Kotlin com Spring Boot

- **Status:** Aceita
- **Data:** 2026-12-20
- **Relacionadas:** ADR-0021, ADR-0022, ADR-0023

> **Nota (2026-12-21):** a distribuição do JDK é o Eclipse Temurin ([ADR-0038](0038-distribuicao-do-jdk.md)).

> **Nota (2026-12-22):** o filtro de idempotência não entrou na `kotlin-commons` v0.1. Ele depende de onde a chave é guardada e vem com o event store (features 4.0 e 4.1).

## Contexto e problema

O núcleo de pagamentos (orchestrator) concentra regras de negócio, máquina de estados, transações e integrações. É preciso definir framework, runtime e build para os serviços Kotlin, que são a maioria.

## Direcionadores

- Adoção corporativa e ecossistema (segurança, dados, mensageria, observabilidade).
- Suporte a coroutines.
- Integração com Spring Security (resource server OAuth2), Kafka e Testcontainers.
- Build reprodutível.

## Opções consideradas

1. Spring Boot
2. Ktor
3. Quarkus
4. Micronaut

## Decisão

**Escolhida: Spring Boot** (linha 4.x) sobre **JDK 25 LTS**, com:

- **Build:** Gradle com Kotlin DSL, *version catalog* (`libs.versions.toml`), convention plugins compartilhados, toolchains.
- **Web:** Spring MVC com coroutines nos controllers onde houver I/O concorrente.
- **Segurança:** Spring Security OAuth2 Resource Server.
- **Mensageria:** Spring for Apache Kafka.
- **Migrações:** Flyway.
- **Resiliência:** Resilience4j (circuit breaker, retry, bulkhead, time limiter).
- **Testes:** JUnit 5 + Kotest assertions + MockK + Testcontainers; ArchUnit para regras de dependência entre camadas.
- **Lib interna** `kotlin-commons` (publicada no Package Registry): tipo `Money` em unidades mínimas, filtro de idempotência, configuração de segurança e observabilidade padrão.

## Consequências

- ✅ O stack JVM mais encontrado em empresas; ampla documentação.
- ✅ Kotlin traz null safety, `data class`, `sealed class`/`when` exaustivo para a máquina de estados.
- ⚠️ Startup e memória maiores que Go (~300–500 MB por serviço); limites ajustados no chart.
- ⚠️ Parte do ecossistema Spring é pensada primeiro para Java; exige cuidado com classes `open` (plugin `kotlin-spring`) e nulabilidade.

## Prós e contras das opções

### Spring Boot
- ✅ Ecossistema incomparável; padrão de mercado.
- ❌ "Mágica" de configuração; consumo de memória.

### Ktor
- ✅ Kotlin idiomático, leve, coroutines nativas.
- ❌ Tudo precisa ser montado (segurança, dados, mensageria); menos comum em empresas.

### Quarkus
- ✅ Startup rápida, imagem nativa.
- ❌ Menor adoção com Kotlin; desvio do padrão de mercado.

### Micronaut
- ✅ DI em tempo de compilação, leve.
- ❌ Comunidade menor.
