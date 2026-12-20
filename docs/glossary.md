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
