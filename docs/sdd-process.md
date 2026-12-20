# Processo SDD (Spec-Driven Development)

Decisão registrada na [ADR-0002](adr/0002-spec-driven-development.md).

## Artefatos por repositório

```
<repo>/
├── constitution.md          # princípios inegociáveis (lidos em toda geração de código)
├── docs/adr/                # decisões locais do repositório
└── specs/
    └── 001-pix-charge/
        ├── spec.md          # O QUÊ e POR QUÊ — sem tecnologia
        ├── plan.md          # COMO — arquitetura, contratos, dados, decisões locais
        ├── contracts/       # OpenAPI, schemas Avro, exemplos
        ├── tasks.md         # tarefas pequenas, ordenadas e verificáveis
        └── checklist.md     # critérios de aceite e revisão
```

## Fluxo

```mermaid
flowchart LR
    c["constitution.md"] -.-> s
    s["spec.md<br/>histórias, critérios Given/When/Then,<br/>casos de borda"] --> r1{"revisão<br/>humana"}
    r1 --> p["plan.md<br/>arquitetura, contratos,<br/>modelo de dados"]
    p --> r2{"revisão<br/>humana"}
    r2 --> t["tasks.md<br/>tarefas atômicas<br/>com teste associado"]
    t --> i["implementação<br/>1 tarefa = 1 commit"]
    i --> mr["merge request<br/>referencia spec e tarefas"]
```

1. **Constituição:** escrita uma vez por repositório. Inclui os padrões da [ADR-0021](adr/0021-padroes-de-consistencia-de-pagamentos.md) (idempotência, dinheiro em unidades mínimas) e da [ADR-0032](adr/0032-event-sourcing-do-pagamento.md) (eventos imutáveis, versão esperada, separação domínio × integração), padrões de teste, segurança (nada sensível em logs) e observabilidade.
2. **Spec:** sem nomes de tecnologia. Toda spec de pagamento lista explicitamente casos de borda (duplicidade, timeout, ordem de eventos, falha parcial, valores-limite) e o **catálogo de eventos de domínio** que a feature cria ou altera, já que eventos gravados são permanentes, e o impacto no [catálogo de métricas de negócio](business-metrics.md).
3. **Plano:** traduz a spec para a arquitetura existente; referencia ADRs; define contratos antes do código; registra decisões locais.
4. **Tarefas:** cada uma pequena o bastante para um commit revisável, com o teste que prova sua conclusão. Ordem: contratos → testes → implementação.
5. **Implementação assistida:** o LLM executa uma tarefa por vez com constituição, spec e plano como contexto; a pessoa revisa cada diff.
6. **Fechamento:** o MR referencia `specs/NNN`; mudanças de comportamento posteriores atualizam a spec no mesmo MR.

## Regras

- Spec não aprovada → nenhum código.
- Divergência entre código e spec é bug, de um ou de outro.
- Decisão que afeta mais de um repositório → ADR neste repositório.
- Decisão local de um serviço → ADR no repositório do serviço, referenciada no `plan.md`.

## Exemplo de critério de aceite

```gherkin
Cenário: requisição repetida com a mesma chave de idempotência
  Dado uma cobrança Pix criada com Idempotency-Key "abc-123" e valor 1500 BRL centavos
  Quando o cliente reenvia a mesma requisição com a mesma chave e o mesmo corpo
  Então a resposta é idêntica à original
  E existe apenas uma cobrança registrada

Cenário: mesma chave com corpo diferente
  Dado uma cobrança criada com Idempotency-Key "abc-123"
  Quando o cliente envia a mesma chave com valor 2000
  Então a resposta é 422 com código "IDEMPOTENCY_KEY_REUSED"
```
