# ADR-0005: SCM e CI com GitLab CE self-hosted, espelhado no GitHub

- **Status:** Aceita · bootstrap na [ADR-0035](0035-bootstrap-e-acompanhamento-de-etapas.md); arquitetura e infra no GitHub pela [ADR-0039](0039-roadmap-condensado-e-sdd-por-bloco.md)
- **Data:** 2026-12-20
- **Relacionadas:** ADR-0003, ADR-0006, ADR-0029, ADR-0035, ADR-0039

> **Nota (2026-12-21):** até a etapa F1.8, `payin-architecture` e `payin-infra` vivem no GitHub, porque o GitLab ainda não existe. Na F1.8 eles são importados para o GitLab, com issues e milestones, e a direção do espelhamento passa a ser a desta ADR ([ADR-0035](0035-bootstrap-e-acompanhamento-de-etapas.md)).

> **Nota (2026-12-21, [ADR-0039](0039-roadmap-condensado-e-sdd-por-bloco.md)):** a importação não acontece. `payin-architecture` e `payin-infra` ficam no GitHub como fonte da verdade (exceção permanente). Os demais repositórios seguem esta ADR: nascem no GitLab, com push mirror para o GitHub.

## Contexto e problema

É preciso um SCM com CI integrado, registry de imagens e de pacotes, merge requests e permissões por grupo, como numa empresa. Ao mesmo tempo, o código deve ficar visível publicamente como portfólio.

## Direcionadores

- Fidelidade ao fluxo corporativo (grupos, MRs, pipelines, templates compartilhados).
- Registry de contêiner e de pacotes Maven no mesmo produto.
- Execução 100% local e gratuita.
- Publicação pública do código.

## Opções consideradas

1. GitLab CE self-hosted + push mirror para o GitHub
2. GitHub como SCM + GitHub Actions
3. Forgejo/Gitea + Woodpecker CI
4. Gitea + Jenkins

## Decisão

**Escolhida: GitLab CE self-hosted** (imagem omnibus via compose), com Container Registry e Package Registry habilitados, SSO via Keycloak e **push mirror** de cada projeto para um repositório público no GitHub. O GitLab é a fonte da verdade; o GitHub é somente leitura.

## Consequências

- ✅ Fluxo idêntico ao corporativo: `.gitlab-ci.yml`, `include:` de templates, environments, MRs com aprovação.
- ✅ Registry de imagens e de pacotes (lib Kotlin interna) sem ferramentas extras.
- ✅ Portfólio público atualizado automaticamente.
- ⚠️ Consumo de ~4–5 GB de RAM; exige tuning (desligar componentes não usados).
- ⚠️ Recursos das edições pagas (ex.: alguns scanners de segurança nativos) ficam fora; substituídos por ferramentas abertas (ADR-0024).
- ⚠️ Issues e MRs não são espelhados para o GitHub, só o código.

## Prós e contras das opções

### GitLab CE + mirror
- ✅ Tudo em um produto; CI maduro; fiel ao alvo.
- ❌ Pesado; manutenção de instância própria.

### GitHub + Actions
- ✅ Zero infraestrutura; ótimo para portfólio.
- ❌ Não exercita o ferramental que se deseja praticar; runners na nuvem não acessam o cluster local sem runners self-hosted.

### Forgejo + Woodpecker
- ✅ Muito leve.
- ❌ Sintaxe e conceitos de CI diferentes; baixa transferência de conhecimento.

### Gitea + Jenkins
- ✅ Jenkins ainda é comum em empresas.
- ❌ Dois produtos para manter; pipelines em Groovy; mais pesado que o ganho.
