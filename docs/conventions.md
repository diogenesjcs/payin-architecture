# Convenções da plataforma

Nomes, endereços e locais que vários repositórios precisam usar igual. Cada item cita a decisão de origem. Se algo não está aqui, a regra é: **decida no plano do bloco que precisar e registre aqui no mesmo MR**, em vez de inventar na implementação.

## 1. Endereços e portas

DNS: `*.localtest.me` resolve para `127.0.0.1`, sem configuração local ([ADR-0010](adr/0010-tls-e-dns-locais.md)). A borda do host decide para qual plano cada endereço vai ([ADR-0037](adr/0037-borda-do-host.md)). Os certificados listam cada host, sem curinga em `*.localtest.me`: os dois planos respondem no mesmo IP, e o navegador misturaria as conexões. Endereço novo no cluster entra também no certificado `cluster-localtest-me` do `gitops`.

### Plano corporativo (compose, TLS terminado no Traefik)

| Endereço | Ferramenta | Fase | Perfil |
|---|---|---|---|
| `https://gitlab.localtest.me` | GitLab CE | F1 | core |
| `https://registry.localtest.me` | Container Registry do GitLab | F1 | core |
| `ssh://git@gitlab.localtest.me:2222` | SSH do GitLab | F1 | core |
| `https://sso.localtest.me` | Keycloak | F1 | core |
| `https://vault.localtest.me` | OpenBao | F1 | core |
| `https://mail.localtest.me` | Mailpit (interface) | F1 | core |
| `https://edge.localtest.me` | Painel do Traefik, somente leitura (definido na spec `002-corp-edge`) | F1 | core |
| `https://sonar.localtest.me` | SonarQube CE | F4 | full |
| `https://pact.localtest.me` | Pact Broker | F4 | full |

### Plano de runtime (kind, repassado por SNI ao Envoy Gateway)

| Endereço | Destino | Fase |
|---|---|---|
| `https://argocd.localtest.me` | Argo CD | F1 |
| `https://signoz.localtest.me` | SigNoz (login do Keycloak feito pelo Envoy Gateway) | F2 |
| `https://insights.localtest.me` | Grafana (visão de negócio) | F4 |
| `https://schemas.dev.localtest.me` | Apicurio Registry de `payin-dev` (interface e API `/apis`; login pelo Keycloak) | F2 |
| `https://schemas.hml.localtest.me` | Apicurio Registry de `payin-hml` | F2 |
| `https://hello-kotlin.dev.localtest.me` e `https://hello-kotlin.hml.localtest.me` | Serviço de referência do golden path | F3 |
| `https://api.dev.localtest.me` | API pública em `payin-dev` | F4 |
| `https://api.hml.localtest.me` | API pública em `payin-hml` | F4 |
| `https://webhooks.dev.localtest.me` | Recepção de webhooks de provedores em `payin-dev` | F4 |

Endereços por ambiente seguem `<serviço>.<ambiente>.localtest.me`. O `Gateway` tem um listener e um certificado curinga por ambiente (`*.dev.localtest.me`, `*.hml.localtest.me`), porque o curinga `*.localtest.me` não cobre dois níveis (spec `005-platform-data`).

### Portas do host

| Porta | Uso |
|---|---|
| 80, 443 | Traefik (borda do host) |
| 2222 | SSH do GitLab |
| 6443 | API do Kubernetes (kind, contexto `kind-payin`) |
| 8443 | Gateway do kind (só para o Traefik; não acessar direto) |

O `task doctor` verifica que essas portas estão livres antes de subir o ambiente. Todas são publicadas só em loopback (`127.0.0.1`): nenhuma ferramenta aceita conexões de outras máquinas da rede.

## 2. Repositórios

| Grupo e projeto no GitLab ([ADR-0029](adr/0029-organizacao-de-repositorios.md)) | Espelho no GitHub |
|---|---|
| `payin/architecture` | `payin-architecture` |
| `payin/platform/infra` | `payin-infra` |
| `payin/platform/gitops` | `payin-gitops` |
| `payin/platform/ci-templates` | `payin-ci-templates` |
| `payin/platform/speckit-payin` | `payin-speckit-payin` |
| `payin/platform/charts` | `payin-charts` |
| `payin/contracts/events`, `payin/contracts/api` | `payin-contracts-events`, `payin-contracts-api` |
| `payin/libs/kotlin-commons` | `payin-kotlin-commons` |
| `payin/services/<serviço>` (criado com `task service:new`) | `payin-<serviço>` |
| `payin/quality/load-tests` | `payin-load-tests` |

