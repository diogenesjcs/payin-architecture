# ADR-0027: Ambientes, branching e promoção

- **Status:** Aceita
- **Data:** 2026-12-20
- **Relacionadas:** ADR-0007, ADR-0025, ADR-0026

> **Nota (2026-12-21, bloco F1.2, spec `003-corp-tools` do `payin-infra`):** o GitLab CE não tem aprovação obrigatória de MR, que é recurso pago. A `main` é protegida contra push direto e force push, o merge é só por MR e sempre squash, e a aprovação é possível e visível, mas não bloqueia. A regra "pipeline verde obrigatório" é ligada pelo bloco que traz o pipeline de cada projeto: num projeto sem pipeline, ela bloquearia todos os MRs.

## Contexto e problema

É preciso definir quantos ambientes existem, como o código flui da branch até eles e como uma versão é promovida com controle e rastreabilidade.

## Direcionadores

- Integração contínua de verdade (branches curtas).
- Promoção auditável e reversível.
- Caber na máquina.

## Opções consideradas

1. Trunk-based + promoção da mesma imagem entre ambientes via repositório gitops
2. GitFlow (develop/release/main) com build por ambiente
3. Ambiente único

## Decisão

**Escolhida: trunk-based com promoção de imagem imutável.**

- **Branches:** `main` protegida; branches curtas `feat/NNN-...` alinhadas às specs (`specs/NNN-...`); MR com pipeline verde e aprovação obrigatória; squash merge.
- **Commits:** Conventional Commits; versão semântica e changelog gerados automaticamente na `main`.
- **Ambientes** (namespaces no mesmo cluster):
  - `payin-dev`: deploy automático a cada merge na `main`.
  - `payin-hml`: promoção por MR no repositório gitops (aprovação manual), seguida de testes de carga e caos.
  - `payin-prd` (simulado, perfil `full`): promoção por MR com aprovação de outro grupo (`platform-admins`) e janela de mudança registrada.
- **Promoção:** o mesmo digest de imagem vai de dev → hml → prd; só os `values` mudam.
- **Feature flags:** comportamentos novos atrás de flags configuráveis por ambiente quando o deploy precisar preceder a ativação.

## Consequências

- ✅ "Build once, deploy many": o que foi testado é exatamente o que é promovido.
- ✅ Histórico de cada ambiente = histórico do repositório gitops.
- ⚠️ Ambientes compartilham o cluster: isolamento por namespace, quotas e NetworkPolicies, não por hardware.

## Prós e contras das opções

### Trunk-based + promoção
- ✅ Prática de times de alta performance; rastreável.
- ❌ Exige testes automatizados confiáveis e flags.

### GitFlow
- ✅ Familiar em empresas mais tradicionais.
- ❌ Branches longas, merges dolorosos, builds diferentes por ambiente.

### Ambiente único
- ✅ Leve.
- ❌ Não exercita promoção nem aprovações.
