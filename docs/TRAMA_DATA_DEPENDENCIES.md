# Mapa de dados e dependências do Trama CMS

Este mapa registra o estado do modelo multiblog e orienta as próximas extensões do Trama. A regra transversal é que dados editoriais e de audiência devem pertencer a uma **publication** e só podem ser expostos depois de validar a associação do usuário àquela publicação.

| Domínio | Entidades existentes | Chave de isolamento | Fluxos já suportados | Próxima dependência |
| --- | --- | --- | --- | --- |
| Identidade e acesso | `users`, `publications`, `publicationMembers` | `publicationId` + papel `owner`, `editor` ou `author` | Publicações independentes, domínio personalizado, workspaces e permissões contextuais | Perfis públicos de autor e convite de integrantes |
| Conteúdo e SEO | `contentItems`, `contentTemplates` | `contentItems.publicationId` | News, guias, workflows, SEO, canônico, social, agenda e templates | Checklist de publicação e validação de links |
| Acesso Pro | `contentItems.accessLevel`, `readerEntitlements` | `publicationId` em conteúdo e entitlement, com verificação conjunta na leitura | Conteúdo público, para leitor autenticado ou Pro; concessão manual/beta e expiração por publicação | Planos, cobrança e sincronização de pagamentos |
| Auditoria administrativa | `adminAuditEvents` | `publicationId` e `actorUserId` obrigatórios em cada evento | Histórico imutável de criação, atualização e arquivamento de conteúdo, campanhas e entitlements | Cobertura das demais configurações e política formal de retenção |
| Saúde operacional | Agregação transitória de conteúdo, audiência, campanhas e auditoria | Todas as consultas recebem o mesmo `publicationId` | Sinais de conteúdo publicado/agendado, assinantes ativos, fila de campanha e últimos eventos | Alertas externos e monitoramento contínuo |
| Portabilidade editorial | Pacote `trama-editorial-export/v1` | Exportação, prévia e importação recebem a publicação autorizada; a importação verifica slugs antes de escrever | JSON de acervo; conteúdos inéditos entram somente como rascunhos, sem sobrescrever itens existentes ou incluir público, assinantes, entitlements, auditoria, sessões ou segredos | Importar templates, tags, navegação, trilhas e mapear relações para outro ambiente |
| Relatório de audiência | Agregação transitória de assinantes, preferências, segmentos e campanhas | Todas as fontes são filtradas pelo mesmo `publicationId` | Crescimento em 30 dias, consentimento, interesses, membros de segmentos e filas de campanha | Entregas externas, aberturas e cliques após conexão de provedor |
| Equipe editorial | `publicationMembers` e `users` | Toda listagem e atribuição recebe o `publicationId`; só proprietárias podem alterar papéis | Papéis de proprietária, editora e autora para contas já existentes; a última proprietária não pode ser rebaixada | Convites por e-mail e notificações de entrada |
| Analytics editorial | `contentEvents` | `publicationId` e validação de `contentItemId` no mesmo blog | Eventos anônimos de leitura, recomendação e salvamento, com resumo administrativo contextual | Rollups por período, funil editorial e relatórios de campanha |
| Governança | `contentRevisions`, `editorialNotes`, `editorialReviews` | `publicationId` e `contentItemId` | Snapshots, notas, pedido e aprovação de revisão | Restauração explícita de revisão e atribuição pública de autoria |
| Descoberta | `contentRelations`, `learningPaths`, `learningPathItems`, `contentTags`, `siteNavigationItems` | A publicação é validada nos itens de origem e destino | Relações, próxima leitura, trilhas, taxonomia, navegação, RSS, Atom, sitemap e arquivos públicos por tipo/categoria/autora | Recomendações com sinal de leitura |
| Audiência | `newsletterSubscribers`, `newsletterSubscriberPreferences`, `audienceSegments`, `audienceSegmentMembers`, `newsletterCampaigns`, `newsletterCampaignDeliveries`, `teamInterestLeads`, `readerLibraryItems` | `publicationId` em todas as entidades e validação de assinante, segmento, campanha e item salvo no mesmo escopo | Inscrição pública com consentimento registrado, interesses/frequência, leads de equipe, biblioteca pessoal com estado salvo/em leitura/concluído, segmentos, rascunhos de campanha e fila de destinatários por publicação | Provedor de envio e métricas de entrega |

## Dependências das próximas extensões

| Evolução | Novas entidades ou colunas recomendadas | Dependências obrigatórias | Regra de escopo |
| --- | --- | --- | --- |
| Analytics editorial | `publicationMetricRollups` | `contentEvents`, `contentItems`, `publications` | Eventos incluem `publicationId`, não guardam IP/perfil individual e só são gravados após validar o conteúdo no blog; agregações nunca combinam blogs sem filtro explícito. |
| Camada Pro | `publicationPlans`, integração de cobrança e sincronização de pagamentos | `readerEntitlements`, `publications`, `contentItems`, `users` | O acesso já é decidido por publicação e vínculo do leitor; a concessão atual é manual ou beta e não processa pagamentos. |
| Newsletter segmentada | Integração de provedor, worker de envio e eventos de entrega | `newsletterSubscribers`, `newsletterSubscriberPreferences`, `audienceSegments`, `newsletterCampaigns`, `newsletterCampaignDeliveries`, `publications` | Preferências, membros, campanhas e destinatários são validados contra `publicationId` antes da escrita. A fila atual **não envia e-mails**; um futuro worker deverá processá-la com credenciais do provedor e registrar eventos sem cruzar publicações. |
| Autoria pública | `authorProfiles` ou extensão de `publicationMembers` | `users`, `publicationMembers` | Um perfil pode variar por publicação; não usar dados globais como fallback. |
| Integrações e auditoria | `publicationApiKeys`, `webhookEndpoints`, política de retenção | `adminAuditEvents`, `publications`, `users` | Eventos atuais são concisos, não incluem segredos/corpos de conteúdo e sempre portam `publicationId` e ator responsável. |

> Antes de qualquer migração, o schema deve ser atualizado, a SQL gerada revisada e aplicada em ordem de dependência. As consultas públicas devem receber o slug da publicação; as administrativas precisam validar simultaneamente sessão, papel global quando aplicável e vínculo contextual.

O inventário foi conferido contra `drizzle/schema.ts` e os contratos contextuais atuais em `server/routers.ts`.
