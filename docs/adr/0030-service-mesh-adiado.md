# ADR-0030: Service mesh (mTLS)

- **Status:** Adiada
- **Data:** 2026-12-20
- **Relacionadas:** ADR-0009, ADR-0012

## Contexto e problema

Service meshes oferecem mTLS automático, políticas de tráfego, retries e telemetria entre serviços. São comuns em ambientes com exigências de criptografia em trânsito, mas acrescentam complexidade e consumo de recursos.

## Direcionadores

- Criptografia e identidade de workload entre serviços.
- Custo de memória e de operação.
- Valor de aprendizado no momento atual do projeto.

## Opções consideradas

1. Não adotar agora; reavaliar após a fase F7
2. Istio (modo ambient, sem sidecars)
3. Linkerd
4. Cilium (CNI com mTLS e observabilidade de rede)

## Decisão

**Adiada.** A autenticação entre serviços usa OAuth2 (ADR-0012) e NetworkPolicies. O mesh será reavaliado quando o sistema estiver completo e houver folga de memória.

**Gatilhos de revisão:** necessidade de mTLS como requisito; necessidade de *traffic shifting* (canary) que o gateway não atenda; folga de RAM ≥ 3 GB no perfil `full`.

## Consequências

- ✅ Menos componentes e memória durante a construção.
- ✅ A segurança de aplicação (JWT + scopes) é exercitada explicitamente.
- ⚠️ Tráfego interno sem criptografia no ambiente local.

## Prós e contras das opções

### Adiar
- ✅ Foco no domínio e na plataforma essencial.
- ❌ Lacuna de mTLS.

### Istio ambient
- ✅ Padrão mais difundido; ambient reduz custo de sidecars.
- ❌ Ainda pesado; muitos CRDs.

### Linkerd
- ✅ Leve e simples.
- ❌ Distribuição estável passou a ter condições comerciais para alguns usos.

### Cilium
- ✅ mTLS, NetworkPolicies avançadas e mapa de fluxos de rede.
- ❌ Troca do CNI do kind; complexidade de rede alta para o momento.
