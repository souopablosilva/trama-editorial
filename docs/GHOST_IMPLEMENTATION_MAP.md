# Mapa de implementação: evolução editorial inspirada no Ghost

**Data:** 24 de agosto de 2026  
**Escopo aprovado:** trilhas e relações editoriais, governança, SEO e descoberta, analytics de ação, acesso Pro e newsletter segmentada.

## Princípios de implementação

O portal manterá **posts** como News, guias e workflows; **páginas** continuam sendo superfícies estruturais do produto; e as novas entidades adicionam contexto sem substituir o acervo existente. Toda funcionalidade pública será acessada por procedimentos tipados, enquanto operações editoriais e de membros serão protegidas por permissões explícitas.

| Domínio | Entidades novas ou ampliadas | Dependência principal | Resultado esperado |
|---|---|---|---|
| Trilhas | `learningPaths`, `learningPathItems`, `contentRelations` | Posts existentes | Jornada composta por News, guia e workflow, com próximo passo editorial. |
| Governança | `contentRevisions`, `contentNotes` e estados editoriais ampliados | Usuários OAuth | Rastreabilidade de autoria, revisão e aprovação. |
| SEO e descoberta | Metadados em `contentItems`, sitemap e feed | Conteúdo publicado | Melhor apresentação social e descoberta por busca. |
| Analytics | `contentEvents`, agregados por conteúdo e origem | Eventos públicos mínimos | Decisões sobre leitura, cópia, download e continuidade. |
| Pro | `accessTiers`, `userAccess`, regras de acesso de conteúdo | Usuários; pagamento em etapa separada | Benefícios gratuitos, Pro e equipes sem misturar acesso com conteúdo. |
| Newsletter | Preferências em `newsletterSubscribers`, `newsletterCampaigns`, `newsletterDeliveries` | Provedor de e-mail a configurar | Opt-in, segmentos e campanhas com histórico. |
| Temas | `publicationThemes`, `publicationThemeSettings` e `publications.theme` como tema ativo | Upload de zip validado (`server/themeValidation.ts`) | Paridade com Ghost Themes: builtins `trama-default`/`trama-noir`/`trama-papel`, upload versionado, um ativo por vez, settings customizados com formulário gerado e home estilizada por CSS vars. |

## Ordem técnica

1. **Trilhas e relações** usam apenas o banco, o conteúdo já publicado e a navegação existente. Devem entrar primeiro porque tornam o acervo navegável e oferecem superfície clara para futuras métricas.
2. **Governança e SEO** ampliam o mesmo modelo de conteúdo; serão implementados após as relações para que revisões capturem todos os metadados relevantes.
3. **Analytics** recebe eventos anônimos e de conta após as superfícies de trilha e conteúdo estarem estáveis. O painel terá métricas acionáveis, e não rastreamento comportamental excessivo.
4. **Acesso Pro** parte de tiers e permissões no banco. A cobrança é uma integração posterior; a estrutura de benefício não dependerá de pagamento para existir.
5. **Newsletter segmentada** depende de um provedor de e-mail transacional ou marketing. O portal implementará assinaturas, preferências, segmentos e campanhas; o envio real será habilitado após a credencial do provedor ser configurada.

## Decisões de compatibilidade

Os 200 workflows permanecem publicados e sem migração de corpo. Relações e trilhas serão inicialmente vazias ou curadas por admin, portanto nenhuma página atual deixa de funcionar. Campos de SEO terão fallback para título e resumo atuais. Conteúdos sem tier continuarão públicos; conteúdos restritos só serão bloqueados após uma regra explícita de acesso ser atribuída.

## Riscos e controles

| Risco | Controle |
|---|---|
| Acoplamento entre conteúdo e pagamentos | Tiers e regras de acesso independentes da cobrança. |
| Exposição de métricas pessoais | Eventos mínimos, pseudônimos técnicos e agregação no painel. |
| E-mail sem entrega confiável | Campanhas permanecem como rascunho até haver provedor e credencial configurados. |
| Editorial complexo demais | Estados de revisão e notas são opcionais para itens existentes; novos campos possuem fallback. |
| Conteúdo público quebrado por relações vazias | Renderização condicional e páginas de trilha com estado vazio útil. |
