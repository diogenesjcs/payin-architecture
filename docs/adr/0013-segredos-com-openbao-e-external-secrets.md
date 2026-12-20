# ADR-0013: Segredos com OpenBao e External Secrets Operator

- **Status:** Aceita
- **Data:** 2026-12-20
- **Relacionadas:** ADR-0007, ADR-0011

## Contexto e problema

Com GitOps, tudo que vai para o cluster está no Git, mas segredos (senhas de banco, client secrets, chaves HMAC dos provedores) não podem estar. É preciso um cofre central e um mecanismo para materializar segredos no cluster.

## Direcionadores

- Nenhum segredo no Git, nem criptografado, para os segredos de aplicação.
- Rotação sem redeploy manual.
- Auditoria de acesso.
- Licença aberta.

## Opções consideradas

1. OpenBao (cofre, API compatível com Vault) + External Secrets Operator
2. Vault + External Secrets Operator
3. Sealed Secrets (segredos criptografados no Git)
4. SOPS + age (arquivos criptografados no Git)

## Decisão

**Escolhida: OpenBao + External Secrets Operator.** O OpenBao roda no plano corporativo; o cluster se autentica via método Kubernetes (service account); `ExternalSecret`s no repositório gitops referenciam caminhos do cofre. Segredos dinâmicos de banco (credenciais efêmeras do Postgres) ficam como evolução.

## Consequências

- ✅ Git sem segredos; rotação central propagada pelo operador.
- ✅ API, conceitos e CLI compatíveis com o cofre mais usado no mercado: o conhecimento se transfere integralmente.
- ✅ Licença aberta (MPL) sob fundação neutra.
- ⚠️ Mais um serviço com *unseal* e backup; automatizado no bootstrap (modo de desenvolvimento proibido).
- 🔁 Se o ambiente-alvo usar o cofre de nuvem do provedor, só o `SecretStore` muda.

## Prós e contras das opções

### OpenBao + ESO
- ✅ Licença aberta; compatível com o ecossistema Vault; ESO suporta dezenas de backends.
- ❌ Comunidade menor que a do Vault.

### Vault + ESO
- ✅ Padrão de mercado; documentação vasta.
- ❌ Licença não open source (BSL) desde 2023.

### Sealed Secrets
- ✅ Simples; nativo em GitOps.
- ❌ Segredo (criptografado) no Git; rotação exige novo commit; chave do controlador vira ponto único.

### SOPS + age
- ✅ Sem servidor.
- ❌ Gestão de chaves manual; sem auditoria de acesso; rotação trabalhosa.
