# Integrações por publicação

**Autor:** Manus AI

O Trama expõe integrações no escopo de uma única **publication**. Uma chave de API ou um endpoint de webhook criado em um blog não pode ler dados nem receber eventos de outro blog.

## API de conteúdo

A chave é criada em **Integrações** e o segredo completo aparece uma única vez. O banco guarda somente o hash SHA-256. Chaves podem expirar e podem ser revogadas sem afetar outras publicações.

As duas rotas disponíveis são:

```text
GET /api/v1/publications/:publicationSlug/content
GET /api/v1/publications/:publicationSlug/content/:contentSlug
Authorization: Bearer trama_pk_...
```

A primeira rota lista metadados editoriais. A segunda retorna o conteúdo completo do item solicitado. A autorização valida a chave, a publicação vinculada e o slug informado. As respostas usam `Cache-Control: no-store`.

## Webhooks de saída

A proprietária pode criar endpoints HTTPS, escolher eventos, rotacionar o segredo e desativar o destino. Os eventos suportados são:

- `content.created`
- `content.updated`
- `content.archived`
- `publication.updated`
- `newsletter.campaign.queued`
- `team.member.updated`

O segredo de assinatura é derivado de `PUBLICATION_WEBHOOK_SECRET` e de um salt por endpoint. O segredo aparece somente na criação ou rotação. O banco não guarda o segredo utilizável em texto puro.

Cada requisição contém os cabeçalhos abaixo:

```text
trama-id: <identificador estável do evento>
trama-timestamp: <Unix timestamp em segundos>
trama-signature: v1=<HMAC-SHA256>
```

A assinatura é calculada sobre:

```text
<trama-id>.<trama-timestamp>.<corpo JSON exato>
```

O consumidor deve recalcular o HMAC com o segredo, comparar em tempo constante, rejeitar timestamps antigos e tratar `trama-id` como chave idempotente.

## Entrega e novas tentativas

O scheduler busca entregas pendentes, adquire um lease atômico e envia cada evento uma vez por tentativa. Respostas `2xx` concluem a entrega. Os códigos `408`, `425`, `429` e `5xx`, além de falhas de rede, usam backoff exponencial até o limite configurado. Outros códigos `4xx` encerram a entrega como falha permanente.

O painel mostra o endpoint, o evento, o estado, o número de tentativas e a resposta mais recente. Endpoints desativados não recebem novos eventos e entregas ainda pendentes passam para `skipped`. Eventos e entregas concluídas têm retenção operacional de 90 dias.

## Proteção contra SSRF

Webhooks permitem que uma URL fornecida pelo usuário gere uma requisição do servidor. A OWASP identifica esse fluxo como uma superfície típica de **Server-Side Request Forgery (SSRF)** e recomenda validação rigorosa, defesa em profundidade e desativação de redirecionamentos automáticos.[1]

O Trama aceita somente HTTPS na porta 443, recusa credenciais embutidas, `localhost`, domínios `.local`, redes privadas, loopback, link-local, documentação e endereços reservados. O DNS é validado na criação e novamente em cada tentativa. A conexão usa o IP público validado e preserva o hostname original para TLS, evitando uma segunda resolução entre a validação e a conexão. Redirecionamentos não são seguidos.

## Configuração

```text
PUBLICATION_WEBHOOK_SECRET=<mínimo de 32 caracteres>
PUBLICATION_WEBHOOK_BATCH_SIZE=20
PUBLICATION_WEBHOOK_MAX_ATTEMPTS=5
PUBLICATION_WEBHOOK_TIMEOUT_MS=10000
PUBLICATION_WEBHOOK_LEASE_MS=120000
```

Sem `PUBLICATION_WEBHOOK_SECRET`, a API de criação de endpoints permanece bloqueada e o worker não processa entregas. As chaves de API continuam funcionais porque usam segredos próprios com hash persistido.

## Referências

[1]: https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html "OWASP Server-Side Request Forgery Prevention Cheat Sheet"
