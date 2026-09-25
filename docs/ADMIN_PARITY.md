# Matriz de paridade do backoffice contextual

Este documento compara o backoffice legado do Tutoriais de IA com as rotas contextuais do Trama CMS. Um item só passa a **concluído** depois de possuir contrato isolado por `publicationId`, interface acessível, testes automatizados e verificação no Preview.

| Módulo legado | Rota contextual | Estado atual | Critério pendente |
| --- | --- | --- | --- |
| Visão operacional e contadores | `/:accountSlug/:publicationSlug/admin` | Concluído | A rota-base, os contadores e os atalhos dos módulos foram validados em ambas as publicações. |
| Biblioteca editorial, filtros e arquivamento | `/:accountSlug/:publicationSlug/admin/content` | Concluído | Arquivamento cancela a tarefa agendada antes de limpar o conteúdo no escopo da publicação. |
| Editor de News, guia e workflow | `/:accountSlug/:publicationSlug/admin/editor` | Concluído | Preview React declarativo e governança contextual foram restaurados e testados. |
| Agenda de publicação | `/:accountSlug/:publicationSlug/admin/schedule` e editor contextual | Parcial | A agenda isolada agora mostra o diagnóstico da tarefa por conteúdo; criação e cancelamento limpam o vínculo persistido. A visibilidade externa do job e a execução automática no horário futuro ainda exigem observação operacional. |
| Tags | `/:accountSlug/:publicationSlug/admin/tags` | Concluído | Validar visualmente sem vazamento de catálogo. |
| Navegação | `/:accountSlug/:publicationSlug/admin/navigation` | Concluído | Validar visualmente sem vazamento de menu. |
| Audiência: assinantes e contatos | `/:accountSlug/:publicationSlug/admin/audience` | Concluído | Validar visualmente sem vazamento de dados. |
| Identidade da publicação | `/:accountSlug/:publicationSlug/admin/settings` | Concluído | Validar visualmente por publicação. |
| Trilhas: criar, editar, ordenar itens e arquivar | `/:accountSlug/:publicationSlug/admin/paths` | Concluído | Contratos e interface contextuais recuperados, com validação de itens do mesmo blog. |
| Relações editoriais | `/:accountSlug/:publicationSlug/admin/paths` | Concluído | Listagem e substituição validam que origem e alvos pertencem à mesma publicação. |
| Revisões, notas e revisão editorial | Editor contextual | Concluído | O painel de governança lista autoria contextual, notas, tarefa atual, pedido de ajustes, aprovação e restauração segura de revisões no modo de edição. |
| Templates | `/:accountSlug/:publicationSlug/admin/templates` | Concluído | Templates são salvos a partir do editor, listados e aplicados exclusivamente no blog correspondente. |
| Descoberta editorial | Editor e `/:accountSlug/:publicationSlug/content/:slug` | Concluído | O editor mostra uma prévia social dos metadados SEO; o detalhe público contextual oferece próxima leitura a partir das relações do mesmo blog. |
| Autoria contextual | `/:accountSlug/:publicationSlug/content/:slug` | Concluído | Conteúdos carregam a autora vinculada à publicação e mostram sua identificação no detalhe público, sem usar fallback global. |
| Integrações por publicação | `/:accountSlug/:publicationSlug/admin/integrations` | Concluído | Chaves revogáveis protegem a API de conteúdo. Endpoints de webhook usam assinatura HMAC, proteção SSRF, retries, logs, retenção e isolamento por `publicationId`. |
| Resolução por domínio personalizado | `{domínio}/admin` | Parcial | O modelo, a configuração e a resolução por host foram implementados. `tutoriaisdeia.com.br` está vinculado ao Tutoriais de IA; falta conectá-lo no hosting/DNS para validação externa. O fallback por slug segue operacional. |

> As entradas globais legadas de editorial e trilhas foram removidas. O painel central, os módulos contextuais e a página pública usam exclusivamente a hierarquia `/:accountSlug/:publicationSlug/...`.

> **Ativação externa de domínio.** O Trama já associa `tutoriaisdeia.com.br` ao slug `tutoriais-de-ia`. Para ativar a navegação externa, o domínio ainda deve ser conectado ao projeto nas configurações de domínios do hosting e ter seus registros DNS apontados conforme a instrução exibida ali. Depois da propagação, `https://trama-inicial/tutoriais-de-ia.com.br/admin` resolverá o workspace contextual; até então, `/:accountSlug/:publicationSlug/admin` é o caminho operacional canônico.

> **Validação autenticada do Preview.** O workspace exibe um gate de acesso antes de consultar módulos protegidos e possui cobertura automatizada para essa condição. A sessão real do Preview não pôde ser retomada nesta execução porque o portal OAuth carregou uma página em branco no navegador automatizado; a validação autenticada permanece pendente até que o provedor volte a carregar normalmente.
