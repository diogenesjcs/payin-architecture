# ADR-0022: Serviços de borda e jobs em Go, biblioteca padrão primeiro

- **Status:** Aceita
- **Data:** 2026-12-20
- **Relacionadas:** ADR-0020, ADR-0023

## Contexto e problema

Go é a linguagem minoritária, usada onde se destaca: serviços de borda de alto throughput (recepção de webhooks, adaptadores de provedores), simuladores e jobs batch. É preciso definir até onde ir com frameworks e qual estrutura de projeto adotar.

## Direcionadores

- Código Go idiomático (simples, explícito, poucas dependências).
- Desempenho e binários pequenos.
- Observabilidade e graceful shutdown padronizados.

## Opções consideradas

1. Biblioteca padrão primeiro (`net/http` com roteamento nativo, `log/slog`) + bibliotecas pontuais
2. Framework web completo (estilo Gin/Echo/Fiber)
3. Replicar arquitetura em camadas da JVM (DI framework, muitas camadas)

## Decisão

**Escolhida: biblioteca padrão primeiro.**

- HTTP: `net/http` (roteamento com método e padrões nativos); middlewares como funções.
- Logs: `log/slog` em JSON com `trace_id`.
- Banco: `pgx`. Kafka: cliente definido na spec do serviço.
- Config: variáveis de ambiente com struct tipada.
- Concorrência: `context.Context` em toda fronteira de I/O; `errgroup`; worker pools com canais limitados.
- Layout: `cmd/<app>`, `internal/...` por domínio; interfaces pequenas, definidas por quem consome.
- Erros como valores, com `errors.Is/As` e *wrapping*; sem `panic` em fluxo normal.
- Testes: `testing` + tabelas, `httptest`, Testcontainers-Go; `golangci-lint` no CI.
- Graceful shutdown: sinal → parar de aceitar → drenar → fechar recursos, respeitando `terminationGracePeriodSeconds`.

## Consequências

- ✅ Aprende-se Go como é escrito em produção, não "Java em Go".
- ✅ Poucas dependências; superfície de vulnerabilidades pequena.
- ⚠️ Mais código manual (validação, roteamento avançado) do que com frameworks.

## Prós e contras das opções

### Biblioteca padrão primeiro
- ✅ Idiomático, estável, sem lock-in.
- ❌ Menos conveniências prontas.

### Framework completo
- ✅ Produtividade inicial.
- ❌ APIs próprias e incompatíveis com `net/http` em alguns casos; menos transferível.

### Camadas no estilo JVM
- ✅ Familiar para quem vem de C#/Java.
- ❌ Antipadrão em Go; indireção sem benefício.
