# ADR-0036: Versões fixadas no código, verificadas na entrada de cada fase

- **Status:** Aceita · entrada por bloco na [ADR-0039](0039-roadmap-condensado-e-sdd-por-bloco.md)
- **Data:** 2026-12-21
- **Relacionadas:** ADR-0028, ADR-0029, ADR-0034, ADR-0035, ADR-0039

> **Nota (2026-12-21, [ADR-0039](0039-roadmap-condensado-e-sdd-por-bloco.md)):** sem etapa `Fn.0`, a regra 1 vale por bloco: cada componente recebe a versão estável mais recente no plano do bloco que o introduz. O Renovate (regra 4) fica na F5, a antiga F8.

## Contexto e problema

O plano cita dezenas de componentes (kind, Kubernetes, charts, GitLab, Keycloak, JDK, Spring Boot, Go, operadores), mas não fixa versões. Sem regra, cada sessão escolhe versões diferentes, e o ambiente deixa de ser reproduzível. Ao mesmo tempo, fixar versões em documentos não funciona: o documento diverge do que está instalado.

## Direcionadores

- Reprodutibilidade: recriar o ambiente gera exatamente as mesmas versões.
- Uma fonte só: a versão que roda é a versão escrita.
- Atualização automatizável por ferramentas de mercado (Renovate).
- Versões atuais ao começar cada fase, sem perseguir lançamentos no meio dela.

## Opções consideradas

1. **Versões no código**, verificadas na entrada de cada fase e, depois, atualizadas pelo Renovate
2. Tabela de versões em documento do repositório de arquitetura
3. Sempre a versão mais recente, sem fixar (`latest`)

## Decisão

**Escolhida: versões no código (opção 1).**

### Onde cada versão é fixada

| Tipo | Arquivo | Repositório |
|---|---|---|
| Ferramentas da estação (kind, kubectl, helm, task, OpenTofu, JDK, Go, k6, glab...) | `mise.toml`, lido pelo gerenciador de versões mise | `platform/infra` |
| Imagens do plano corporativo | `compose.yaml`, com tag e digest | `platform/infra` |
| Kubernetes do kind | `kind/cluster.yaml`, com digest da imagem do nó | `platform/infra` |
| Providers do OpenTofu | `.terraform.lock.hcl` e `required_providers` | `platform/infra` |
| Charts e operadores | `targetRevision` das Applications | `platform/gitops` |
| Kotlin, Spring Boot e bibliotecas | Catálogo do Gradle (`gradle/libs.versions.toml`) | serviços e `libs/*` |
| Go e módulos | `go.mod` (diretivas `go` e `toolchain`) | serviços Go |
| Spec Kit e preset | Tag na instalação e no `preset add`, registrada no `task doctor` | `platform/infra`, cada repositório |

### Regras

1. **Na entrada de cada fase** (etapa `Fn.0`, ADR-0035), cada componente novo da fase recebe a versão estável mais recente, fixada no código. A versão escolhida e o link das notas de lançamento ficam no comentário de fechamento da issue.
2. **Durante a fase**, versões não mudam, exceto por correção de segurança ou bug que bloqueie a etapa.
3. **Os documentos do repositório de arquitetura não fixam versões**, exceto as que formam comandos de instalação de ferramentas de processo (como o Spec Kit no [processo SDD](../sdd-process.md)), revisadas quando a ADR correspondente é anotada.
4. **O Renovate** (F8) passa a abrir os MRs de atualização. Até lá, a verificação é manual na entrada de cada fase.
5. **`task doctor`** compara as versões instaladas com as fixadas e falha se divergirem.

## Consequências

- ✅ Ambiente reproduzível: `task up` em outra máquina instala as mesmas versões.
- ✅ Atualizações revisadas por MR, como qualquer mudança.
- ✅ Formatos (`mise.toml`, catálogo do Gradle, `go.mod`, lock do OpenTofu) que o Renovate entende sem configuração extra.
- ⚠️ Até a F8, as versões envelhecem durante a fase e são verificadas só na entrada da seguinte.
- ⚠️ Mais uma ferramenta na estação (mise).
- 🔁 Antecipar o Renovate se as verificações manuais começarem a consumir sessões inteiras.

## Prós e contras das opções

### Versões no código
- ✅ Fonte única; automatizável.
- ❌ Versões espalhadas por vários repositórios; a visão consolidada vem do `task doctor` e dos MRs do Renovate.

### Tabela em documento
- ✅ Visão consolidada num lugar.
- ❌ Diverge do que está instalado; duas fontes para manter.

### Sempre a mais recente
- ✅ Nada a manter.
- ❌ Recriações geram ambientes diferentes; mudanças incompatíveis aparecem sem aviso, no meio de uma etapa.
