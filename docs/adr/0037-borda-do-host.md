# ADR-0037: Borda única no host para os dois planos

- **Status:** Aceita
- **Data:** 2026-12-21
- **Relacionadas:** ADR-0003, ADR-0004, ADR-0009, ADR-0010

## Contexto e problema

Os dois planos da ADR-0003 precisam ser acessados por HTTPS em endereços `*.localtest.me`. O plano corporativo, em compose, tem GitLab, Keycloak, OpenBao e Mailpit. O plano de runtime, no kind, tem Argo CD, SigNoz, Grafana e as APIs.

A ADR-0004 mapeia as portas 80 e 443 do host para o gateway do cluster, mas o plano corporativo também precisa delas. Além disso, ele sobe antes do cluster, que é recriado com frequência. Sem uma decisão, os endereços passam a carregar portas diferentes por ferramenta, e o SSO (com URLs de retorno fixas) quebra a cada mudança.

## Direcionadores

- Endereços limpos, sem porta, iguais aos de um ambiente corporativo.
- O plano corporativo funciona sem o cluster; recriar o cluster não afeta GitLab e Keycloak.
- O TLS de cada plano termina onde está o certificado de cada plano: CA local no compose (ADR-0010) e cert-manager no cluster.
- Pouca memória e configuração declarativa.

## Opções consideradas

1. **Proxy de borda no compose** (Traefik) nas portas 80 e 443: termina TLS para o plano corporativo e repassa o resto ao kind por SNI, sem terminar TLS
2. Portas diferentes por plano (ex.: compose em 443, kind em 8443)
3. Tudo atrás do Envoy Gateway do cluster, inclusive o plano corporativo
4. Um IP de loopback por plano (`127.0.0.2` para o kind)

## Decisão

**Escolhida: proxy de borda no compose, com Traefik.**

| Porta do host | Destino | TLS |
|---|---|---|
| 443, hosts do plano corporativo (`gitlab`, `registry`, `sso`, `vault`, `mail`, `sonar`, `pact`) | Contêineres do compose | Terminado no Traefik, com certificado da CA local |
| 443, qualquer outro `*.localtest.me` | Gateway do kind, em `127.0.0.1:8443` | Repassado por SNI (*passthrough*); terminado no Envoy Gateway com certificado do cert-manager |
| 80 | Traefik | Redireciona para HTTPS |
| 2222 | SSH do GitLab | — |

O kind passa a mapear a porta 443 do nó de gateway para a porta 8443 do host, e não mais para a 443 como dizia a ADR-0004. A lista de endereços e portas fica nas [convenções](../conventions.md).

## Consequências

- ✅ Todos os endereços sem porta; URLs de retorno do SSO estáveis.
- ✅ O plano corporativo funciona com o cluster desligado ou em recriação.
- ✅ Cada plano mantém seus certificados; o cluster continua exercitando cert-manager e Gateway API.
- ⚠️ Mais um componente no compose (~50 MB).
- ⚠️ Hosts novos do plano corporativo precisam de uma rota no Traefik; os do cluster não, porque tudo o que não é corporativo vai ao kind.
- 🔁 Revisitar se o plano corporativo migrar para dentro do cluster.

## Prós e contras das opções

### Traefik no compose com passthrough por SNI
- ✅ Configuração por arquivo e por rótulos do compose; roteamento TCP por SNI nativo.
- ❌ Dois proxies no caminho das requisições ao cluster (o custo de latência é desprezível localmente).

### Portas diferentes por plano
- ✅ Nada a mais para operar.
- ❌ URLs com porta; desvio do ambiente corporativo; mais pontos para errar nas URLs de retorno.

### Tudo atrás do Envoy Gateway
- ✅ Um proxy só.
- ❌ O plano corporativo passa a depender do cluster, que só existe depois dele (F2), e cai a cada recriação.

### IP de loopback por plano
- ✅ Sem proxy extra.
- ❌ `*.localtest.me` resolve só para `127.0.0.1`; exigiria DNS próprio ou edição do arquivo hosts no Windows e no WSL.
