# ADR-0004: Kubernetes local com kind

- **Status:** Aceita · mapeamento de portas alterado pela [ADR-0037](0037-borda-do-host.md)
- **Data:** 2026-12-20
- **Relacionadas:** ADR-0003, ADR-0037

> **Nota (2026-12-21):** a porta 443 do nó de gateway passa a ser mapeada para a porta **8443** do host, e o Traefik do plano corporativo repassa ao kind, por SNI, todo endereço que não é corporativo ([ADR-0037](0037-borda-do-host.md)). O restante desta ADR continua válido.

## Contexto e problema

O plano de runtime precisa de um cluster Kubernetes local, multi-nó, recriável em minutos e o mais próximo possível do Kubernetes upstream usado em provedores gerenciados.

## Direcionadores

- Conformidade com o Kubernetes upstream.
- Suporte a múltiplos nós (afinidade, PDBs, drenagem).
- Velocidade de criação e destruição.
- Consumo de recursos.

## Opções consideradas

1. kind (Kubernetes in Docker)
2. k3d (k3s em Docker)
3. minikube
4. Kubernetes embutido no Docker Desktop

## Decisão

**Escolhida: kind**, com 1 control-plane e 2 workers, versão do Kubernetes fixada na configuração e portas 80/443 mapeadas para o host.

## Consequências

- ✅ Kubernetes upstream "puro" (componentes padrão), como o usado no próprio teste de conformidade do projeto Kubernetes.
- ✅ Cluster descartável: `kind delete` + bootstrap recria tudo via GitOps.
- ⚠️ Mais pesado que k3d (cada nó roda componentes completos).
- ⚠️ Sem LoadBalancer nativo: o acesso entra pelas portas mapeadas no nó do gateway.
- 🔁 Revisitar se a memória ficar crítica (k3d é a alternativa direta).

## Prós e contras das opções

### kind
- ✅ Upstream, multi-nó, configuração declarativa, amplamente usado em CI.
- ❌ Consumo maior; sem LoadBalancer embutido.

### k3d
- ✅ Leve, registry local e LoadBalancer embutidos.
- ❌ k3s troca componentes (ex.: datastore, ingress padrão); menos fiel a clusters gerenciados.

### minikube
- ✅ Muitos addons prontos.
- ❌ Multi-nó menos natural; drivers variam no Windows/WSL.

### Docker Desktop Kubernetes
- ✅ Zero instalação.
- ❌ Pouco configurável; versão atrelada ao Docker Desktop; difícil de recriar de forma declarativa.
