# ADR-0012: Autenticação entre serviços com OAuth2 client credentials

- **Status:** Aceita
- **Data:** 2026-12-20
- **Relacionadas:** ADR-0011, ADR-0030

## Contexto e problema

Os serviços conversam entre si (orchestrator → provider-gateway) e recebem chamadas externas (clientes da API, webhooks de provedores). Cada caminho precisa de autenticação e autorização adequadas.

## Direcionadores

- Zero trust: nenhuma chamada confiável só por estar na rede interna.
- Autorização granular (scopes).
- Baixo acoplamento a infraestrutura extra.

## Opções consideradas

1. OAuth2 client credentials + JWT validado em cada serviço (e na borda)
2. mTLS via service mesh
3. Chaves de API estáticas
4. Confiança na rede interna (NetworkPolicy apenas)

## Decisão

**Escolhida: OAuth2 client credentials com JWT**, em camadas:

| Caminho | Mecanismo |
|---|---|
| Cliente → API pública | Bearer JWT (Keycloak, realm `payin`), validado no gateway (assinatura/expiração) e no serviço (scopes) |
| Serviço → serviço | Client credentials por serviço; token em cache até perto de expirar; scopes mínimos |
| Provedor → webhook | Assinatura HMAC-SHA256 do corpo + timestamp (anti-replay); segredo por provedor no cofre |
| Rede | NetworkPolicies *default deny* como defesa em profundidade |

## Consequências

- ✅ Mesmo modelo usado na maioria das APIs de pagamento; autorização por scope.
- ✅ Validação em Spring Security (resource server) e em Go com JWKS em cache.
- ⚠️ Dependência do IdP para emitir tokens; mitigada por cache e tokens de vida curta (5 min).
- ⚠️ Sem criptografia de transporte interna até adotar mesh (ADR-0030); aceito em ambiente local.

## Prós e contras das opções

### Client credentials + JWT
- ✅ Padrão aberto, granular, independente de infraestrutura.
- ❌ Código de validação em cada serviço (mitigado pela lib interna).

### mTLS via mesh
- ✅ Identidade forte e criptografia transparentes.
- ❌ Identidade de *workload*, não de autorização de negócio; exige mesh (custo alto agora).

### Chaves de API
- ✅ Simples.
- ❌ Sem expiração nem escopo; rotação manual; vazamento grave.

### Confiança na rede
- ✅ Nenhum código.
- ❌ Contraria zero trust; qualquer pod comprometido acessa tudo.
