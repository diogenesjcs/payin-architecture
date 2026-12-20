# ADR-0031: Diagramas de arquitetura como código com LikeC4

- **Status:** Aceita
- **Data:** 2026-12-20
- **Relacionadas:** ADR-0001, ADR-0002

## Contexto e problema

A visão de arquitetura usava diagramas Mermaid desenhados à mão, um por imagem. Cada diagrama repetia elementos e relacionamentos, sem garantia de consistência entre eles, e a qualidade visual de diagramas C4 grandes em Mermaid é limitada. É preciso um **modelo único** do qual saiam todas as visões (contexto, containers, implantação, fluxos), com navegação interativa e publicação estática.

## Direcionadores

- Modelo único: uma mudança se reflete em todas as visões.
- Qualidade visual e navegação (zoom, drill-down, busca, detalhes do elemento).
- Publicação estática e gratuita (GitHub Pages), gerada no CI.
- Texto versionado, revisável em merge request e legível por LLMs (SDD).

## Opções consideradas

1. LikeC4
2. Structurizr DSL
3. Mermaid (C4 e flowcharts)
4. PlantUML com C4-PlantUML
5. Ferramentas de desenho (arquivos de diagrama editados visualmente)

## Decisão

**Escolhida: LikeC4.** O modelo fica em [`c4/`](../../c4/):

| Arquivo | Conteúdo |
|---|---|
| `specification.c4` | Tipos de elementos, relacionamentos, nós de implantação e tags |
| `model.c4` | Pessoas, sistemas, containers e relacionamentos |
| `views.c4` | Visões estáticas e dinâmicas (fluxos) |
| `deployment.c4` | Topologia de implantação local |

O workflow `.github/workflows/pages.yml` valida o modelo em todo PR e publica o site estático no GitHub Pages a cada push na `main`. As imagens em `docs/images/c4/` são instantâneos gerados por `npm run c4:snapshots` para leitura direta no GitHub; a fonte da verdade é o modelo.

Diagramas de **sequência e de estados** continuam em Mermaid dentro dos Markdown, porque são locais a um documento e o GitHub os renderiza nativamente.

## Consequências

- ✅ Consistência entre visões garantida pelo modelo.
- ✅ Site navegável com drill-down de sistema → containers e visões dinâmicas com modo sequência.
- ✅ Validação do modelo no CI evita diagramas quebrados.
- ⚠️ Mais uma DSL e uma dependência Node no repositório de arquitetura.
- ⚠️ Instantâneos PNG podem ficar desatualizados se não forem regenerados junto com o modelo.
- 🔁 Revisitar se for necessário compartilhar o modelo com ferramentas que só leem Structurizr.

## Prós e contras das opções

### LikeC4
- ✅ Modelo + visões em DSL; layout automático de boa qualidade; site estático pronto; visões dinâmicas e de implantação.
- ❌ Comunidade menor que a de Structurizr e Mermaid.

### Structurizr DSL
- ✅ Referência do modelo C4; muito maduro.
- ❌ Publicação estática e visual interativo exigem ferramentas adicionais; layout menos refinado sem ajuste manual.

### Mermaid
- ✅ Renderização nativa no GitHub; zero ferramental.
- ❌ Sem modelo compartilhado entre diagramas; C4 grande fica ilegível.

### PlantUML + C4-PlantUML
- ✅ Muito difundido; bom para documentação estática.
- ❌ Sem modelo único nem navegação; visual datado.

### Ferramentas de desenho
- ✅ Controle visual total.
- ❌ Não é código revisável; diverge da realidade rapidamente.
