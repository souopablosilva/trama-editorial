# Mapa de dados e dependências do Trama CMS

Este mapa registra o estado do modelo multiblog e orienta as próximas extensões do Trama. A regra transversal é que dados editoriais e de audiência devem pertencer a uma **publication** e só podem ser expostos depois de validar a associação do usuário àquela publicação.

| Domínio | Entidades existentes | Chave de isolamento | Fluxos já suportados | Próxima dependência |
| --- | --- | --- | --- | --- |
| Identidade e acesso | `users`, `publications`, `publicationMembers` | `publicationId` + papel `owner`, `editor` ou `author` | Publicações independentes, domínio personalizado, workspaces e permissões contextuais | Perfis públicos de autor e convite de integrantes |
| Conteúdo e SEO | `contentItems`, `contentTemplates` | `contentItems.publicationId` | News, guias, workflows, SEO, canônico, social, agenda e templates | Checklist de publicação e validação de links |
| Governança | `contentRevisions`, `editorialNotes`, `editorialReviews` | `publicationId` e `contentItemId` | Snapshots, notas, pedido e aprovação de revisão | Restauração explícita de revisão e atribuição pública de autoria |
| Descoberta | `contentRelations`, `learningPaths`, `learningPathItems`, `contentTags`, `siteNavigationItems` | A publicação é validada nos itens de origem e destino | Relações, próxima leitura, trilhas, taxonomia e navegação | Arquivos por tag/autora e recomendações com sinal de leitura |
| Audiência | `newsletterSubscribers`, `teamInterestLeads`, `readerLibraryItems` | `publicationId` | Inscrição, leads de equipe e biblioteca pessoal com ação de salvar e rota pública contextual | Preferências, segmentos, campanhas e métricas de envio |

## Dependências das próximas extensões

| Evolução | Novas entidades ou colunas recomendadas | Dependências obrigatórias | Regra de escopo |
| --- | --- | --- | --- |
| Analytics editorial | `contentEvents`, `publicationMetricRollups` | `contentItems`, `publications` | Eventos incluem `publicationId`; agregações nunca combinam blogs sem filtro explícito. |
| Camada Pro | `publicationPlans`, `contentAccessRules`, `readerEntitlements` | `publications`, `contentItems`, `users` | Acesso deve ser decidido por publicação e pelo vínculo do leitor. |
| Newsletter segmentada | `subscriberInterests`, `audienceSegments`, `newsletterCampaigns`, `campaignDeliveries` | `newsletterSubscribers`, `publications` | Segmentos e campanhas são inteiramente contextuais. |
| Autoria pública | `authorProfiles` ou extensão de `publicationMembers` | `users`, `publicationMembers` | Um perfil pode variar por publicação; não usar dados globais como fallback. |
| Integrações e auditoria | `publicationApiKeys`, `webhookEndpoints`, `adminAuditEvents` | `publications`, `users` | Segredos e logs precisam portar `publicationId` e ator responsável. |

> Antes de qualquer migração, o schema deve ser atualizado, a SQL gerada revisada e aplicada em ordem de dependência. As consultas públicas devem receber o slug da publicação; as administrativas precisam validar simultaneamente sessão, papel global quando aplicável e vínculo contextual.

O inventário foi conferido contra `drizzle/schema.ts` e os contratos contextuais atuais em `server/routers.ts`.
