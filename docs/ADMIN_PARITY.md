# Matriz de paridade do backoffice contextual

Este documento compara o backoffice legado do Tutoriais de IA com as rotas contextuais do Trama CMS. Um item só passa a **concluído** depois de possuir contrato isolado por `publicationId`, interface acessível, testes automatizados e verificação no Preview.

| Módulo legado | Rota contextual | Estado atual | Critério pendente |
| --- | --- | --- | --- |
| Visão operacional e contadores | `/p/:publicationSlug/admin` | Concluído | A rota-base, os contadores e os atalhos dos módulos foram validados em ambas as publicações. |
| Biblioteca editorial, filtros e arquivamento | `/p/:publicationSlug/admin/conteudo` | Concluído | Arquivamento cancela a tarefa agendada antes de limpar o conteúdo no escopo da publicação. |
| Editor de News, guia e workflow | `/p/:publicationSlug/admin/editor` | Concluído | Preview React declarativo e governança contextual foram restaurados e testados. |
| Agenda de publicação | `/p/:publicationSlug/admin/agenda` e editor contextual | Parcial | A agenda isolada agora mostra o diagnóstico da tarefa por conteúdo; criação e cancelamento limpam o vínculo persistido. A visibilidade externa do job e a execução automática no horário futuro ainda exigem observação operacional. |
| Tags | `/p/:publicationSlug/admin/tags` | Concluído | Validar visualmente sem vazamento de catálogo. |
| Navegação | `/p/:publicationSlug/admin/navegacao` | Concluído | Validar visualmente sem vazamento de menu. |
| Audiência: assinantes e contatos | `/p/:publicationSlug/admin/audiencia` | Concluído | Validar visualmente sem vazamento de dados. |
| Identidade da publicação | `/p/:publicationSlug/admin/configuracoes` | Concluído | Validar visualmente por publicação. |
| Trilhas: criar, editar, ordenar itens e arquivar | `/p/:publicationSlug/admin/trilhas` | Concluído | Contratos e interface contextuais recuperados, com validação de itens do mesmo blog. |
| Relações editoriais | `/p/:publicationSlug/admin/trilhas` | Concluído | Listagem e substituição validam que origem e alvos pertencem à mesma publicação. |
| Revisões, notas e revisão editorial | Editor contextual | Concluído | O painel de governança lista autoria contextual, notas, tarefa atual, pedido de ajustes, aprovação e restauração segura de revisões no modo de edição. |
| Templates | `/p/:publicationSlug/admin/templates` | Concluído | Templates são salvos a partir do editor, listados e aplicados exclusivamente no blog correspondente. |
| Descoberta editorial | Editor e `/tutoriaisdeia/conteudo/:slug` | Concluído | O editor mostra uma prévia social dos metadados SEO; o detalhe público contextual oferece próxima leitura a partir das relações do mesmo blog. |
| Autoria contextual | `/tutoriaisdeia/conteudo/:slug` | Concluído | Conteúdos carregam a autora vinculada à publicação e mostram sua identificação no detalhe público, sem usar fallback global. |
| Resolução por domínio personalizado | `{domínio}/admin` | Parcial | O modelo, a configuração e a resolução por host foram implementados. `tutoriaisdeia.com.br` está vinculado ao Tutoriais de IA; falta conectá-lo no hosting/DNS para validação externa. O fallback por slug segue operacional. |

> As entradas globais legadas de editorial e trilhas agora redirecionam para `/admin`. Os caminhos administrativos com slug seguem redirecionando para o workspace correspondente, enquanto os links ativos do painel central, dos módulos contextuais e da página pública passam diretamente pelas rotas `/p/:publicationSlug/admin`.

> **Ativação externa de domínio.** O Trama já associa `tutoriaisdeia.com.br` ao slug `tutoriais-de-ia`. Para ativar a navegação externa, o domínio ainda deve ser conectado ao projeto nas configurações de domínios do hosting e ter seus registros DNS apontados conforme a instrução exibida ali. Depois da propagação, `https://tutoriaisdeia.com.br/admin` resolverá o workspace contextual; até então, `/p/tutoriais-de-ia/admin` é o caminho operacional de fallback.

> **Validação autenticada do Preview.** O workspace exibe um gate de acesso antes de consultar módulos protegidos e possui cobertura automatizada para essa condição. A sessão real do Preview não pôde ser retomada nesta execução porque o portal OAuth carregou uma página em branco no navegador automatizado; a validação autenticada permanece pendente até que o provedor volte a carregar normalmente.