Regra do espelho: `payin-` seguido do último segmento do caminho, exceto quando o nome ficaria ambíguo (contratos).

`payin-architecture` e `payin-infra` ficam no GitHub, sem projeto no GitLab nem espelho ([ADR-0039](adr/0039-roadmap-condensado-e-sdd-por-bloco.md)). As linhas `payin/architecture` e `payin/platform/infra` da tabela acima não existem no GitLab. Os demais repositórios nascem no GitLab, com push mirror para o GitHub.

**Clones locais:** dentro da distro `Ubuntu-24.04`, em `~/src/<nome-do-espelho>` (ex.: `~/src/payin-infra`). Ficam no sistema de arquivos Linux, nunca em `/mnt/c`, por desempenho de I/O. Definido na etapa F0.2.

## 3. Kubernetes

| Namespace | Conteúdo | Fase |
|---|---|---|
| `argocd` | Argo CD | F1 |
| `envoy-gateway-system` | Envoy Gateway e o `Gateway` compartilhado | F1 |
| `cert-manager` | cert-manager e o `ClusterIssuer` da CA local | F1 |
| `external-secrets` | External Secrets Operator; `ClusterSecretStore`s `openbao-platform`, `openbao-dev` e `openbao-hml`, cada um aceito só pelos seus namespaces | F1 |
| `gitlab-runner` | Runner e pods dos jobs | F1 |
| `payin-dev`, `payin-hml` | Serviços de cada ambiente ([ADR-0027](adr/0027-ambientes-branching-e-promocao.md)) | F1 |
| `cnpg-system`, `strimzi-system`, `apicurio-system` | Operadores CloudNativePG, Strimzi e Apicurio Registry; os dois últimos vigiam só `payin-dev` e `payin-hml` | F2 |
| `payin-dev`, `payin-hml` (dados) | `Cluster` `pg` (pooler `pg-pooler-rw`), `Kafka` `kafka`, `ApicurioRegistry3` `registry` e Valkey `valkey` de cada ambiente | F2 |
| `observability` | SigNoz, ClickHouse e OTel Collector: `otel-agent` (nós) e `otel-gateway` (entrada OTLP) | F2 |

**Telemetria dos serviços** (spec `006-platform-telemetry`):

| Item | Valor |
|---|---|
| Destino OTLP | `otel-gateway.observability.svc.cluster.local`, `4317` (gRPC) ou `4318` (HTTP) |
| Logs | JSON na saída padrão, com `level`, `trace_id` e `span_id` |
| Ambiente | `deployment.environment.name`, preenchido pelo coletor com o rótulo `payin.io/environment` do namespace |
| Nome do serviço | `service.name`; se faltar, o coletor usa `app.kubernetes.io/name` |
| Chamadas, erros e duração | `payin.spans.*`, calculadas antes da amostragem |
| Painéis, regras e canais no SigNoz | Nome interno `payin-<nome>`; nome exibido `payin: <nome>`; mantidos em `telemetry/config/` do `gitops` |

**Serviços** (specs `007-golden-path-platform` e `008-golden-path-service`):

| Item | Valor |
|---|---|
| Entrega no `gitops` | `services/<nome>/<ambiente>/`: `app.yaml` (versão do chart), `values.yaml` e `image.yaml` (escrito pelo pipeline) |
| Aplicação no Argo CD | `<nome>-<ambiente>`, criada quando há `image.yaml` |
| Portas do contêiner | `8080` (API) e `8081` (gestão e probes, fora da rota) |
| Rota pública sem token | `GET /status`, com `service` e `version` |
| Versão | Conventional Commits, um número por merge na `main`; em `0.x`, mudança incompatível sobe o *minor* |
| Runner com Docker | Tag `integration`, único privilegiado; os demais jobs não têm Docker |
| Cache do CI | `/var/cache/gitlab-ci` em cada nó |
| Dado pessoal | Nunca em log ou trace; o log de acesso da borda não traz a query string |

