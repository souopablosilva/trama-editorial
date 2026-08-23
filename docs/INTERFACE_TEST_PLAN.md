# Plano de Testes de Interface

## Objetivo

Garantir que alterações de interface preservem as jornadas essenciais do portal e do backoffice. A suíte será executada como parte da verificação de qualidade antes de cada publicação.

## Rotas e estados prioritários

| Rota ou área | Estados e interações cobertos |
| --- | --- |
| `/` | Navegação principal, chamadas para guias e workflows, formulário de contato de equipes, confirmação e validação de campos. |
| `/news` | Carregamento, listagem de News, estado vazio, navegação para o conteúdo e falha de consulta. |
| `/workflows` | Carregamento, busca, filtros de categoria, listagem filtrada, estado sem resultados e navegação para o detalhe. |
| `/conteudo/:slug` | Carregamento, conteúdo não encontrado, detalhes de News/guia e módulos completos de workflow. |
| `/preview/:previewId` | Prévia válida a partir do armazenamento local e recuperação quando os dados da prévia não existirem ou forem inválidos. |
| `/admin` | Carregamento, acesso não autenticado, acesso negado, biblioteca editorial, editor, contatos e ações de cancelamento. |
| Editor de conteúdo | Seleção de tipo/status, atualização do slug, ferramentas, tags, criação de valores personalizados, remoção de itens e acionamento de prévia. |
| Rota inexistente | Página 404 e retorno seguro à navegação principal. |

## Estratégia

Os testes de componentes usarão dados e procedimentos simulados para reproduzir estados de carregamento, sucesso, vazio, falha e permissão. Os controles de seleção serão exercitados como o usuário os utiliza, garantindo pesquisa, seleção múltipla, remoção e valores personalizados. A verificação de qualidade reunirá a checagem de tipos e a suíte de testes em um único comando antes do build de publicação.
