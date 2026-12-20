# ADR-0033: Visualização de negócio em tempo real e histórica com Grafana sobre projeções

- **Status:** Aceita
- **Data:** 2026-12-20
- **Relacionadas:** ADR-0019, ADR-0032, ADR-0014, ADR-0011, ADR-0007

## Contexto e problema

O SigNoz (ADR-0019) mostra a saúde **técnica**: latência, erros, traces, mapa de serviços. Ele não responde às perguntas de **negócio**: quanto foi aprovado na última hora e por qual provedor, onde os pagamentos estão parados, se a queda de aprovação começou depois de um deploy, como hoje se compara com a semana passada.

É preciso ver o estado do sistema inteiro **do ponto de vista do negócio**: como as partes se comunicam (merchant → orquestrador → provedores → conciliação), os indicadores quantitativos e a evolução no tempo. A visão deve ser intuitiva, em tempo real e com histórico.

## Direcionadores

- **Números de negócio corretos**: o painel não pode divergir do ledger. Métrica aproximada serve para alerta, não para TPV.
- Tempo real (segundos) **e** histórico longo, de preferência em uma fonte só.
- Recortes livres, inclusive por merchant, sem estourar a cardinalidade das métricas de telemetria.
- Visual de fluxo: o desenho do negócio com números ao vivo, não só gráficos de linha.
- Painéis como código, provisionados por GitOps (ADR-0007).
- Não contradizer a ADR-0019 nem duplicar alertas.
- Custo baixo de memória.

## Opções consideradas

1. **Grafana OSS lendo projeções de negócio no PostgreSQL** (alertas continuam no SigNoz)
2. Grafana OSS lendo o ClickHouse do SigNoz e o PostgreSQL
3. Somente painéis do SigNoz alimentados por métricas OTel de negócio
4. Ferramenta de BI (Metabase ou Superset) sobre as projeções
5. Torre de controle própria (app web consumindo eventos por streaming)

## Decisão

**Escolhida: opção 1.** O event sourcing (ADR-0032) torna a projeção a melhor fonte para números de negócio, que ficam exatos, reconstruíveis e com atraso de segundos. O Grafana é usado **só como camada de visualização**: não armazena telemetria, então a decisão da ADR-0019 (sem a pilha Loki/Tempo/Mimir) continua válida.

### Duas fontes, cada uma com um papel

| | Projeção `business_metrics` (PostgreSQL) | Métricas OTel de negócio (SigNoz) |
|---|---|---|
| Papel | **Fonte dos painéis**: tempo real e histórico | **Fonte dos alertas** e da correlação com traces |
| Origem | Subscription sobre o event store | Contadores emitidos pelo orquestrador após o append confirmado |
| Precisão | Exata: checkpoint na mesma transação, efeito exatamente-uma-vez | Aproximada: reinícios e reentregas distorcem contadores |
| Atraso | Segundos (atraso da subscription, monitorado) | Segundos |
| Dimensões | Livres, inclusive merchant | Só de baixa cardinalidade (método, provedor, categoria de recusa) |
| Retenção | Minuto: 35 dias · hora e dia: permanente · reconstruível do zero | Curta (retenção do SigNoz) |

A redundância é intencional. Se a projeção parar, o painel congela, mas o painel de atraso mostra isso e os alertas continuam vindo das métricas OTel. Se a telemetria falhar, os números de negócio continuam corretos.

### Projeção `business_metrics`

Nova subscription `projection.business_metrics` (ADR-0032), no esquema `analytics` do banco de read models:

```sql
-- agregados por minuto (particionado por dia, retenção de 35 dias)
create table analytics.payment_flow_minute (
  bucket        timestamptz not null,      -- date_trunc('minute', occurred_at)
  method        text not null,             -- pix | card
  provider      text not null,             -- psp | acquirer_a | acquirer_b | none
  stage         text not null,             -- initiated | issued | authorized | captured | failed | expired | canceled | refunded | settled | fallback
  reason        text not null default '',  -- categoria de recusa ou de fallback (enum fechado)
  merchant_id   text not null,
  events        bigint not null,
  amount_minor  bigint not null,           -- soma em centavos
  primary key (bucket, method, provider, stage, reason, merchant_id)
);
-- payment_flow_hour e payment_flow_day: mesmo formato, permanentes, mantidos pela mesma subscription
```

- O tempo do bucket é o tempo de negócio do evento (`occurred_at`), não o de processamento. Um rebuild reproduz exatamente os mesmos números.
- Durações (criação → confirmação Pix, criação → captura) saem de colunas de tempo em `payment_summary`, com `percentile_cont` por período. Não é preciso histograma pré-agregado.
- O estado em voo (pagamentos por status, pendentes há mais de N minutos) é consultado em `payment_summary`.
- `provider_metrics` continua existindo, mas só para o roteamento. Os painéis usam `business_metrics`.
- Uma métrica de negócio nova é uma nova coluna ou tabela mais um rebuild blue/green: ela nasce com o histórico completo.

### Métricas OTel de negócio

- Emitidas no caminho do comando, **depois** do append confirmado, nunca na tentativa. Não são emitidas pela projeção: assim os alertas continuam funcionando mesmo com a projeção parada. Os nomes seguem o catálogo em [métricas de negócio](../business-metrics.md).
- Atributos proibidos: `merchant_id`, `payment_id`, valores, documentos. O Collector descarta atributos fora da lista permitida.
- Os alertas de negócio ficam no SigNoz junto com os SLOs, com um só canal de on-call. Exemplos: taxa de aprovação de um provedor abaixo de 85% por 5 minutos, taxa de fallback acima de 10%, divergência de conciliação.

