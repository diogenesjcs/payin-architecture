# ADR-0008: Empacotamento de aplicações com Helm

- **Status:** Aceita
- **Data:** 2026-12-20
- **Relacionadas:** ADR-0007

## Contexto e problema

Os serviços precisam de manifestos Kubernetes parametrizados por ambiente. Componentes de terceiros (operadores, observabilidade) já são distribuídos majoritariamente como charts.

## Direcionadores

- Reaproveitamento entre serviços (um padrão de deployment para todos).
- Parametrização por ambiente.
- Compatibilidade com charts de terceiros e com Argo CD.

## Opções consideradas

1. Helm com um *chart base* corporativo reutilizado por todos os serviços
2. Kustomize (base + overlays)
3. Manifestos YAML puros

## Decisão

**Escolhida: Helm**, com um chart de biblioteca `service-base` (Deployment, Service, HTTPRoute, HPA, PDB, ServiceMonitor/OTel, probes, securityContext restritivo) publicado no registry do GitLab. Cada serviço declara só seus `values` por ambiente no repositório gitops.

## Consequências

- ✅ Padrões de segurança e operação garantidos em um lugar (golden path).
- ✅ Mesmo mecanismo para charts próprios e de terceiros.
- ⚠️ Templates Go em YAML são verbosos e difíceis de depurar; mitigado com `helm lint`, `helm template` e testes de schema (`values.schema.json`) no CI.

## Prós e contras das opções

### Helm com chart base
- ✅ Versionamento e distribuição de pacotes; ecossistema dominante.
- ❌ Complexidade de templates.

### Kustomize
- ✅ Sem templates; patches declarativos.
- ❌ Reaproveitamento entre muitos serviços é mais trabalhoso; não substitui charts de terceiros.

### YAML puro
- ✅ Transparente.
- ❌ Duplicação massiva entre serviços e ambientes.
