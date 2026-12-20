# ADR-0006: GitLab Runner com executor Kubernetes

- **Status:** Aceita
- **Data:** 2026-12-20
- **Relacionadas:** ADR-0005, ADR-0026

## Contexto e problema

Os pipelines precisam de executores. A escolha define isolamento entre jobs, como rodar testes de integração com contêineres (Testcontainers) e quanto o ambiente se parece com runners corporativos.

## Direcionadores

- Isolamento por job e limites de recursos.
- Suporte a Testcontainers.
- Fidelidade a runners corporativos (normalmente em Kubernetes).

## Opções consideradas

1. Executor Kubernetes (runner instalado via Helm no cluster kind)
2. Executor Docker (runner em compose, com acesso ao socket do Docker do host)
3. Executor shell

## Decisão

**Escolhida: executor Kubernetes**: cada job vira um pod com `requests/limits`. Jobs de integração usam um serviço Docker-in-Docker (`docker:dind`) privilegiado, restrito por tag de runner (`integration`).

## Consequências

- ✅ Jobs isolados, com limites de CPU e memória, iguais aos de produção.
- ✅ Exercita cache distribuído, service accounts e afinidade de pods.
- ⚠️ DinD privilegiado é necessário para Testcontainers; aceito localmente e isolado por tag.
- ⚠️ Pull de imagens a cada job: mitigado com cache de imagens no nó e um proxy de dependências do GitLab.

## Prós e contras das opções

### Executor Kubernetes
- ✅ Escalável, isolado, fiel.
- ❌ Configuração mais complexa; DinD privilegiado.

### Executor Docker
- ✅ Simples; Testcontainers funciona via socket.
- ❌ Montar o socket do host dá ao job controle total do Docker; isolamento fraco.

### Executor shell
- ✅ Mais rápido.
- ❌ Sem isolamento; estado vaza entre jobs; nada corporativo.
