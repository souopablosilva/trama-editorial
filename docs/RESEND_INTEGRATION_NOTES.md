# Entrega de e-mails e proteção dos formulários públicos

**Autor:** Manus AI
**Atualizado em:** 24 de setembro de 2026

## Estado atual

O Trama Editorial usa o SDK oficial `resend` para convites de conta, verificação de e-mail e recuperação de senha. O reenvio de verificação reutiliza o mesmo fluxo. Cada mensagem possui uma chave de idempotência ligada ao registro que a originou. Os tokens são aleatórios, armazenados somente como hash, expiram e são consumidos uma única vez. Os links usam `APP_URL`, sem confiar no cabeçalho `Host` enviado pelo cliente.

O sistema também possui o endpoint `POST /api/webhooks/resend`. Ele recebe o corpo bruto, verifica os cabeçalhos `svix-id`, `svix-timestamp` e `svix-signature` com `RESEND_WEBHOOK_SECRET` e só então persiste o evento. O identificador do webhook é único no banco, portanto novas tentativas da Resend não duplicam o registro. Eventos `delivered`, `bounced`, `complained`, `failed` e `suppressed` aparecem na área **Saúde dos e-mails** do painel da plataforma.[2] [3]

Bounces permanentes, complaints e supressões alimentam uma lista global de bloqueio. Bounces transitórios são registrados, mas não bloqueiam o endereço. Antes de chamar a Resend, todo envio transacional consulta a lista. Assinantes de newsletter afetados passam ao estado `suppressed`, deixam de entrar em novas filas e não são reativados automaticamente quando a Resend remove uma supressão. Depois da remoção técnica, uma nova inscrição explícita pode reativar o assinante, pois ela constitui um novo consentimento.

O cadastro aberto e a recuperação de senha aceitam Cloudflare Turnstile. O widget só aparece quando `TURNSTILE_SITE_KEY` e `TURNSTILE_SECRET_KEY` estão presentes. O servidor envia o token ao endpoint Siteverify, valida a ação esperada e, quando configurado, exige `TURNSTILE_EXPECTED_HOSTNAME`. Sem as duas chaves, o recurso permanece desligado para não impedir o desenvolvimento local.

## Proteção contra email pumping

As rotas que podem gerar e-mails usam quotas persistentes em janelas fixas. Os identificadores de destinatário e endereço IP são armazenados como HMAC; o banco não recebe esses valores em texto puro na tabela de quotas.

| Fluxo | Destinatário | IP | Teto global |
| --- | ---: | ---: | ---: |
| Cadastro | 3 por dia | 5 por hora e 20 por dia | 50 por hora e 200 por dia |
| Recuperação de senha | 1 por 15 minutos e 5 por dia | 10 por hora e 30 por dia | 100 por hora e 500 por dia |
| Reenvio de verificação | 1 por 15 minutos e 5 por dia | 10 por hora | 100 por hora |
| Convite de conta | 3 por hora e 10 por dia | 20 por hora | 100 por hora |

A recuperação de senha continua respondendo de forma genérica quando a conta não existe ou quando a quota foi atingida. Em produção, a resposta respeita um piso uniforme de duração para reduzir enumeração por diferença de tempo. O servidor também envia `Referrer-Policy: no-referrer`, evitando que tokens presentes nas URLs sejam encaminhados a outros sites pelo navegador. Essas medidas seguem as recomendações da OWASP para recuperação de senha.[1]

O Turnstile complementa as quotas nos dois formulários públicos com maior risco de automação. A validação acontece exclusivamente no servidor e precede o consumo da quota do destinatário, impedindo que desafios inválidos esgotem o limite de uma terceira pessoa. O token tem ação vinculada ao formulário, expira rapidamente e só pode ser validado uma vez, conforme o contrato do Cloudflare Turnstile.[4]

## Configuração local

O arquivo `local.env.example` traz o modo de teste da Resend e o par oficial de chaves Turnstile que sempre aprova em `localhost`. Esse par não deve ser usado em produção.[5] Para enviar pela Resend sem domínio próprio, `RESEND_TEST_MODE=true` mantém `onboarding@resend.dev` como remetente e permite apenas o endereço definido em `RESEND_TEST_RECIPIENT_EMAIL`.[6]

`RESEND_WEBHOOK_SECRET` é diferente da chave de envio. Ele é fornecido quando um endpoint de webhook é criado na Resend. A Resend não consegue chamar `localhost` diretamente. O teste automatizado cobre assinatura, normalização e persistência; um teste ponta a ponta do webhook exige uma URL HTTPS acessível ou um encaminhador de desenvolvimento.

Os eventos de entrega permanecem por 90 dias. O executor periódico remove registros mais antigos junto com os buckets expirados de quota. Supressões ativas não seguem essa retenção, pois precisam permanecer disponíveis para impedir novos envios.

## O que ainda depende de validação externa

O código está pronto, mas o projeto continua sendo testado apenas localmente. Ainda é necessário executar os fluxos completos com a credencial Resend, conferir a entrega ao destinatário de teste e apontar um webhook da Resend para uma URL acessível. Um domínio remetente próprio, DNS, webhooks públicos e chaves Turnstile reais só serão necessários na preparação do ambiente publicado.

Antes do lançamento público, também será necessário aplicar limitação na borda do hosting. As quotas e o Turnstile reduzem o abuso na aplicação, mas uma camada de borda continua útil contra redes distribuídas e excesso de conexões antes que a requisição alcance o Node.js.

## References

[1]: https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html "OWASP Forgot Password Cheat Sheet"
[2]: https://resend.com/docs/webhooks/verify-webhooks-requests "Resend: Verify Webhook Requests"
[3]: https://resend.com/docs/webhooks/event-types "Resend: Webhook Event Types"
[4]: https://developers.cloudflare.com/turnstile/get-started/server-side-validation/ "Cloudflare Turnstile: Server-side validation"
[5]: https://developers.cloudflare.com/turnstile/troubleshooting/testing/ "Cloudflare Turnstile: Testing"
[6]: https://resend.com/docs/knowledge-base/what-email-addresses-to-use-for-testing "Resend: What email addresses to use for testing"
