# Política de retenção de dados

**Autor:** Manus AI

Esta política descreve o comportamento técnico do Trama durante o pré-lançamento. O banco central continua descartável conforme `DEVELOPMENT_DATA_POLICY.md`; ainda assim, os ambientes locais e de homologação aplicam os mesmos prazos que devem orientar produção.

| Categoria | Retenção | Comportamento |
| --- | --- | --- |
| Sessão local | 14 dias | O JWT expira automaticamente e é invalidado quando a senha muda. Não há sessão persistente no banco. |
| Token de recuperação de senha | 30 minutos | Tokens usados ou expirados são removidos pelo scheduler. Apenas o hash é armazenado. |
| Token de verificação de e-mail | 24 horas | Tokens usados ou expirados são removidos pelo scheduler. Apenas o hash é armazenado. |
| Convite de conta ou publicação | Até expirar; encerrados por até 30 dias | Convites aceitos, revogados ou expirados há mais de 30 dias são removidos pelo scheduler. |
| Buckets antiabuso de e-mail | Até a janela expirar | A limpeza ocorre em cada ciclo do scheduler. Identificadores são derivados com HMAC. |
| Eventos de entrega de e-mail | 90 dias | Eventos antigos são removidos automaticamente. O Trama não armazena IP nem user agent. |
| Eventos de webhooks de publicação | 90 dias | Eventos e tentativas antigos concluídos são removidos automaticamente. |
| Eventos processados da Stripe | 365 dias | Somente metadados mínimos de idempotência são mantidos; payload integral e dados de cartão não são armazenados. |
| Conteúdo, configurações, audiência e assinaturas | Enquanto a conta/publicação existir | Esses dados formam o produto ativo e devem ser removidos em uma futura rotina explícita de encerramento de conta. |
| Auditoria administrativa | Enquanto a publicação existir | O histórico é imutável no produto. A exclusão definitiva de uma publicação deverá remover sua auditoria no mesmo fluxo controlado. |
| Supressão de e-mail | Enquanto necessária para impedir novos envios | Bounces permanentes e complaints permanecem suprimidos até revisão administrativa ou exclusão legítima do endereço. |

## Princípios

O Trama coleta apenas o necessário para autenticação, operação editorial, consentimento, entrega e cobrança. Segredos de integração não são persistidos em texto puro. Dados de uma publicação não podem ser usados por outra. Rotinas de retenção devem ser idempotentes e não podem apagar conteúdo editorial ativo silenciosamente.

Antes do lançamento público, ainda será necessário implementar e homologar um fluxo explícito de encerramento de conta, incluindo exportação, período de recuperação, exclusão definitiva e registro da operação. Essa capacidade é deliberadamente separada da limpeza automática de artefatos temporários.
