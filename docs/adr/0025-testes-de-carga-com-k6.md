# ADR-0025: Testes de carga com k6

- **Status:** Aceita
- **Data:** 2026-12-20
- **Relacionadas:** ADR-0019, ADR-0027

## Contexto e problema

É preciso validar capacidade e latência (ex.: p99 < 300 ms a 200 req/s de criação de cobranças) e observar o comportamento sob estresse (saturação de pool, lag de consumidores, fallback entre provedores). Os testes devem rodar no pipeline, contra hml, com critérios objetivos de aprovação.

## Direcionadores

- Testes versionados como código.
- Thresholds que aprovam ou reprovam o pipeline.
- Métricas no mesmo backend de observabilidade.
- Execução distribuída no cluster.

## Opções consideradas

1. k6 + k6-operator
2. Gatling (DSL Kotlin/Java)
3. JMeter
4. Locust

## Decisão

**Escolhida: k6**, com scripts no repositório `quality/load-tests`, executados como `TestRun` (k6-operator) disparados por job manual após a promoção para hml. Métricas enviadas via OpenTelemetry para o SigNoz, correlacionadas com traces dos serviços durante o teste.

Cenários padrão: *smoke*, *load* (carga nominal), *stress* (até degradar), *spike* (pico súbito) e *soak* (longa duração, perfil `full`). Cada cenário com thresholds (p95/p99, taxa de erro, checks de negócio como "nenhuma cobrança duplicada").

## Consequências

- ✅ Teste de carga como estágio do pipeline, com reprovação automática.
- ✅ Visão simultânea de carga gerada e comportamento interno no mesmo backend.
- ⚠️ Scripts em JavaScript/TypeScript, não em Kotlin.
- ⚠️ Gerador e sistema dividem a mesma máquina: os números servem para comparação relativa entre versões, não como capacidade absoluta.

## Prós e contras das opções

### k6
- ✅ Leve, scripts simples, thresholds nativos, operador para Kubernetes, saída OTel.
- ❌ Outra linguagem no projeto.

### Gatling
- ✅ DSL em Kotlin; relatórios excelentes.
- ❌ Mais pesado (JVM); integração com Kubernetes e observabilidade menos direta na edição gratuita.

### JMeter
- ✅ Muito conhecido.
- ❌ Planos em XML/GUI; difícil versionar e revisar.

### Locust
- ✅ Python simples.
- ❌ Menor eficiência por gerador; menos comum em times JVM/Go.
