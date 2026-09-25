# Entrega de e-mails, newsletters e proteção dos formulários públicos

**Autor:** Manus AI
**Atualizado em:** 24 de setembro de 2026

## Estado atual

O Trama Editorial usa o SDK oficial `resend` para convites de conta, verificação de e-mail, recuperação de senha e campanhas de newsletter. Todas as mensagens são enviadas com uma opção HTTP de idempotência vinculada ao registro que as originou. A Resend retém essas chaves por 24 horas e devolve a resposta original quando recebe uma repetição com o mesmo conteúdo.[7]

Convites, verificações e recuperações usam tokens aleatórios. O banco armazena apenas seus hashes. Esses tokens expiram e são consumidos uma única vez. Os links usam `APP_URL`, sem confiar no cabeçalho `Host` enviado pelo cliente.

As newsletters seguem o ciclo `draft → prepared → queued → sending → sent | partially_failed`. **Preparar audiência não envia mensagens.** Essa ação cria um snapshot imutável dos assinantes ativos. Uma segunda ação exige confirmação explícita da pessoa editora antes de liberar a campanha para o worker.

Enquanto a campanha estiver em `prepared`, a pessoa editora pode descartar o snapshot e voltar ao rascunho. Depois da confirmação, a audiência não pode mais ser alterada; somente falhas podem ser reenfileiradas em uma nova geração idempotente.

O backend recusa a confirmação e o retry manual quando a configuração de entrega está incompleta. Isso evita campanhas presas na fila sem credencial, endereço base, destinatário de teste ou segredo de descadastro válido.

O executor periódico processa a fila em lotes. Cada destinatário é reivindicado com um lease atômico no MySQL, recebe no máximo três tentativas automáticas e mantém a mesma chave idempotente durante esses retries. Se um processo cair depois de chamar a Resend, o lease permite a recuperação. Quando a incerteza ultrapassa a janela idempotente do provedor, o sistema não arrisca um reenvio automático: marca a entrega para revisão e exige um retry manual, que cria uma nova geração idempotente.

Antes de cada chamada ao provedor, o worker confirma que o assinante continua ativo na mesma publicação e que o endereço não entrou na lista global de supressão. Assim, um descadastro feito depois da preparação da audiência ainda impede a entrega.

## Webhooks, métricas e supressões

O endpoint `POST /api/webhooks/resend` recebe o corpo bruto, verifica os cabeçalhos `svix-id`, `svix-timestamp` e `svix-signature` com `RESEND_WEBHOOK_SECRET` e só então persiste o evento. O identificador do webhook é único no banco, portanto novas tentativas da Resend não duplicam o registro nem as métricas, mesmo quando chegam concorrentemente. Eventos `sent`, `delivered`, `bounced`, `complained`, `failed` e `suppressed` atualizam a entrega individual da campanha e aparecem nas áreas de audiência e **Saúde dos e-mails**.[2] [3]

Eventos `email.opened` e `email.clicked` alimentam contagens totais, destinatários únicos e taxas por campanha e por publicação.[3] [9] [10] O Trama guarda o primeiro e o último evento de cada entrega. Para reduzir dados pessoais e impedir a persistência acidental de tokens, não armazena IP ou user agent e remove query strings e fragmentos das URLs clicadas.

As aberturas são apresentadas como **estimativas**, pois dependem do carregamento de um pixel e podem ser afetadas por bloqueios de imagem ou mecanismos de privacidade. Além disso, a Resend deixa o tracking desabilitado por padrão: os eventos só chegam depois que abertura ou clique forem habilitados em um domínio com subdomínio de tracking verificado.[11]

Bounces permanentes, complaints e supressões alimentam uma lista global de bloqueio. Bounces transitórios são registrados, mas não bloqueiam o endereço. Todo envio consulta a lista antes de chamar a Resend. Assinantes afetados passam ao estado `suppressed`, deixam de entrar em novas campanhas e não são reativados automaticamente quando a Resend remove uma supressão. Depois da remoção técnica, somente uma nova inscrição explícita pode reativar o assinante.

Os eventos de entrega permanecem por 90 dias. O executor periódico remove registros mais antigos junto com os buckets expirados de quota. Supressões ativas não seguem essa retenção, pois precisam continuar impedindo novos envios.

## Descadastro

Cada newsletter inclui um link assinado e escopado por publicação, assinante e endereço. A URL pública é `/unsubscribe`. Um `GET` mostra uma confirmação e não altera o banco, o que evita cancelamentos provocados por scanners de links. O `POST` efetiva o descadastro. Pedidos com `List-Unsubscribe=One-Click` recebem uma resposta vazia com status 200, enquanto o fluxo manual recebe uma página de confirmação.

O e-mail inclui `List-Unsubscribe` e `List-Unsubscribe-Post: List-Unsubscribe=One-Click`. Esse contrato permite que provedores de caixa postal apresentem sua própria ação de cancelamento e segue a orientação publicada pela Resend para mensagens em massa.[8]

## Proteção contra email pumping

