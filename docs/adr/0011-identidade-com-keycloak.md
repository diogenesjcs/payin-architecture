# ADR-0011: Identidade centralizada com Keycloak

- **Status:** Aceita
- **Data:** 2026-12-20
- **Relacionadas:** ADR-0012, ADR-0028

## Contexto e problema

Empresas usam um provedor de identidade central para: SSO das ferramentas internas (SCM, GitOps, observabilidade), autenticação de clientes da API e identidade entre serviços. É preciso um IdP OIDC/OAuth2 completo e gratuito.

## Direcionadores

- Padrões OIDC/OAuth2 completos (authorization code + PKCE, client credentials, token exchange).
- SSO para GitLab, Argo CD e SigNoz.
- Configuração como código.
- Adoção no mercado.

## Opções consideradas

1. Keycloak
2. Authentik
3. Zitadel
4. Dex

## Decisão

**Escolhida: Keycloak**, no plano corporativo, com dois realms:

- `corp`: pessoas (grupos `payin-devs`, `payin-oncall`, `platform-admins`) e SSO das ferramentas.
- `payin`: clientes da API (merchants) e service accounts dos serviços, com scopes por operação (`payments:write`, `payments:read`, `refunds:write`).

Realms, clients, grupos e scopes são declarados em OpenTofu (ADR-0028).

## Consequências

- ✅ Um login para todas as ferramentas; RBAC por grupo.
- ✅ Exercita OAuth2 de ponta a ponta: emissão, validação, scopes, expiração e rotação de chaves (JWKS).
- ⚠️ JVM consome ~0,7–1 GB.
- ⚠️ Mais um serviço crítico: se cair, logins e emissão de tokens param (os tokens já emitidos continuam válidos até expirar).

## Prós e contras das opções

### Keycloak
- ✅ O IdP open source mais adotado; recursos completos; provider OpenTofu maduro.
- ❌ Pesado; UI administrativa complexa.

### Authentik
- ✅ UI moderna, bom para SSO de ferramentas.
- ❌ Menos comum como IdP de API em empresas.

### Zitadel
- ✅ Moderno, multi-tenant, leve.
- ❌ Menor adoção corporativa; menos material de referência.

### Dex
- ✅ Muito leve; ótimo como federador.
- ❌ Não é um IdP completo (sem gestão rica de usuários e clients).