### Grafana

- **Implantação:** Helm, pelo Argo CD, no namespace de observabilidade. Endereço `insights.localtest.me`. Dados internos do Grafana em SQLite com volume persistente.
- **Acesso:** SSO pelo Keycloak (OIDC, disponível no OSS). O grupo `payin-business` tem papel Viewer e `payin-eng` tem Editor. Edição pela UI fica desabilitada fora do ambiente dev.
- **Fontes de dados**, provisionadas como código:
  - PostgreSQL pelo serviço **somente leitura** do CloudNativePG (`-ro`; usa a réplica quando ela existe), com o usuário `grafana_reader` limitado ao esquema `analytics` e a views de `payment_summary` sem dados pessoais. Credencial via External Secrets.
  - Links de detalhamento para o SigNoz (serviço, intervalo e atributos na URL). O Grafana não consulta o ClickHouse.
- **Painéis como código:** JSON versionado no repositório gitops, carregado pelo sidecar do chart por ConfigMap, com validação de JSON no CI. Atualização a cada 5 s nos painéis ao vivo.
- **Anotações:** o Argo CD notifications registra cada sync como anotação. Execuções do k6 e de caos também viram anotações. Uma queda de aprovação aparece no mesmo gráfico que o deploy que a causou.

### Painéis

1. **Mapa do fluxo de negócio**: painel *Canvas* com o desenho merchant → orquestrador → PSP / adquirente A / adquirente B → conciliação. A espessura da conexão representa o volume por minuto e a cor representa a taxa de aprovação (verde ≥ 95%, amarelo ≥ 85%, vermelho abaixo). Cada caixa mostra pendentes antigos, fallbacks e divergências. Clicar leva ao painel do provedor ou ao SigNoz. Também serve em modo quiosque (TV da "sala de guerra").
2. **Funil do pagamento**: criado → emitido → autorizado → capturado → liquidado, com os desvios (recusado, expirado, cancelado, estornado). É a máquina de estados da ADR-0032 com números reais, por método e provedor.
3. **KPIs com histórico**: TPV, quantidade, ticket médio, taxa de aprovação, conversão Pix, taxa de fallback, tempo de confirmação (p50/p95), motivos de recusa, estornos e divergências. Comparação com o dia anterior e a semana anterior e variável de merchant.
4. **Saúde dos dados**: atraso de cada subscription (posições e segundos, de `checkpoints`) e horário do último evento processado. Fica no topo de todo painel ao vivo, para que um painel parado nunca pareça um sistema saudável.

## Consequências

- ✅ Os números do painel são os mesmos do ledger e da conciliação, com uma fonte só para tempo real e histórico.
- ✅ Métricas novas nascem com histórico completo (replay); recortes por merchant sem risco de cardinalidade.
- ✅ Visão de negócio entendível por quem não lê traces; correlação direta com deploys e testes.
- ✅ O SigNoz continua sendo o único lugar de alertas e investigação técnica.
- ⚠️ Mais um componente com SSO e painéis para manter (~0,3 GB de RAM).
- ⚠️ Consultas do Grafana no PostgreSQL: exigem índices nos buckets, uso do serviço somente leitura e atenção ao intervalo de atualização.
- ⚠️ No perfil `core` não há réplica: o serviço `-ro` cai no primário, o que é aceitável na escala local.
- ⚠️ Duas definições de cada KPI (projeção e OTel) podem divergir. O catálogo define as duas e um teste compara os totais após a carga.
- ⚠️ Substitui o item "Negócio" dos painéis da ADR-0019: painéis de negócio passam para o Grafana e os alertas de negócio permanecem no SigNoz.
- 🔁 Revisitar se o volume tornar as consultas caras (avaliar TimescaleDB ou um banco analítico como destino da projeção) ou se a torre de controle própria (F8) substituir o mapa.

## Prós e contras das opções

### Grafana sobre projeções no PostgreSQL
- ✅ Números exatos e reconstruíveis; tempo real e histórico na mesma fonte.
- ✅ Painel *Canvas* para o fluxo, anotações, variáveis e painéis como código maduros.
- ❌ Mais uma ferramenta; atraso da projeção precisa ser exibido sempre.

### Grafana lendo o ClickHouse do SigNoz e o PostgreSQL
- ✅ Tempo real direto da telemetria, sem depender da projeção.
- ❌ O esquema de tabelas do SigNoz é interno, sem contrato, e muda entre versões.
- ❌ Duas fontes com números diferentes no mesmo painel.

### Somente SigNoz
- ✅ Nenhum componente novo; alertas e painéis juntos.
- ❌ Sem painel de fluxo; números aproximados; histórico limitado à retenção da telemetria; sem recorte por merchant.

### Metabase ou Superset
- ✅ Excelentes para análises ad hoc e histórico; amigáveis para quem não é técnico.
- ❌ Não são tempo real nem mostram fluxo; Superset é pesado para o orçamento local.

### Torre de controle própria
- ✅ O visual mais intuitivo possível; poderia animar o próprio modelo C4 (componentes React do LikeC4) com dados ao vivo; boa peça de portfólio.
- ❌ É um produto inteiro para construir e manter. Fica como evolução opcional na F8.
