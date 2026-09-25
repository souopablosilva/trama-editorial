# Arquitetura de agendamento local e Railway

**Autor:** Manus AI
**Atualizado em:** 24 de setembro de 2026

O Trama usa um processo Node curto e idempotente para duas rotinas: publicar conteúdos agendados e entregar campanhas de newsletter confirmadas. O Docker Compose executa esse processo a cada minuto. A configuração futura da Railway usa um cron job, que inicia o processo, executa as duas rotinas e encerra.[1]

## Publicações agendadas

O executor consulta o MySQL por conteúdos com `status = scheduled` e `scheduledFor` vencido. Ele publica somente itens ainda pendentes e mantém `taskUid` como identificador de rastreio. Uma falha é registrada no conteúdo agendado e não impede o processamento dos demais itens.

## Campanhas de newsletter

A preparação de uma campanha cria um snapshot de destinatários, mas não autoriza envio. Depois da confirmação explícita na interface, a campanha passa a `queued`. O worker consulta apenas campanhas `queued` ou `sending`.

Cada entrega é reivindicada com uma atualização condicional no MySQL. O registro recebe estado `processing`, contador de tentativas e lease temporal. Outro processo só pode recuperar a entrega depois que o lease expira. Essa abordagem reduz duplicação sem adicionar uma infraestrutura de fila.

O worker envia um lote limitado por execução. Ele mantém a mesma chave idempotente durante retries automáticos e respeita um intervalo configurável entre chamadas à Resend. Após a última tentativa, a entrega passa a `failed`. A interface permite um retry manual, que cria uma nova geração idempotente.

A Resend retém chaves idempotentes por 24 horas.[4] Se uma entrega permanecer incerta até perto desse limite, o Trama não repete a chamada automaticamente. O registro passa a falha para revisão manual. Esse comportamento prioriza não duplicar mensagens.

## Escolha de infraestrutura

| Opção | Vantagem | Custo operacional | Decisão atual |
| --- | --- | --- | --- |
| Cron Node + MySQL | Reaproveita banco, deploy e observabilidade atuais | Latência de até um ciclo e throughput controlado | **Adotada** |
| BullMQ + Valkey | Fila dedicada, concorrência e retries avançados | Novo serviço, nova persistência e operação adicional | Adiar até haver volume |
| Supabase Cron | Agendamento gerenciado | Introduz PostgreSQL apenas para acionar o sistema MySQL | Não adotar |

BullMQ com Valkey continua sendo a alternativa para picos, menor latência ou tarefas pesadas. Ambos podem ser auto-hospedados. O incremento atual não os introduz porque o volume inicial cabe em lotes processados pelo MySQL.[5] [6]

## Configuração

`SCHEDULE_POLL_SECONDS` controla o intervalo do scheduler local. `NEWSLETTER_DELIVERY_BATCH_SIZE` limita destinatários por execução. `NEWSLETTER_DELIVERY_MAX_ATTEMPTS` define retries automáticos. `NEWSLETTER_DELIVERY_LEASE_MS` controla a recuperação de processos interrompidos. `NEWSLETTER_SEND_INTERVAL_MS` limita o ritmo de chamadas à Resend.

Na Railway, a infraestrutura permanece declarada em `.railway/railway.ts`; `railway.toml` está em descontinuação. Serviços ligados ao GitHub podem fazer deploy automático da branch configurada.[2] [3]

## References

[1]: https://docs.railway.com/guides/cron-workers-queues "Railway: Cron jobs, workers and queues"
[2]: https://docs.railway.com/deployments/github-autodeploys "Railway: GitHub autodeploys"
[3]: https://docs.railway.com/infrastructure-as-code "Railway: Infrastructure as Code"
[4]: https://resend.com/docs/dashboard/emails/idempotency-keys "Resend: Idempotency Keys"
[5]: https://bullmq.io/ "BullMQ: Licensing and features"
[6]: https://github.com/valkey-io/valkey/blob/unstable/COPYING "Valkey BSD-3 license"
