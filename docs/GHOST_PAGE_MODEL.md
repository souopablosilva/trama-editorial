# Modelo de páginas, posts e navegação

## Referência funcional

O Ghost distingue **posts** de **páginas**. Posts entram nos fluxos editoriais e coleções da publicação; páginas servem a conteúdo estático, independente ou a landings. Uma página publicada ganha URL própria, mas não entra automaticamente na navegação. A navegação é uma configuração separada, com rótulo, URL e ordem, editada no painel. [1] [2] [3]

> Para o Tutoriais de IA, essa referência será adaptada ao produto: **posts** são itens editoriais individuais; **páginas** são as entradas públicas estruturais que organizam a descoberta do portal.

| Camada | Tutoriais de IA | Regra de publicação |
|---|---|---|
| **Posts** | News, guias e workflows individuais | Cada item tem título, slug, corpo e status editorial próprio. Um workflow publicado pode existir sem que a página de coleção esteja publicada. |
| **Páginas** | Guias, Workflows, News, Trilhas Pro e Para equipes | Cada página tem rota, tipo de destino e status. Somente páginas publicadas entram no menu e podem responder publicamente. |
| **Navegação** | Ordem das páginas publicadas | É uma projeção da lista de páginas publicadas, não uma lista separada de links. Reordenar muda o menu; despublicar retira o link e bloqueia a rota. |

## Decisão de produto

O campo independente de `visible` deixará de ser a fonte de verdade. O painel passará a administrar o **status de publicação da página**. Ao despublicar “Workflows”, por exemplo, a página `/workflows` deixa de aparecer no menu e sua rota retorna uma experiência de página indisponível; os posts individuais permanecem editoriais e não são destruídos.

As páginas serão identificadas por chaves estáveis e rotas próprias: `guides` (`/guias`), `workflows` (`/workflows`), `news` (`/news`), `pro` (`/pro`) e `teams` (`/equipes`). A Home continua sendo a porta de entrada da publicação, não uma página que pode ser despublicada neste estágio.

## Referências

[1]: https://ghost.org/help/pages/ "Ghost Help — Pages"
[2]: https://ghost.org/help/updating-navigation/ "Ghost Help — Site navigation"
[3]: https://docs.ghost.org/themes/helpers/data/navigation "Ghost Developer Docs — navigation"
