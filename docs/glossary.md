# Glossário

## Pagamentos

| Termo | Definição |
|---|---|
| **Pay-in** | Fluxo de entrada de dinheiro: cobrar o pagador e receber os fundos |
| **Payment intent** | Registro da intenção de cobrar um valor; percorre a máquina de estados até um estado final |
| **PSP** | Provedor de serviços de pagamento; no Pix, a instituição que gera cobranças e notifica pagamentos |
| **Adquirente** | Instituição que processa transações de cartão junto às bandeiras |
| **Pix dinâmico** | Cobrança Pix com QR code único por transação, valor definido e vencimento |
| **txid** | Identificador da transação Pix junto ao PSP |
| **Autorização** | Reserva do valor no limite do cartão, sem transferência efetiva |
| **Captura** | Confirmação da cobrança de um valor autorizado |
| **Estorno (refund)** | Devolução total ou parcial de um valor capturado |
| **Liquidação** | Transferência efetiva dos fundos do provedor para o recebedor |
| **Conciliação** | Comparação entre registros internos e os do provedor para detectar divergências |
| **PAN** | Número completo do cartão; dado sensível que nunca deve ser armazenado ou logado |
| **Tokenização** | Substituição do PAN por um token sem valor fora do provedor |
| **Unidades mínimas** | Representação de dinheiro em inteiros (centavos) para evitar erros de ponto flutuante |
| **Merchant** | Cliente da plataforma que recebe os pagamentos |

## Engenharia

| Termo | Definição |
|---|---|
| **Event sourcing** | Persistir o estado como sequência imutável de eventos; o estado atual é o resultado de aplicá-los em ordem |
| **Event store** | Banco de eventos organizado em streams, com append condicionado à versão esperada |
| **Stream** | Sequência ordenada de eventos de uma instância de agregado (ex.: `payment-{id}`) |
| **Agregado** | Fronteira de consistência do domínio; no projeto, o pagamento |
| **Decider** | Padrão com `decide(comando, estado) → eventos` e `evolve(estado, evento) → estado` |
| **Versão esperada** | Versão do stream lida antes do append; divergência indica escrita concorrente |
| **Projeção / read model** | Visão derivada dos eventos, otimizada para consulta e reconstruível por replay |
| **Subscription / checkpoint** | Leitor contínuo do event store / última posição processada por ele |
| **Upcasting** | Conversão de eventos de versões antigas para o formato atual durante a leitura |
| **Snapshot** | Estado materializado em uma versão do stream para acelerar a reidratação |
| **Evento de domínio × de integração** | Interno ao serviço, guardado no event store × contrato público publicado no Kafka |
| **Crypto-shredding** | Tornar dados ilegíveis destruindo a chave usada para cifrá-los |
| **TPV** | Total payment volume: valor total processado em um período (capturado menos estornado) |
| **Taxa de aprovação** | Proporção de tentativas autorizadas sobre autorizadas mais recusadas |
| **Conversão Pix** | Proporção de cobranças Pix emitidas que foram pagas |
| **Ticket médio** | TPV dividido pela quantidade de pagamentos |
| **Cardinalidade (métricas)** | Número de combinações distintas de atributos de uma métrica; alta cardinalidade encarece e degrada o backend |
| **Idempotência** | Propriedade de uma operação poder ser repetida sem efeito adicional |
| **Transactional outbox** | Gravação do evento na mesma transação da mudança de estado, publicado depois por um relay |
| **At-least-once** | Garantia de entrega em que mensagens podem chegar mais de uma vez |
| **DLQ** | Dead letter queue: destino de mensagens que falharam após as retentativas |
| **Circuit breaker** | Mecanismo que interrompe chamadas a uma dependência com falhas, permitindo recuperação |
| **Timeout budget** | Tempo total disponível para uma operação, dividido entre suas chamadas internas |
| **GitOps** | Modelo em que o estado desejado dos ambientes fica no Git e é reconciliado automaticamente |
| **Golden path** | Caminho padronizado (templates, chart, lib) para criar e operar serviços |
| **Tail sampling** | Decisão de amostragem de traces tomada após o trace completo (ex.: manter todos os erros) |
| **SLO / burn rate** | Objetivo de nível de serviço / velocidade com que o orçamento de erro está sendo consumido |
| **Constituição (SDD)** | Conjunto de princípios inegociáveis que guia especificações e código gerado |
| **Spec Kit** | Toolkit aberto de SDD: CLI `specify` e comandos/skills no agente de código para cada fase |
| **Preset (Spec Kit)** | Camada versionada que altera templates e comandos para impor padrões de uma organização |
| **Portão de qualidade (SDD)** | Etapa que precisa ser concluída antes de avançar: clarify, checklist, analyze, converge |
| **Converge** | Comparação do código com spec, plano e tarefas que só acrescenta tarefas pendentes, até "Converged" |
| **Flow-forward** | Modelo em que specs entregues são imutáveis e mudanças geram novas specs que substituem ou estendem as anteriores |
