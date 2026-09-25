# Operação SaaS do Trama Editorial

## Decisão de produto

O Trama precisa diferenciar três níveis que hoje ainda estão parcialmente sobrepostos: a **plataforma**, operada pelo time do Trama; a **conta**, que representa uma cliente e sua licença; e a **publicação**, que é cada blog independente da conta.

> Uma publicação não é uma conta. Uma conta pode operar várias publicações; a plataforma opera todas as contas sem transformar seu conteúdo em um acervo compartilhado.

## Benchmark

| Referência | Padrão adotado | Implicação para o Trama |
| --- | --- | --- |
| Shopify | Uma organização reúne várias lojas e centraliza usuários, configurações e cobrança. [1] | Uma **conta** deve reunir várias publicações e tornar visíveis plano, pessoas e limites em um só lugar. |
| Contentful | Organização e espaço são níveis diferentes; a participação na organização precede o acesso ao espaço e os papéis são distintos em cada nível. [2] [3] | O Trama precisa separar papéis de **conta** dos papéis editoriais de **publicação**. |
| Vercel | A equipe controla uso, teto de gasto, notificações e pausas operacionais no nível de cobrança. [4] | A central do Trama deve acompanhar status da licença, limites de publicações e alertas operacionais antes de oferecer cobrança real. |
| Auth0 | Um SaaS B2B distingue fornecedor da plataforma e assinante cliente; identidade pode atravessar assinaturas, mas dados e permissões permanecem contextuais. [5] | `/admin` será a operação do **fornecedor Trama**; a conta cliente terá sua própria área sem acesso ao conjunto de clientes. |

## Arquitetura proposta

| Camada | Responsável | Objetivo | URL canônica |
| --- | --- | --- | --- |
| Operação do Trama | Administradora da plataforma | Acompanhar contas, licenças, publicações, uso, saúde e suporte. | `/admin` |
| Conta cliente | Proprietária ou equipe da conta | Administrar o portfólio de blogs, pessoas, licença e configurações de conta. | `/:accountSlug` |
| Publicação pública | Leitora ou leitor | Acessar o blog e seu conteúdo público. | `/:accountSlug/:publicationSlug` |
| Workspace editorial | Pessoas autorizadas da conta | Criar e operar conteúdo de uma publicação específica. | `/:accountSlug/:publicationSlug/admin` |

As rotas de conteúdo público são extensões da publicação, por exemplo `/:accountSlug/:publicationSlug/content/:slug` e `/:accountSlug/:publicationSlug/paths`. O produto pré-lançamento mantém apenas esse contrato canônico, sem aliases ou redirects de formatos anteriores.

## O que a central de operação SaaS deve mostrar

| Área | Decisão para a primeira versão |
| --- | --- |
| Contas | Nome, slug, status, proprietária, quantidade de publicações e último acesso. |
| Licenças | Plano, estado, limite de publicações e assentos. O estado será administrativo enquanto não houver cobrança integrada. |
| Publicações | Conta proprietária, domínio, status e sinais operacionais, sem exibir corpos de conteúdo na visão global. |
| Pessoas | Membros por conta e responsáveis por publicação, preservando papéis específicos de cada camada. |
| Sinais | Alertas de saúde, excesso de limite, domínios sem configuração e atividade recente. |
| Suporte | Entrada contextual na conta ou publicação, registrada em auditoria e sem acesso implícito a conteúdo privado. |

## Modelo de autorização

| Camada | Papéis propostos | Alcance |
| --- | --- | --- |
| Plataforma | `admin` | Todas as contas; reservado à operação do Trama. |
| Conta | `owner`, `admin`, `member` | Licença, portfólio, equipe e convite de pessoas da própria conta. |
| Publicação | `owner`, `editor`, `author` | Operação editorial de uma única publicação. |

Ser administradora de uma publicação não concede, por si só, acesso a toda a conta. Do mesmo modo, ser administradora de uma conta não expõe outras contas. Uma pessoa pode participar de várias contas e manter a mesma identidade de login.

## Política de URLs e colisões

O pedido de manter contas e blogs na raiz — `/:conta` e `/:blog` — só é seguro com uma reserva unificada de slugs. Slugs idênticos em tabelas diferentes seriam ambíguos para o roteador.

O Trama adotará um **registro global de rotas**: um slug poderá apontar para uma conta *ou* para uma publicação, nunca para os dois. A publicação continuará com slug único; a criação ou renomeação de conta/publicação validará o registro na mesma transação. Rotas de sistema, como `admin`, `api`, `preview`, `login` e `404`, permanecerão reservadas.

## Migração dos dados existentes

A migração criará uma conta para cada proprietária identificada no acervo atual, associará as duas publicações existentes à conta da proprietária e preservará todos os `publicationId` atuais. As associações editoriais existentes não serão reescritas nem perderão contexto. A remoção dos caminhos legados ocorrerá somente depois de a nova navegação estar testada e os novos URLs estiverem ativos.

## Escopo declarado

Esta etapa cria a estrutura de conta e licença administrativa. Ela **não cobra clientes**, não processa pagamentos e não inventa dados de consumo. A integração de cobrança futura poderá atualizar o status da licença sem alterar os vínculos entre conta, publicações e pessoas.

## Verificação visual da primeira implementação

Em 26 de agosto de 2026, foram verificadas as telas de operação em desktop: `/admin` apresenta a central global com indicadores de contas, publicações, pessoas e uma tabela de clientes; `/:conta` apresenta o portfólio isolado da cliente, suas publicações e a criação contextual de um novo blog. A publicação pública continua visualmente independente do backoffice. A visualização autenticada confirmou os dados migrados da conta **Pablo Silva**, com duas publicações e uma licença administrativa de avaliação.

A rota canônica `/:conta/:blog/admin` foi validada no workspace de Tutoriais de IA, assim como `/:conta/:blog/admin/paths`. Ambas preservaram a estrutura lateral do Trama e os controles contextuais de curadoria. Uma URL de conteúdo inexistente retornou o estado público de não-encontrado, sem cruzar o acervo da publicação.

A inspeção móvel confirmou a hierarquia das três entradas: a central da plataforma conserva indicadores e contas legíveis; o portfólio adapta os cards e o formulário de publicação a uma coluna; e o workspace mantém ações e módulos operáveis sem a barra lateral fixa.

## Referências

[1]: https://help.shopify.com/en/manual/organization-settings "Shopify — Organization settings"
[2]: https://www.contentful.com/help/getting-started/spaces-and-organizations/ "Contentful — Spaces and organizations"
[3]: https://www.contentful.com/help/roles/organization-roles/ "Contentful — Organization roles"
[4]: https://vercel.com/docs/spend-management "Vercel — Spend Management"
[5]: https://auth0.com/blog/demystifying-multi-tenancy-in-b2b-saas/ "Auth0 — Demystifying Multi-Tenancy in a B2B SaaS Application"
