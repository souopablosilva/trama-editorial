# Integração Resend e segurança dos e-mails transacionais

**Autor:** Manus AI
**Atualizado em:** 24 de setembro de 2026

## Estado da implementação

O Trama Editorial usa o SDK oficial `resend` para quatro disparos transacionais: convite de conta, verificação de e-mail, recuperação de senha e reenvio da verificação. A aplicação lê `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `RESEND_TEST_MODE`, `RESEND_TEST_RECIPIENT_EMAIL` e `APP_URL` exclusivamente no servidor.

Cada mensagem recebe uma chave de idempotência associada ao registro que a originou. Tokens são aleatórios, armazenados somente como hash, vinculados a uma pessoa, têm expiração e são consumidos uma única vez. Os links são construídos a partir de `APP_URL`, e não do cabeçalho `Host` enviado pelo cliente.

O repositório está preparado para receber as variáveis no ambiente Railway, mas não comprova que elas tenham sido preenchidas no serviço implantado. A credencial disponível nesta sessão da Resend é restrita a envio. Essa restrição reduz o impacto do vazamento da chave, mas também impede consultar domínios, logs, métricas, webhooks e e-mails enviados. Portanto, o envio real para pessoas e a verificação de um domínio próprio ainda precisam de validação operacional no ambiente implantado.

## Proteção contra email pumping

As rotas que podem gerar e-mails usam quotas persistentes em janelas fixas. Os identificadores de destinatário e endereço IP são armazenados como HMAC; o banco não recebe o e-mail nem o IP em texto puro na tabela de quotas.

| Fluxo | Destinatário | IP | Teto global |
| --- | ---: | ---: | ---: |
| Cadastro | 3 por dia | 5 por hora e 20 por dia | 50 por hora e 200 por dia |
| Recuperação de senha | 1 por 15 minutos e 5 por dia | 10 por hora e 30 por dia | 100 por hora e 500 por dia |
| Reenvio de verificação | 1 por 15 minutos e 5 por dia | 10 por hora | 100 por hora |
| Convite de conta | 3 por hora e 10 por dia | 20 por hora | 100 por hora |

A recuperação de senha continua respondendo de forma genérica quando a conta não existe ou quando a quota foi atingida. Isso evita revelar quais e-mails possuem cadastro. Cadastro e convites retornam erro de excesso de solicitações antes de criar registros ou chamar a Resend. O reenvio de verificação é autenticado e retorna um estado limitado sem gerar um token novo.

Em produção, a resposta da solicitação de recuperação respeita um piso uniforme de duração para reduzir enumeração por diferença de tempo. O servidor também envia `Referrer-Policy: no-referrer`, evitando que tokens presentes nas URLs de verificação, convite ou recuperação sejam encaminhados a outros sites pelo navegador.

A Resend aplica um limite técnico de requisições por segundo, mas esse limite protege a API do provedor e não substitui controles por conta, destinatário e IP na aplicação.[2] A OWASP recomenda resposta uniforme, tokens aleatórios e de uso único, expiração e proteção contra solicitações automatizadas excessivas por conta, CAPTCHA ou controles equivalentes.[1]

## Riscos residuais antes do lançamento público

A proteção atual contém repetição contra uma pessoa, abuso por um mesmo IP e custo global inesperado. Ela não bloqueia integralmente uma rede distribuída que use muitos IPs e muitos destinatários. Antes de abrir cadastro ao público, o próximo reforço recomendado é adicionar um desafio adaptativo, como Turnstile, ao cadastro e à recuperação de senha, além de limitação na borda do hosting.

A observabilidade também está incompleta. O produto deve receber webhooks assinados da Resend para registrar `delivered`, `bounced`, `complained` e `failed`, monitorar reputação e suprimir automaticamente endereços problemáticos. A chave de envio da aplicação deve permanecer separada de uma credencial administrativa usada apenas para configurar domínio e webhooks.

## Validação operacional necessária

Para declarar a integração como pronta em produção, é necessário confirmar no ambiente implantado que `APP_URL` usa HTTPS, que o domínio remetente está verificado, que `RESEND_TEST_MODE` está desativado, que `RESEND_FROM_EMAIL` pertence ao domínio verificado e que um cadastro controlado produz uma entrega real. Depois do teste, deve-se conferir o evento de entrega na Resend e validar que respostas de bounce ou complaint chegam ao webhook do Trama.

## References

[1]: https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html "OWASP Forgot Password Cheat Sheet"
[2]: https://resend.com/docs/knowledge-base/account-quotas-and-limits "Resend account quotas and limits"