Rótulos obrigatórios em todo recurso: `app.kubernetes.io/name`, `app.kubernetes.io/part-of=payin`, `app.kubernetes.io/managed-by`. Nos serviços, também `payin.io/team` e `payin.io/environment`. O chart `service-base` aplica todos.

## 4. Nomes de artefatos

| Artefato | Formato | Exemplo | Origem |
|---|---|---|---|
| Imagem | `registry.localtest.me/payin/<grupo>/<projeto>:<semver>` | `.../services/payment-orchestrator:1.4.0` | [ADR-0023](adr/0023-build-de-imagens-jib-ko.md) |
| Tópico Kafka | `payin.<domínio>.<evento>.v<N>` | `payin.payment.captured.v1` | [ADR-0015](adr/0015-mensageria-kafka-strimzi.md) |
| Stream do event store | `<agregado>-<id>` | `payment-6f1c...` | [ADR-0032](adr/0032-event-sourcing-do-pagamento.md) |
| Branch | `NNN-nome` (a mesma numeração da spec) | `003-pix-expiration` | [ADR-0034](adr/0034-sdd-com-github-spec-kit.md) |
| Commit | Conventional Commits | `feat(pix): expira cobranças` | [ADR-0027](adr/0027-ambientes-branching-e-promocao.md) |
| Realm do Keycloak | `corp` (pessoas e SSO das ferramentas) e `payin` (merchants e serviços) | client `gitlab` no `corp` | [ADR-0011](adr/0011-identidade-com-keycloak.md) |
| Caminho no OpenBao | `kv/<ambiente>/<serviço>/<segredo>` | `kv/dev/payment-orchestrator/db` | [ADR-0013](adr/0013-segredos-com-openbao-e-external-secrets.md) |

## 5. Segredos locais

Nenhum segredo vai para o Git, nem cifrado. Tudo o que o bootstrap precisa antes do OpenBao existir fica numa pasta da estação, fora de qualquer repositório:

| Local | Conteúdo | Quem cria |
|---|---|---|
| `~/.payin/secrets/` (permissão 700, arquivos 600) | Segredos gerados: os nomes de `config/secrets.list` do `payin-infra` (senha inicial do root do GitLab, admin e banco do Keycloak, frase do estado do OpenTofu, senhas dos usuários de teste `keycloak-<usuário>-password`, segredos dos clients OIDC `oidc-<client>-client-secret`) | `task secrets:init`, que gera valores aleatórios e nunca sobrescreve os existentes |
| `~/.payin/secrets/openbao-unseal-key`, `openbao-root-token` | Chave de abertura (uma parte) e token raiz do OpenBao; guardar a chave no disco é concessão local | `task vault:init`, uma vez por volume (spec `003-corp-tools`) |
| `~/.payin/secrets/gitlab-admin-token` | Token `payin-tofu` do root do GitLab, escopo `api`, 90 dias | `task gitlab:token`, chamado pelo `task tofu:apply` quando falta ou vence em menos de 30 dias |
| `~/.payin/secrets/oidc-golden-demo-client-secret` | Client de demonstração `golden-demo` do realm `payin` | `task secrets:init` (spec `008-golden-path-service`) |
| `~/.payin/purged/<data-hora>/` (permissão 700) | Estado do OpenTofu e segredos produzidos, movidos pelo `task down:purge`; limpeza manual | `task down:purge` |
| `~/.payin/ca/` | Chave e certificado da CA local | `task ca:init` (mkcert) |
| `~/.payin/secrets/tofu-state-passphrase` | Frase da criptografia do estado local do OpenTofu ([ADR-0028](adr/0028-iac-com-opentofu-e-taskfile.md)) | `task secrets:init`. Definido na etapa F1.0 |
| `~/.payin/tofu/` (permissão 700) | Estado criptografado do OpenTofu, um arquivo por módulo; fora de qualquer repositório ([ADR-0039](adr/0039-roadmap-condensado-e-sdd-por-bloco.md)) | `task tofu:apply` |
| Deploy key do repositório espelho no GitHub | Push mirror por chave SSH: o GitLab gera o par e guarda a chave privada; a pública vira deploy key com escrita só naquele repositório. Nenhum token do GitHub fica na estação | `task tofu:apply` cria o espelho e `task github:mirror` registra a chave (spec `004-cluster-gitops`) |
| OpenBao | Todos os segredos de runtime, depois da F1 | OpenTofu e serviços |

