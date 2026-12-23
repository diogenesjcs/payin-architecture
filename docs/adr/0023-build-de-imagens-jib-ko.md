# ADR-0023: Imagens sem Dockerfile: Jib (Kotlin) e ko (Go)

- **Status:** Aceita
- **Data:** 2026-12-20
- **Relacionadas:** ADR-0006, ADR-0024

> **Nota (2026-12-22):** a imagem base Java é a Eclipse Temurin JRE, não-root, a mesma build da estação ([ADR-0038](0038-distribuicao-do-jdk.md)); não há distroless com ela.

## Contexto e problema

Os pipelines rodam em pods Kubernetes (ADR-0006). Construir imagens com Dockerfile exige daemon Docker privilegiado ou um builder sem daemon. A ferramenta sem daemon mais usada historicamente (Kaniko) teve o repositório original arquivado em 2025.

## Direcionadores

- Build sem daemon e sem privilégio.
- Imagens mínimas, reprodutíveis e não-root.
- Camadas otimizadas para cache.

## Opções consideradas

1. Jib (Gradle) para Kotlin e ko para Go
2. Dockerfile + Buildah/BuildKit rootless
3. Dockerfile + Kaniko (fork mantido pela comunidade)
4. Dockerfile + DinD

## Decisão

**Escolhida: Jib e ko.** Imagens base *distroless* (Java 25 e static), usuário não-root, tags por SHA do commit + versão semântica, digest registrado no repositório gitops. Assinatura de imagens (cosign) como evolução.

## Consequências

- ✅ Sem Dockerfile para manter; sem privilégio no job de build.
- ✅ Imagens pequenas, com menos CVEs; builds reprodutíveis.
- ⚠️ Menos flexível para imagens com dependências nativas incomuns (não previsto).
- ⚠️ Conhecimento de Dockerfile não é exercitado nos serviços (exercitado nas imagens de ferramentas do CI).

## Prós e contras das opções

### Jib + ko
- ✅ Nativos de cada ecossistema; rápidos; sem daemon.
- ❌ Customização limitada.

### Buildah/BuildKit rootless
- ✅ Dockerfile padrão; flexível.
- ❌ Configuração rootless mais complexa em pods.

### Kaniko (fork)
- ✅ Muito conhecido.
- ❌ Projeto original arquivado; futuro incerto.

### DinD
- ✅ Docker padrão.
- ❌ Privilegiado; lento; sem isolamento.
