# ADR-0018: Simulação de serviços de nuvem (S3/SQS)

- **Status:** Aceita
- **Data:** 2026-12-20
- **Relacionadas:** ADR-0014

## Contexto e problema

Plataformas reais usam serviços gerenciados de nuvem: armazenamento de objetos para arquivos de liquidação e backups, filas para tarefas assíncronas. Sem nuvem pública, é preciso simular APIs compatíveis para que o código use os SDKs reais.

## Direcionadores

- Compatibilidade com a API S3 (e, opcionalmente, SQS) usando SDKs oficiais.
- Leveza.
- Estabilidade de licença.

## Opções consideradas

1. LocalStack (emulador de múltiplos serviços de nuvem)
2. Servidor S3 open source dedicado (ex.: SeaweedFS ou Garage)
3. Servidor S3 open source que deixou de distribuir binários e imagens gratuitamente
4. Não simular (usar volume de disco)

## Decisão

**Escolhida: LocalStack** para S3 e SQS, porque um único componente cobre os dois serviços com os SDKs oficiais. Os backups do Postgres e os arquivos de liquidação usam o mesmo endpoint.

**Ressalva:** as condições da edição gratuita do LocalStack mudaram recentemente. Na fase F3 as condições serão validadas; se forem inaceitáveis, o S3 passa para **SeaweedFS** (Apache 2.0) e o SQS é descartado em favor do Kafka. A troca afeta só configuração (endpoint), não código.

## Consequências

- ✅ Código de produção usa SDKs reais; troca de ambiente = troca de endpoint.
- ⚠️ Risco de licenciamento monitorado (gatilho de revisão acima).
- ⚠️ Emulação não reproduz latência nem limites reais da nuvem.

## Prós e contras das opções

### LocalStack
- ✅ Vários serviços em um contêiner; muito usado em testes.
- ❌ Condições da edição gratuita instáveis.

### SeaweedFS / Garage
- ✅ Licença aberta estável; S3 real e performático.
- ❌ Só armazenamento de objetos.

### Servidor S3 que encerrou a distribuição gratuita
- ✅ Era o padrão de fato.
- ❌ Sem imagens oficiais mantidas; descartado.

### Volume de disco
- ✅ Simples.
- ❌ O código não usaria a API real; baixa fidelidade.
