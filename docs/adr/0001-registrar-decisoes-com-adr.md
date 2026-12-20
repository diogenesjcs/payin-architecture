# ADR-0001: Registrar decisões arquiteturais com ADRs (MADR)

- **Status:** Aceita
- **Data:** 2026-12-20

## Contexto e problema

O projeto envolve dezenas de escolhas de tecnologia com trade-offs reais. Sem registro, o motivo das escolhas se perde, decisões são rediscutidas e o LLM usado no desenvolvimento não tem como respeitar restrições que só existem na cabeça de quem decidiu.

## Direcionadores

- Rastreabilidade do *porquê*, não só do *o quê*.
- Formato legível por pessoas e por LLMs (texto versionado no Git).
- Prática difundida no mercado.

## Opções consideradas

1. ADRs em Markdown no formato MADR
2. Documento único de arquitetura (wiki)
3. RFCs longas por decisão
4. Sem registro formal

## Decisão

**Escolhida: ADRs em MADR**, uma decisão por arquivo, numeradas, imutáveis após aceitas (mudanças geram nova ADR que substitui a anterior).

## Consequências

- ✅ Histórico auditável; o contexto de cada decisão alimenta as specs e os prompts do SDD.
- ✅ Revisão por merge request, igual a código.
- ⚠️ Disciplina para escrever ADR antes de mudar a direção.

## Prós e contras das opções

### ADRs em MADR
- ✅ Leve, padronizado, com seções de opções e prós e contras.
- ✅ Diff e revisão no Git.
- ❌ Visão global depende de um índice mantido à mão.

### Documento único (wiki)
- ✅ Leitura linear.
- ❌ Fica desatualizado; perde o histórico das alternativas descartadas.

### RFCs longas
- ✅ Profundidade para decisões grandes.
- ❌ Pesado demais para a maioria das escolhas.

### Sem registro
- ✅ Zero custo inicial.
- ❌ Decisões implícitas e não revisáveis; inviabiliza SDD.
