# Arquitetura multiblog do portal editorial

**Data:** 24 de agosto de 2026  
**Decisão:** transformar o atual produto de publicação única em uma plataforma que hospeda publicações independentes.

## Conceito central

Uma **publicação** representa um blog completo e isolado. Ela possui nome, slug público, descrição, logo, imagem de capa, tema, proprietária e membros. O **Tutoriais de IA** será a primeira publicação migrada; os próximos blogs usarão o mesmo editor, estrutura de posts, páginas e operação editorial, sem compartilhar acervo, rotas ou permissões.

| Entidade | Responsabilidade | Isolamento |
|---|---|---|
| `publications` | Identidade, slug, tema, descrição e proprietária de cada blog. | Uma linha por blog. |
| `publicationMembers` | Vínculo de pessoas a um blog e papel contextual. | Uma pessoa pode participar de vários blogs com papéis distintos. |
| Posts e páginas | Conteúdo editorial, trilhas, tags, navegação, newsletter e analytics. | Cada registro recebe `publicationId`. |
| Rotas públicas | Conteúdo, páginas e tema renderizados por slug. | `/:accountSlug/:publicationSlug/...` será a rota canônica multiblog. |
| Backoffice | Lista de blogs acessíveis e contexto editorial selecionado. | Toda leitura e mutação exige membro da publicação. |

## Papéis contextuais

O papel atual de sistema continua a distinguir administração global, mas o controle editorial passa a ser contextual por publicação.

| Papel na publicação | Pode fazer |
|---|---|
| Proprietária | Administrar identidade, membros, publicação, conteúdo, níveis e configurações. |
| Editora | Criar, revisar, aprovar, publicar e organizar o conteúdo da publicação. |
| Autora | Criar e editar seus próprios rascunhos; envia para revisão. |

## Migração segura

1. Criar a publicação `tutoriais-de-ia` com a identidade atual.
2. Criar o vínculo de proprietária para a conta que hoje administra o portal.
3. Preencher `publicationId` em conteúdo, páginas, trilhas, tags, navegação, assinaturas, leads, relações e dados futuros.
4. Só então tornar `publicationId` obrigatório para novos registros e filtrar toda leitura pública e administrativa por publicação.
5. Manter rotas atuais do Tutoriais de IA como compatibilidade durante a transição, redirecionando internamente para a publicação inicial.

## Rotas

| Contexto | Rota canônica |
|---|---|
| Página inicial de uma publicação | `/:accountSlug/:publicationSlug` |
| Conteúdo | `/:accountSlug/:publicationSlug/content/:slug` |
| Trilhas | `/:accountSlug/:publicationSlug/paths` |
| Tópicos | `/:accountSlug/:publicationSlug/topicos/:category` |
| Administração | `/admin/publicacoes` e `/admin/:publicationSlug/...` |

As rotas atuais do Tutoriais de IA permanecem durante a migração para não quebrar links existentes. Quando houver domínio próprio por publicação, o resolvedor de domínio poderá apontar diretamente para o slug correspondente sem alterar o modelo editorial.

## Regras de segurança

Nenhuma consulta administrativa receberá `publicationId` do cliente como autorização suficiente. O servidor primeiro verifica o membro autenticado e seu papel naquela publicação; somente depois executa a leitura ou mutação filtrada. Slugs permanecem únicos por publicação onde necessário, e URLs públicas sempre combinam o slug da publicação com o slug do conteúdo.
