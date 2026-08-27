# Referência de integração Resend

O envio de convites utilizará o SDK Node.js oficial `resend`, com a chave em `RESEND_API_KEY` e um remetente de domínio verificado em `RESEND_FROM_EMAIL`. O método `resend.emails.send` recebe `from`, `to`, `subject` e `html`; a resposta deve verificar `{ data, error }`. Cada convite terá uma chave de idempotência no padrão `account-invite/<id>` para evitar mensagens duplicadas em reenvios dentro da janela de 24 horas.

Fontes oficiais consultadas em 2026-08-27:

- https://resend.com/docs/api-reference/emails/send-email
- https://resend.com/docs/send-with-nodejs
