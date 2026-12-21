# ADR-0038: Usar o Eclipse Temurin como distribuição do JDK

- **Status:** Aceita
- **Data:** 2026-12-21
- **Relacionadas:** ADR-0020, ADR-0023, ADR-0036

## Contexto e problema

A ADR-0020 fixa o JDK 25 LTS para os serviços Kotlin, mas não diz qual distribuição. Há várias builds do mesmo OpenJDK, com fornecedores, licenças e cadências de patch diferentes. A escolha aparece em três lugares: no `mise.toml` da estação (F0.3), na imagem base do Jib (ADR-0023) e nos jobs de CI. Sem uma decisão, cada lugar pode usar uma build diferente.

## Direcionadores

- Mesma build na estação, no CI e na imagem de runtime.
- Licença aberta, sem restrição de uso em produção.
- Patches de segurança trimestrais publicados no mesmo dia do OpenJDK.
- Disponível no mise e como imagem oficial de contêiner.
- Neutralidade de fornecedor.

## Opções consideradas

1. Eclipse Temurin (Adoptium)
2. Amazon Corretto
3. Azul Zulu

## Decisão

**Escolhida: Eclipse Temurin (opção 1)**, porque é a build neutra mais usada, de licença aberta, com imagens oficiais `eclipse-temurin` que servem de base para o Jib.

| Onde | Como |
|---|---|
| Estação | `java = "temurin-25.x.y"` no `mise.toml` do `platform/infra` |
| Imagens dos serviços | Base `eclipse-temurin:25-jre`, com digest, no build do Jib |
| CI | Mesma imagem `eclipse-temurin` nos jobs de build e teste |

## Consequências

- ✅ Uma só build de JDK do laptop à imagem de runtime.
- ✅ Fornecedor neutro, mantido por uma fundação.
- ⚠️ Sem suporte comercial; aceitável num laboratório.
- 🔁 Revisitar se a imagem `eclipse-temurin` deixar de ter variantes enxutas (JRE) para a versão LTS em uso.

## Prós e contras das opções

### Eclipse Temurin
- ✅ Licença aberta, mantido pela Eclipse Foundation (projeto Adoptium).
- ✅ Imagens oficiais no Docker Hub, com variantes JDK e JRE.
- ✅ Builds verificadas com o TCK do Java.
- ❌ Sem suporte comercial.

### Amazon Corretto
- ✅ Licença aberta e patches próprios além dos do OpenJDK.
- ✅ Imagens oficiais disponíveis.
- ❌ Ligado a um fornecedor de nuvem; os patches extras divergem da build de referência.

### Azul Zulu
- ✅ Licença aberta e ampla variedade de plataformas.
- ❌ O foco do fornecedor é o suporte comercial (Zulu Prime); imagens menos usadas como base.
