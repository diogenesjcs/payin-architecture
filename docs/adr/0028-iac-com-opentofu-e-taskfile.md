# ADR-0028: IaC com OpenTofu e automação com Taskfile

- **Status:** Aceita
- **Data:** 2026-12-20
- **Relacionadas:** ADR-0003, ADR-0005, ADR-0011, ADR-0035, ADR-0036

> **Nota (2026-12-21):** o estado do OpenTofu começa local e migra para o backend de estado gerenciado do GitLab na etapa F1.8 ([ADR-0035](0035-bootstrap-e-acompanhamento-de-etapas.md)). As versões das ferramentas ficam em `mise.toml` ([ADR-0036](0036-politica-de-versoes.md)).

> **Nota (2026-12-21, [ADR-0039](0039-roadmap-condensado-e-sdd-por-bloco.md)):** o estado não migra para o GitLab: continua local, criptografado, em `~/.payin/tofu/`.

## Contexto e problema

Além do cluster (gerido por GitOps), as ferramentas do plano corporativo têm configuração própria: grupos e projetos do GitLab, runners, mirrors, realms e clients do Keycloak, políticas do cofre. Feita à mão, essa configuração não é reprodutível. Também é preciso um ponto de entrada único para subir e derrubar o ambiente.

## Direcionadores

- Reprodutibilidade total (`task up` do zero).
- Providers maduros para GitLab, Keycloak e OpenBao/Vault.
- Licença aberta.
- Comandos simples e documentados.

## Opções consideradas

1. OpenTofu para configuração das ferramentas + Taskfile como orquestrador
2. Terraform + Makefile
3. Ansible
4. Scripts shell

## Decisão

**Escolhida: OpenTofu + Taskfile.**

- **OpenTofu:** módulos `gitlab` (grupos, projetos, proteção de branches, variáveis de CI, mirrors), `keycloak` (realms, clients, scopes, grupos) e `openbao` (engines, políticas, auth Kubernetes). Estado local criptografado.
- **Taskfile:** `task up`, `task down`, `task up:core`, `task up:full`, `task cluster:recreate`, `task doctor` (verifica pré-requisitos e saúde).
- **Bootstrap:** compose do plano corporativo → OpenTofu → cluster kind → Argo CD → app of apps (o resto vem por GitOps).

## Consequências

- ✅ Ambiente inteiro descartável e recriável.
- ✅ Mudanças nas ferramentas revisadas por MR.
- ⚠️ Ordem de bootstrap tem dependências circulares leves (o GitLab precisa existir antes de ser configurado por código); resolvidas com etapas explícitas no Taskfile.

## Prós e contras das opções

### OpenTofu + Taskfile
- ✅ Licença aberta, compatível com providers do ecossistema Terraform; Taskfile é legível (YAML) e multiplataforma.
- ❌ Uma ferramenta a mais que um Makefile.

### Terraform + Makefile
- ✅ Padrão de mercado.
- ❌ Licença não open source (BSL) desde 2023; Makefile pouco legível para fluxos longos.

### Ansible
- ✅ Bom para configuração de máquinas.
- ❌ Menos adequado para recursos via API com estado (grupos, clients).

### Scripts shell
- ✅ Sem dependências.
- ❌ Não idempotentes; sem detecção de drift.
