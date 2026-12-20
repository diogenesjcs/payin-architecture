# ADR-0002: Desenvolvimento orientado a especificação (SDD)

- **Status:** Aceita · ferramenta definida na [ADR-0034](0034-sdd-com-github-spec-kit.md)
- **Data:** 2026-12-20
- **Relacionadas:** ADR-0001, ADR-0034

> **Nota (2026-12-20):** a [ADR-0034](0034-sdd-com-github-spec-kit.md) troca o "estilo Spec Kit" pela adoção da ferramenta GitHub Spec Kit (v1.5.1), com preset da organização, portões obrigatórios (`clarify`, `checklist`, `analyze`, `converge`), specs imutáveis após a entrega (flow-forward) e verificação no CI. A decisão de adotar SDD continua válida.

## Contexto e problema

O desenvolvimento será assistido por LLMs. Sem especificação, o modelo improvisa requisitos, ignora casos de borda (essenciais em pagamentos) e produz código difícil de revisar. É preciso um processo em que a intenção seja explícita, versionada e verificável antes da implementação.

## Direcionadores

- Qualidade e previsibilidade do código gerado.
- Revisão humana focada em intenção e casos de borda, não só em diff.
- Rastreabilidade requisito → tarefa → commit.
- Ferramental agnóstico ao assistente de código.

## Opções consideradas

1. SDD com estrutura no estilo Spec Kit (constituição → spec → plano → tarefas)
2. SDD com estrutura no estilo OpenSpec (propostas de mudança sobre specs vivas)
3. Desenvolvimento por prompts ad hoc ("vibe coding")
4. Processo tradicional sem LLM

## Decisão

**Escolhida: estrutura no estilo Spec Kit**, por ser a mais didática e explícita nas fases, com specs versionadas em `specs/NNN-nome/` em cada repositório e uma `constitution.md` por repositório com princípios inegociáveis. Detalhes em [sdd-process.md](../sdd-process.md).

## Consequências

- ✅ Casos de borda de pagamentos (duplicidade, timeout, ordem de eventos) ficam escritos antes do código.
- ✅ Tarefas pequenas e verificáveis reduzem alucinação e facilitam revisão.
- ✅ O histórico spec → plano → código serve como documentação viva.
- ⚠️ Mais tempo antes da primeira linha de código.
- ⚠️ Specs desatualizadas viram dívida: a spec deve ser alterada junto com o comportamento.
- 🔁 Revisitar se o modelo de *specs vivas* (OpenSpec) se mostrar melhor para evolução contínua de serviços já existentes.

## Prós e contras das opções

### Estilo Spec Kit
- ✅ Fases claras e separação o quê/porquê (spec) vs. como (plano).
- ✅ Constituição impõe princípios a toda geração de código.
- ❌ Mais artefatos por feature.

### Estilo OpenSpec
- ✅ Ótimo para mudanças incrementais em sistema existente (*deltas* de spec).
- ❌ Menos estrutura para projetos que começam do zero.

### Prompts ad hoc
- ✅ Rápido para protótipos.
- ❌ Não reprodutível; requisitos implícitos; revisão difícil.

### Sem LLM
- ✅ Controle total.
- ❌ Não reflete o processo de trabalho que se deseja praticar.
