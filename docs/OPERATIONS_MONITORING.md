# Prontidão e monitoramento operacional

**Autor:** Manus AI

O Trama separa **liveness** de **readiness**. `GET /health/live` informa apenas que o processo HTTP está executando. `GET /health` consulta o banco e responde `503` quando a aplicação não está pronta para receber tráfego. A resposta pública é deliberadamente mínima e não revela quais integrações ou segredos estão configurados.

O scheduler monitora quatro fluxos críticos: publicação agendada, entrega de newsletters, entrega de webhooks por publicação e exclusão definitiva de contas após a janela de recuperação. Quando um ciclo apresenta falhas, o Trama produz um alerta no formato JSON documentado para receivers webhook do Alertmanager. A resolução também é enviada quando o fluxo volta ao estado saudável.

## Configuração

Defina `OPERATIONAL_ALERT_WEBHOOK_URL` com uma URL HTTPS pública e `OPERATIONAL_ALERT_WEBHOOK_SECRET` com um segredo de ao menos 32 caracteres. As duas variáveis são obrigatórias em conjunto; ausentes, os alertas externos ficam desabilitados sem impedir desenvolvimento local.

O receiver recebe `Authorization: Bearer <segredo>` e o payload padrão do Alertmanager v4. Ele deve validar esse segredo, responder com status `2xx` em até dez segundos e não redirecionar a requisição.

## Controle de ruído

O estado de cada alerta é persistido por fingerprint. Uma falha nova é enviada imediatamente; repetições no mesmo estado são agrupadas por uma hora; falhas de entrega ao receiver podem ser tentadas novamente após cinco minutos; resoluções sem uma falha anterior não são notificadas. O contexto contém apenas contagens operacionais e não inclui e-mail, IP, conteúdo editorial ou dados de pagamento.

Uma falha ao cancelar assinaturas Stripe ou executar o purge preserva os dados para retry, encerra o ciclo com erro e emite `account_deletion_failed` como alerta crítico.

## Operação local e futura

Em desenvolvimento, deixe o receiver vazio e consulte logs e `/health`. Antes de qualquer deploy, conecte um receiver de homologação, force uma falha controlada do scheduler, confirme a notificação e depois confirme o evento de resolução. A configuração do serviço web continua apontando para `/health`; sistemas de liveness podem usar `/health/live`.

A forma do payload segue a [configuração oficial de webhooks do Alertmanager](https://prometheus.io/docs/alerting/latest/configuration/).