As rotas que geram e-mails transacionais usam quotas persistentes em janelas fixas. Os identificadores de destinatário e endereço IP são armazenados como HMAC; a tabela de quotas não recebe esses valores em texto puro.

| Fluxo | Destinatário | IP | Teto global |
| --- | ---: | ---: | ---: |
| Cadastro | 3 por dia | 5 por hora e 20 por dia | 50 por hora e 200 por dia |
| Recuperação de senha | 1 por 15 minutos e 5 por dia | 10 por hora e 30 por dia | 100 por hora e 500 por dia |
| Reenvio de verificação | 1 por 15 minutos e 5 por dia | 10 por hora | 100 por hora |
| Convite de conta | 3 por hora e 10 por dia | 20 por hora | 100 por hora |

A recuperação de senha responde de forma genérica quando a conta não existe ou quando a quota foi atingida. Em produção, a resposta respeita um piso uniforme de duração para reduzir enumeração por diferença de tempo. O servidor envia `Referrer-Policy: no-referrer`, evitando que tokens nas URLs sejam encaminhados a outros sites. Essas medidas seguem as recomendações da OWASP.[1]

O cadastro aberto e a recuperação de senha aceitam Cloudflare Turnstile. O widget só aparece quando `TURNSTILE_SITE_KEY` e `TURNSTILE_SECRET_KEY` estão presentes. O servidor envia o token ao Siteverify, valida a ação esperada e, quando configurado, exige `TURNSTILE_EXPECTED_HOSTNAME`. A validação acontece antes de consumir a quota do destinatário, impedindo que desafios inválidos esgotem o limite de uma terceira pessoa.[4]

## Configuração local

O arquivo `local.env.example` traz o modo de teste da Resend e o par oficial de chaves Turnstile que sempre aprova em `localhost`. Esse par não deve ser usado em produção.[5] Com `RESEND_TEST_MODE=true`, o Trama usa `onboarding@resend.dev` e permite apenas o endereço definido em `RESEND_TEST_RECIPIENT_EMAIL`.[6]

O worker também exige `APP_URL` e `NEWSLETTER_UNSUBSCRIBE_SECRET`. Os parâmetros `NEWSLETTER_DELIVERY_BATCH_SIZE`, `NEWSLETTER_DELIVERY_MAX_ATTEMPTS`, `NEWSLETTER_DELIVERY_LEASE_MS` e `NEWSLETTER_SEND_INTERVAL_MS` controlam volume, retries, recuperação de processos interrompidos e ritmo de chamadas à API.

No modo de teste, uma campanha pode conter vários assinantes no snapshot, mas somente o destinatário autorizado será enviado à Resend. Os demais serão marcados como ignorados. Para testar o percurso completo com uma entrega, use o endereço da conta Resend como assinante da publicação.

`RESEND_WEBHOOK_SECRET` é diferente da chave de envio. A Resend não chama `localhost` diretamente. Os testes automatizados cobrem assinatura, normalização, idempotência e atualização de status. Um teste ponta a ponta do webhook exige uma URL HTTPS acessível ou um encaminhador de desenvolvimento.

## O que ainda depende de validação externa

O código continua sendo validado localmente. Ainda é necessário executar cadastro, recuperação de senha e uma campanha completa com a credencial de teste. Essa campanha deve passar por criação, preparação, confirmação, processamento do scheduler, entrega ao destinatário autorizado e descadastro.

Um domínio remetente próprio, DNS, webhook público, tracking de abertura e clique, chaves Turnstile reais e limitação na borda só serão necessários na preparação do ambiente publicado. As quotas e o Turnstile reduzem o abuso na aplicação, mas a camada de borda continua útil contra redes distribuídas e excesso de conexões antes que a requisição alcance o Node.js.

## References

[1]: https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html "OWASP Forgot Password Cheat Sheet"
[2]: https://resend.com/docs/webhooks/verify-webhooks-requests "Resend: Verify Webhook Requests"
[3]: https://resend.com/docs/webhooks/event-types "Resend: Webhook Event Types"
[4]: https://developers.cloudflare.com/turnstile/get-started/server-side-validation/ "Cloudflare Turnstile: Server-side validation"
[5]: https://developers.cloudflare.com/turnstile/troubleshooting/testing/ "Cloudflare Turnstile: Testing"
[6]: https://resend.com/docs/knowledge-base/what-email-addresses-to-use-for-testing "Resend: What email addresses to use for testing"
[7]: https://resend.com/docs/dashboard/emails/idempotency-keys "Resend: Idempotency Keys"
[8]: https://resend.com/docs/dashboard/emails/add-unsubscribe-to-transactional-emails "Resend: Add an unsubscribe link to transactional emails"
[9]: https://resend.com/docs/webhooks/emails/opened "Resend: email.opened webhook"
[10]: https://resend.com/docs/webhooks/emails/clicked "Resend: email.clicked webhook"
[11]: https://resend.com/docs/dashboard/domains/tracking "Resend: Open and Click Tracking"
