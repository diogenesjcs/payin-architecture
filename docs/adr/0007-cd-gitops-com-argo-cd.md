# ADR-0007: Entrega contínua por GitOps com Argo CD

- **Status:** Aceita
- **Data:** 2026-12-20
- **Relacionadas:** ADR-0008, ADR-0027

> **Nota (2026-12-22):** o CI nunca escreve direto na `main` do `gitops`. Em dev, o pipeline abre o MR e faz o merge; em hml, só abre, e uma pessoa aceita (spec `007-golden-path-platform` do `payin-infra`).

## Contexto e problema

É preciso definir como as versões chegam aos ambientes: o CI aplica direto no cluster (push) ou o cluster reconcilia a partir de um repositório declarativo (pull/GitOps).

## Direcionadores

- Auditabilidade: quem mudou o quê e quando, em cada ambiente.
- Detecção e correção de drift.
- Credenciais do cluster fora do CI.
- Visualização do estado das aplicações.

## Opções consideradas

1. Argo CD
2. Flux
3. Push pelo CI (`helm upgrade` no pipeline)

## Decisão

**Escolhida: Argo CD**, no padrão *app of apps*, lendo o repositório `platform/gitops`. O CI apenas atualiza a tag da imagem no repositório gitops (commit em dev; merge request para hml). Inclui a própria plataforma (operadores, observabilidade) como aplicações do Argo.

## Consequências

- ✅ O Git é a fonte da verdade de cada ambiente; rollback = revert.
- ✅ O CI não precisa de credenciais de admin do cluster.
- ✅ Interface visual do estado e da saúde dos recursos, com SSO via Keycloak.
- ⚠️ Um repositório e um fluxo a mais (bump de tag).
- ⚠️ Segredos não podem ir para o Git: resolvidos pelo External Secrets (ADR-0013).

## Prós e contras das opções

### Argo CD
- ✅ UI rica, RBAC, SSO, ApplicationSets; muito adotado.
- ❌ Mais componentes e memória que o Flux.

### Flux
- ✅ Leve, modular, nativo em CRDs.
- ❌ Sem UI própria equivalente; menos visual para aprendizado e demonstração.

### Push pelo CI
- ✅ Simples e imediato.
- ❌ Sem detecção de drift; credenciais privilegiadas no CI; estado real fica implícito.
