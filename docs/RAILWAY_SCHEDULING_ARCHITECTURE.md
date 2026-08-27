# Arquitetura de agendamento local e Railway

O Trama executará publicações agendadas localmente por um processo Node curto e idempotente, disparado a cada minuto. Ele consulta o MySQL por conteúdos com `status = scheduled` e `scheduledFor` vencido, publica somente itens ainda pendentes e mantém o `taskUid` como identificador de rastreio. Essa abordagem mantém o Docker local e a Railway com os mesmos serviços: aplicação, MySQL e executor cron.

Na Railway, um cron job inicia o serviço, executa a tarefa e encerra. Serviços ligados a um repositório GitHub podem fazer deploy automático para a branch configurada. A infraestrutura atual deve ser declarada em `.railway/railway.ts`; `railway.toml` está em descontinuação. [1][2][3]

Uma fila BullMQ com Valkey permanece uma alternativa para picos, menor latência e tarefas mais pesadas. BullMQ é MIT e Valkey usa BSD-3; ambos podem ser auto-hospedados sem cobrança por cliente. Esta primeira etapa não introduzirá Redis/Valkey, porque o cron Node/MySQL reduz serviços e preserva paridade com o banco atual. [4][5]

Supabase Cron usa `pg_cron` no PostgreSQL. Como o Trama já usa MySQL, usar Supabase apenas para acionar uma URL adicionaria uma dependência entre bancos sem reduzir a complexidade do primeiro deploy. [6]

## Referências

[1] Railway. [Cron jobs, workers and queues](https://docs.railway.com/guides/cron-workers-queues).
[2] Railway. [GitHub autodeploys](https://docs.railway.com/deployments/github-autodeploys).
[3] Railway. [Infrastructure as Code](https://docs.railway.com/infrastructure-as-code).
[4] BullMQ. [Licenciamento e recursos](https://bullmq.io/).
[5] Valkey. [Licença BSD-3](https://github.com/valkey-io/valkey/blob/unstable/COPYING).
[6] Supabase. [Cron](https://supabase.com/docs/guides/cron).
