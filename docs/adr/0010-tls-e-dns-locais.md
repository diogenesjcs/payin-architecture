# ADR-0010: TLS com cert-manager e CA local; DNS via localtest.me

- **Status:** Aceita
- **Data:** 2026-12-20
- **Relacionadas:** ADR-0009, ADR-0011

## Contexto e problema

OIDC, webhooks assinados e cookies seguros exigem HTTPS de verdade. Os nomes precisam resolver tanto no navegador do Windows quanto no WSL e dentro do cluster, sem editar arquivos de hosts manualmente em cada máquina.

## Direcionadores

- HTTPS confiável no navegador e nos clientes (JVM, Go, curl).
- Zero edição manual de `hosts`.
- Rotação de certificados automatizada, como em produção.

## Opções consideradas

1. cert-manager com CA própria (gerada no bootstrap) + domínio `*.localtest.me`
2. Certificados autoassinados por serviço
3. HTTP sem TLS
4. Edição do arquivo `hosts` com domínio próprio

## Decisão

**Escolhida: cert-manager com `ClusterIssuer` de CA local.** A CA é gerada no bootstrap (mkcert), instalada na loja de confiança do Windows, do WSL e das imagens/JVMs de CI. Nomes em `*.localtest.me` (resolve publicamente para 127.0.0.1). Os serviços do plano corporativo usam certificados emitidos pela mesma CA.

## Consequências

- ✅ HTTPS em tudo, com renovação automática.
- ✅ Sem `hosts`; funciona em qualquer máquina com acesso a DNS público.
- ⚠️ Dentro do cluster, `*.localtest.me` aponta para 127.0.0.1: exige reescrita de DNS no CoreDNS para o IP do gateway/rede Docker.
- ⚠️ A CA precisa ser distribuída para cada truststore (Java, Go, navegadores), passo automatizado no bootstrap.

## Prós e contras das opções

### cert-manager + CA local
- ✅ Igual a produção (só o emissor muda).
- ❌ Distribuição da CA e reescrita de DNS interna.

### Autoassinados por serviço
- ✅ Rápido.
- ❌ Avisos de segurança; clientes com `insecure`; maus hábitos.

### HTTP puro
- ✅ Nenhum esforço.
- ❌ OIDC e cookies seguros quebram; irreal para pagamentos.

### Arquivo hosts
- ✅ Nomes arbitrários.
- ❌ Manual, específico por máquina e por SO.
