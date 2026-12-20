# ADR-0029: Polyrepo em grupo GitLab com templates de CI compartilhados

- **Status:** Aceita
- **Data:** 2026-12-20
- **Relacionadas:** ADR-0005, ADR-0007, ADR-0024

## Contexto e problema

O sistema tem serviços em duas linguagens, bibliotecas internas, contratos, infraestrutura, configuração de ambientes e testes de carga. É preciso decidir como distribuir isso em repositórios.

## Direcionadores

- Ciclo de vida e pipeline independentes por serviço.
- Padronização sem copiar e colar.
- Fidelidade à organização corporativa (times donos de repositórios).

## Opções consideradas

1. Polyrepo em grupo GitLab, com templates de CI e bibliotecas compartilhadas
2. Monorepo único
3. Monorepo por linguagem

## Decisão

**Escolhida: polyrepo**, organizado assim:

```
payin/
├── architecture            # este repositório: ADRs, visão, roadmap
├── platform/
│   ├── infra               # compose, kind, OpenTofu, Taskfile
│   ├── gitops              # apps do Argo CD, values por ambiente, dashboards, alertas
│   ├── ci-templates        # jobs reutilizáveis (include:), inclusive spec-check
│   ├── speckit-payin       # preset payin-base do Spec Kit (ADR-0034)
│   └── charts              # chart base service-base
├── contracts/
│   ├── events              # schemas Avro
│   └── api                 # OpenAPI das APIs públicas
├── libs/
│   └── kotlin-commons      # Money, idempotência, segurança, observabilidade
├── services/
│   ├── payment-orchestrator   # Kotlin
│   ├── provider-gateway       # Go
│   ├── provider-simulator     # Go
│   └── reconciliation         # Go
└── quality/
    └── load-tests          # k6
```

Cada repositório tem `constitution.md`, `specs/`, `docs/adr/` (decisões locais), `README.md` e `CODEOWNERS`.

## Consequências

- ✅ Pipelines independentes e rápidos; permissões por repositório.
- ✅ Exercita versionamento e publicação de bibliotecas e templates internos.
- ⚠️ Mudanças transversais exigem MRs em vários repositórios.
- ⚠️ Atualização de dependências internas: automatizada com bot de atualização (Renovate) em evolução futura.

## Prós e contras das opções

### Polyrepo
- ✅ Autonomia, pipelines simples, fiel a muitas empresas.
- ❌ Coordenação entre repositórios.

### Monorepo
- ✅ Mudanças atômicas; visão única.
- ❌ CI com detecção de mudanças e ferramentas de build específicas; menos comum no cenário-alvo.

### Monorepo por linguagem
- ✅ Ferramental único por repositório.
- ❌ Mistura ciclos de vida de serviços diferentes sem os benefícios do monorepo completo.
