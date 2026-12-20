# ADR-0024: Quality gates e segurança no pipeline

- **Status:** Aceita
- **Data:** 2026-12-20
- **Relacionadas:** ADR-0005, ADR-0023, ADR-0026

## Contexto e problema

Ambientes de pagamento exigem controles automáticos de qualidade e segurança antes do deploy (estilo e bugs estáticos, cobertura, vulnerabilidades em dependências e imagens, segredos vazados, inventário de componentes). Os scanners nativos das edições pagas do SCM não estão disponíveis.

## Direcionadores

- Ferramentas gratuitas e abertas.
- Falhar cedo no merge request.
- Relatórios visíveis no MR.

## Opções consideradas

1. Conjunto de ferramentas abertas por categoria, empacotado em templates de CI
2. Apenas SonarQube
3. Apenas linters

## Decisão

**Escolhida: conjunto por categoria**, distribuído no repositório `platform/ci-templates`:

| Categoria | Kotlin | Go | Bloqueia o merge? |
|---|---|---|---|
| Estilo/estática | ktlint, detekt | golangci-lint | Sim |
| Qualidade e cobertura | SonarQube CE (quality gate: cobertura ≥ 80% em código novo, zero bugs/vulnerabilidades novos) | idem | Sim (perfil `full`) |
| Segredos | Gitleaks | Gitleaks | Sim |
| SAST | Semgrep (regras abertas) | Semgrep + gosec (via golangci-lint) | Achados altos/críticos |
| Dependências | Trivy (fs) | Trivy (fs) + govulncheck | CVEs críticas com correção disponível |
| Imagem | Trivy (image) | Trivy (image) | CVEs críticas com correção disponível |
| SBOM | CycloneDX (Gradle) | Syft | Não (artefato anexado) |
| Manifests | `helm lint`, kubeconform, Trivy (config) | idem | Sim |

Os relatórios são publicados como artefatos de pipeline no formato reconhecido pelo GitLab, sempre que possível.

## Consequências

- ✅ Cobertura equivalente aos controles comuns em auditorias de segurança.
- ✅ Templates garantem o mesmo padrão em todos os repositórios.
- ⚠️ Tempo de pipeline maior; mitigado com execução em paralelo e cache.
- ⚠️ SonarQube consome ~2–3 GB: ativo apenas no perfil `full`.

## Prós e contras das opções

### Conjunto por categoria
- ✅ Melhor ferramenta para cada problema; tudo aberto.
- ❌ Mais integrações para manter.

### Apenas SonarQube
- ✅ Um painel único.
- ❌ Edição gratuita não cobre imagens, segredos e dependências de forma completa.

### Apenas linters
- ✅ Rápido.
- ❌ Sem visão de segurança da cadeia de suprimentos.
