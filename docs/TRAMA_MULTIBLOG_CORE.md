# Trama CMS: núcleo multiblog

O Trama trata uma publicação como **unidade primária de operação**, não como filtro opcional de interface. Conteúdo, audiência, navegação, taxonomia, trilhas, templates, agenda, autoria e identidade pertencem a uma publicação e só são acessados por rotas e contratos que resolvem esse contexto.

## Referência arquitetural

O Ghost privilegia limites claros entre core, modelos, serviços, rotas e administração; cada instalação é configurada em torno de uma identidade de site, URL e storage próprios.[^ghost-architecture][^ghost-config] O Trama adota essa separação, mas aplica a identidade do site como **tenant lógico** dentro da mesma implantação: `publications` é o núcleo e `publicationId` é a invariante de dados.

| Princípio | Ghost | Trama reforçado |
| --- | --- | --- |
| Identidade do site | Configuração de uma instalação/site | Entidade `publications`, com slug, domínio, identidade e membros próprios |
| Acesso editorial | Papéis e permissões do staff | Papel global administrativo quando exigido **e** `publicationMembers` com `owner`, `editor` e `author` |
| Dados editoriais | Modelos e serviços encapsulados | `publicationId` obrigatório e validado em contratos públicos e administrativos |
| Domínios | URL/configuração da instância | `customDomain` único resolve a publicação; slug mantém fallback de rota |
| Isolamento operacional | Limites de instalação e configuração | Superfícies globais legadas foram desativadas; o painel exige seleção de publicação |

## Invariantes obrigatórias

1. Toda escrita editorial, de audiência, taxonomia, navegação, trilha, template, relação ou agenda recebe `publicationId` antes de chegar ao banco.
2. Todas as leituras públicas recebem `publicationSlug` ou domínio e resolvem uma única publicação antes de consultar conteúdo.
3. Toda operação administrativa valida simultaneamente a sessão, o papel necessário e o vínculo em `publicationMembers`.
4. Endpoints globais sem `publicationId` permanecem bloqueados por compatibilidade; não retornam conteúdo, contatos ou configurações agregadas.
5. A exclusão, duplicação, restauração de revisão e relações validam origem e destino no mesmo tenant.

## Banco e desempenho

A migração `0016_wealthy_mandroid.sql` tornou o escopo de publicação obrigatório nas entidades já migradas e adicionou índices compostos para consultas críticas. A auditoria de `EXPLAIN` confirmou `IndexRangeScan` nos índices de conteúdo publicado e agendado, e índice ordenado de tags por publicação.

| Consulta | Índice composto | Resultado auditado |
| --- | --- | --- |
| Lista pública de conteúdo | `(publicationId, status, publishedAt)` | Leitura por faixa mantendo ordenação |
| Agenda editorial | `(publicationId, status, scheduledFor)` | Leitura por faixa mantendo ordenação |
| Catálogo de tags | `(publicationId, group, name)` | Leitura indexada e ordenada |
| Trilhas públicas | `(publicationId, status, updatedAt)` | Isolamento e ordenação por tenant |

As rotas não iniciais agora usam importação assíncrona. No build de referência, a entrada principal caiu de aproximadamente **1,81 MB** para **125 KB** não comprimidos; o runtime de editor é carregado apenas ao abrir o editor, e o runtime de dados/UI é cacheável em chunks separados.

## Cobertura de invariantes

A suíte de paridade verifica, entre outros pontos, que arquivamento, relações, duplicação, restauração, agenda, autoria, newsletter e leads encaminham o `publicationId` correto. Ela também confirma que a administração global legada rejeita chamadas sem contexto. A suíte de escala simula 500 publicações em leituras públicas concorrentes e 120 em módulos administrativos, de audiência, tags, navegação, trilhas e agenda. Ela protege a forma das consultas críticas, exigindo o filtro de `publicationId` como coluna líder compatível com os índices compostos. O comando `pnpm audit:multiblog-indexes` executa `EXPLAIN` no TiDB e confirmou `IndexRangeScan` para conteúdo público, agenda, tags e trilhas. A cobertura de volume ainda deve alcançar escritas, domínio, templates, relações, duplicação, busca e feeds.

## Próximos limites de escala

As evoluções de analytics, Pro, campanhas, webhooks e integrações devem seguir a mesma regra: `publicationId` obrigatório, autorização contextual antes de cada query e índices compostos a partir dos padrões reais de leitura. Métricas agregadas, cache e filas devem sempre carregar a chave da publicação para evitar mistura acidental entre blogs.

[^ghost-architecture]: [Ghost Architecture](https://docs.ghost.org/architecture).
[^ghost-config]: [Ghost Configuration](https://docs.ghost.org/config).
[^ghost-repository]: [TryGhost/Ghost](https://github.com/TryGhost/Ghost).
