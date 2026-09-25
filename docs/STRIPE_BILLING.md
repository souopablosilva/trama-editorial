# Cobrança Stripe em modo de teste

**Autor:** Manus AI

O Trama usa o Checkout hospedado e o Portal do Cliente da Stripe para assinaturas recorrentes das ofertas de membro ou Pro de cada publicação. A integração foi preparada para desenvolvimento e homologação com chaves de teste. Nenhuma chave real foi adicionada ao repositório e nenhum pagamento em modo live é necessário nesta fase.

## Arquitetura

Cada oferta pode armazenar o `price_...` criado no catálogo da Stripe, o valor exibido, a moeda e a periodicidade. Ao iniciar uma assinatura, o backend valida a sessão da leitora, a confirmação do e-mail, a publicação, a oferta publicada e a capacidade Pro do plano da conta. O navegador é redirecionado para o Checkout hospedado; os dados de cartão não passam pelo Trama.

A liberação de acesso não depende do redirecionamento do navegador. O endpoint `POST /api/webhooks/stripe` verifica a assinatura usando o corpo bruto e `STRIPE_WEBHOOK_SECRET`. Eventos de assinatura são persistidos de forma idempotente com lease recuperável, atualizam `publicationPaymentSubscriptions` e sincronizam `readerEntitlements` com origem `payment`. Assinaturas `active` ou `trialing` concedem acesso; os demais estados revogam somente entitlements originados por pagamento, preservando concessões manuais ou beta em registros separados.

O portal da Stripe permite que a leitora gerencie forma de pagamento, cancelamento e dados da assinatura sem expor essas operações ao frontend do Trama.

## Configuração local

Copie `local.env.example` para `.env` e preencha `STRIPE_SECRET_KEY` com uma chave `sk_test_...`. Instale a Stripe CLI e execute o encaminhamento abaixo enquanto o Compose estiver rodando:

```bash
stripe login
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

Copie o segredo `whsec_...` exibido pela CLI para `STRIPE_WEBHOOK_SECRET` e reinicie o serviço `app`. No Dashboard Stripe em modo de teste, crie um produto e um preço recorrente. Copie o `price_...` para a oferta na área **Acesso Pro** da publicação.

Use exclusivamente cartões de teste documentados pela Stripe. O cartão padrão de sucesso é `4242 4242 4242 4242`, com uma data futura e qualquer CVC. O teste deve cobrir sucesso, falha de pagamento, cancelamento pelo portal, replay de webhook e retomada da assinatura.

## Segurança e invariantes

As chaves secretas existem apenas no backend. O webhook recebe corpo bruto com limite de 512 KB e rejeita assinatura inválida. O identificador do evento da Stripe é único no banco para impedir reprocessamento; um processo interrompido pode ser retomado quando o lease expira. Metadados de publicação, leitora e oferta são conferidos contra entidades locais, o preço da assinatura é reconciliado com o `stripePriceId` da oferta e o vínculo original de assinatura, cliente, publicação e leitora não pode ser reatribuído por um evento posterior. URLs de retorno são limitadas a caminhos locais. Eventos antigos processados têm retenção de um ano.

A implementação não armazena cartão, CVC, endereço de cobrança ou corpo integral de eventos. A Stripe continua sendo a fonte de verdade financeira; o Trama mantém apenas os identificadores e o estado necessários para decidir o acesso editorial.

## Antes de habilitar modo live

É necessário repetir a homologação com um endpoint público HTTPS, cadastrar o webhook live separadamente, configurar o Portal do Cliente, revisar impostos e documentos comerciais e substituir somente então a chave `sk_test_...` por uma chave live. Chaves de teste e live nunca devem ser misturadas no mesmo ambiente.

## Referências

A implementação segue a documentação oficial da [Stripe sobre assinaturas](https://docs.stripe.com/billing/subscriptions/build-subscriptions), [webhooks](https://docs.stripe.com/webhooks) e [ciclo de assinaturas por eventos](https://docs.stripe.com/billing/subscriptions/webhooks).
