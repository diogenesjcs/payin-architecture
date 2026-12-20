# ADR-0009: Borda com Gateway API e Envoy Gateway

- **Status:** Aceita
- **Data:** 2026-12-20
- **Relacionadas:** ADR-0010, ADR-0030

## Contexto e problema

O tráfego externo (API pública, webhooks de provedores, UIs das ferramentas) precisa entrar no cluster com TLS, roteamento por host e caminho, limites de taxa e, idealmente, validação de JWT na borda.

O controlador de Ingress mais usado historicamente (ingress-nginx) foi aposentado pela comunidade Kubernetes, com manutenção encerrada em 2026. A API recomendada para novos projetos é a **Gateway API**.

## Direcionadores

- API padrão e com futuro (Gateway API).
- Recursos de borda: rate limiting, autenticação JWT, retries, timeouts.
- Projeto ativo, sob fundação neutra.

## Opções consideradas

1. Envoy Gateway (implementação da Gateway API)
2. Traefik (Gateway API + IngressRoute)
3. ingress-nginx (Ingress clássico)
4. Gateway do Istio

## Decisão

**Escolhida: Envoy Gateway**, com `Gateway`/`HTTPRoute` padrão e políticas de extensão (`SecurityPolicy` para JWT, `BackendTrafficPolicy` para rate limit, retries e circuit breaking).

## Consequências

- ✅ Aprende-se a API que substitui o Ingress.
- ✅ Validação de JWT e rate limiting declarativos na borda.
- ✅ Caminho natural para um mesh baseado em Envoy, se adotado no futuro (ADR-0030).
- ⚠️ Políticas avançadas usam CRDs específicos da implementação.

## Prós e contras das opções

### Envoy Gateway
- ✅ Gateway API completa; Envoy é o proxy mais difundido em malhas e gateways.
- ❌ Mais recente que alternativas clássicas; documentação ainda evoluindo.

### Traefik
- ✅ Simples, bom dashboard.
- ❌ Muitos recursos dependem de CRDs próprios; menos comum em ambientes de pagamentos.

### ingress-nginx
- ✅ Extremamente conhecido.
- ❌ Aposentado; sem correções de segurança; não deve ser base de projeto novo.

### Gateway do Istio
- ✅ Integrado ao mesh.
- ❌ Traz o Istio inteiro antes de existir necessidade.
