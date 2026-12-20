# ADR-0003: Ambiente local em dois planos: corporativo e runtime

- **Status:** Aceita
- **Data:** 2026-12-20

## Contexto e problema

Todo o ambiente deve rodar em uma única estação (Windows 11, 32 GB RAM, 12 núcleos, Docker com WSL2), mas reproduzir a topologia de uma empresa: ferramentas centrais (SCM, CI, IdP, cofre de segredos) separadas dos clusters onde as aplicações rodam.

## Direcionadores

- Fidelidade à topologia corporativa.
- Caber em ~24 GB de RAM.
- Desempenho de I/O e compatibilidade de scripts.
- Reprodutibilidade total.

## Opções consideradas

1. Dois planos: ferramentas corporativas em docker compose + cluster Kubernetes para runtime
2. Tudo dentro do cluster Kubernetes
3. Tudo em docker compose, sem Kubernetes
4. Máquinas virtuais separadas (ex.: Vagrant)

## Decisão

**Escolhida: dois planos**, operados a partir de uma distro **Ubuntu 24.04 no WSL2** (não do PowerShell), com limite de memória do WSL ajustado para 24 GB.

- **Plano corporativo** (compose): GitLab CE, Keycloak, OpenBao, SonarQube, Pact Broker.
- **Plano de runtime** (kind): gateway, GitOps, operadores de dados, observabilidade, runners de CI e aplicações.

## Consequências

- ✅ Reflete a realidade: o cluster consome serviços centrais via rede, como consumiria em produção.
- ✅ Recriar o cluster não destrói repositórios, usuários e segredos.
- ✅ Sistema de arquivos Linux nativo (repositórios em `~/`, não em `/mnt/c`), com I/O muito mais rápido.
- ⚠️ Duas formas de operar (compose e Kubernetes).
- ⚠️ Conectividade entre os planos exige rede Docker compartilhada e DNS consistente.

## Prós e contras das opções

### Dois planos
- ✅ Fidelidade; ciclo de vida independente; falha do cluster não derruba o SCM.
- ❌ Mais configuração de rede.

### Tudo no Kubernetes
- ✅ Uma só forma de operar.
- ❌ GitLab no cluster é pesado e frágil; recriar o cluster vira destruir tudo; topologia irreal.

### Só docker compose
- ✅ Simples e leve.
- ❌ Não exercita Kubernetes, GitOps, operadores e probes, que são o dia a dia em produção.

### VMs separadas
- ✅ Isolamento máximo.
- ❌ Sobrecarga de memória proibitiva; provisionamento lento.