Caminhos de plataforma no OpenBao (spec `004-cluster-gitops`), lidos pelo External Secrets com um papel do auth Kubernetes por ambiente (`eso-platform`, `eso-dev`, `eso-hml`):

| Caminho | Campos | Uso |
|---|---|---|
| `kv/platform/ca` | `tls.crt`, `tls.key` | `ClusterIssuer` da CA local (cert-manager) e CA do Runner |
| `kv/platform/argocd/repo` | `username`, `password` | Deploy token de leitura do `gitops` para o Argo CD |
| `kv/platform/argocd/oidc-client-secret` | `value` | Client `argocd` do Keycloak |
| `kv/platform/gitlab-runner/token` | `value` | Token do runner da instância |
| `kv/platform/registry`, `kv/dev/registry`, `kv/hml/registry` | `username`, `password` | Leitura do Container Registry: charts (Argo CD) e imagens (Secret `registry-payin`) |
| `kv/platform/<client>/oidc-client-secret` | `value` | Demais clients OIDC do realm `corp` |

Caminhos de dados por ambiente (spec `005-platform-data`), gerados pelo OpenTofu (`random_password`) e trocados com `task data:rotate`:

| Caminho | Campos | Uso |
|---|---|---|
| `kv/<amb>/<serviço>/db` | `username`, `password` | Role e banco do serviço no PostgreSQL do ambiente |
| `kv/<amb>/<usuário>/kafka` | `password` | `KafkaUser` SCRAM |
| `kv/<amb>/valkey` | `password` | Usuário `default` do Valkey |
| `kv/<amb>/apicurio/<conta>` | `client_id`, `client_secret` | Contas de serviço do Keycloak que escrevem no registry (`probe`: `payin-devs`; `platform`: regra global) |
| `kv/<amb>/ca` | `ca.crt` | Parte pública da CA local, para pods que chamam o Keycloak |

Caminhos de telemetria (spec `006-platform-telemetry`), também gerados pelo OpenTofu:

| Caminho | Campos | Uso |
|---|---|---|
| `kv/platform/signoz/clickhouse` | `password` | Usuário `admin` do ClickHouse |
| `kv/platform/signoz/clickhouse-operator` | `password` | Usuário do operador do ClickHouse |
| `kv/platform/signoz/root` | `password` | Usuário root do SigNoz (exige símbolo) |
| `kv/<amb>/otel/kafka` e `kv/platform/otel/kafka-<amb>` | `password` | Usuário `otel` do Kafka, só leitura de metadados; o mesmo valor nos dois lados |

Usuários de teste do realm `corp` (`teste-dev`, `teste-oncall`, `teste-admin` e `teste-externo`, este sem grupo; e-mails em `payin.test`) ficam em `config/corp-users.yaml` do `payin-infra`, sem senha.

Os repositórios têm `.env.example` com nomes e sem valores, e `.gitignore` com `.env`. O job de Gitleaks ([ADR-0024](adr/0024-qualidade-e-seguranca-no-pipeline.md)) bloqueia o MR que contiver um segredo.

## 6. Acompanhamento do trabalho

O acompanhamento fica nas [issues e milestones do GitHub](https://github.com/diogenesjcs/payin-architecture/issues) deste repositório, em todas as fases ([ADR-0035](adr/0035-bootstrap-e-acompanhamento-de-etapas.md), [ADR-0039](adr/0039-roadmap-condensado-e-sdd-por-bloco.md)).

| Rótulo | Uso |
|---|---|
| `tipo:etapa` | Bloco de uma fase (uma feature do Spec Kit), criado a partir do modelo `etapa` |
| `fase:F0` ... `fase:F5` | Fase da etapa (junto com o milestone, facilita filtros) |
| `requer:aprovacao` | A etapa tem ação que só o usuário pode autorizar |
| `requer:entrada` | A etapa precisa de algo que só o usuário fornece (token, senha, decisão) |
| `em-andamento` | Uma sessão começou e deixou um ponto de parada |
| `bloqueada` | Não pode avançar; o motivo está no último comentário |
| `decisao` | A etapa precisa de uma ADR antes de seguir |
