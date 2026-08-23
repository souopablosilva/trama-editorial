# Modelo do editor rico

## Referência e recorte

O Ghost combina escrita por texto rico, atalhos de teclado e **cards** inseridos por um menu de contexto. Os cards abrangem imagens, Markdown, blocos de código, galerias, citações/chamadas, divisores, bookmarks, botões, mídia e embeds; o conteúdo é armazenado como documento JSON e depois renderizado para cada destino. [1] [2]

O Tutoriais de IA adotará o mesmo princípio funcional, sem copiar a interface do Ghost: o texto será um **documento estruturado versionado**, e não apenas uma `textarea`. A primeira versão prioriza os cards úteis para conteúdo profissional de IA, com segurança e compatibilidade com os 200 workflows já publicados.

| Capacidade | Implementação no portal | Compatibilidade |
|---|---|---|
| Texto estruturado | Parágrafos, títulos, listas, checklist, citação, divisor e bloco de código via Tiptap. | Conteúdos antigos continuam em `body`; novos documentos também gravam uma versão textual de compatibilidade. |
| Formatação | Negrito, itálico, sublinhado, destaque, links, desfazer/refazer e atalhos usuais. | Não altera prompt, skill, ferramentas ou checklist de workflows. |
| Imagem | Inserção por URL e upload para o armazenamento do projeto, com texto alternativo. | A URL é um atributo do documento rico; não fica em uma pasta local do projeto. |
| Vídeo/Embed | Card de YouTube por URL, sanitizado e renderizado somente como iframe permitido. | Endereços arbitrários não são transformados em HTML executável. |
| Chamada editorial | Card de callout para alertas, contexto, cuidado e ponto de decisão. | Renderiza como bloco sem HTML livre. |
| Preview | A prévia existente passa a carregar o mesmo documento rico da página pública. | Rascunhos continuam isolados em armazenamento local. |

## Modelo de persistência

O novo campo `richContent` guardará JSON do Tiptap. `body` continua a existir como versão de texto simples para os conteúdos legados, busca e fallback. A tela pública dará preferência a `richContent`, caindo em `body` quando o documento não existir ou for inválido.

Isso mantém o modelo atual de posts — News, guias e workflows — e seus artefatos operacionais. A mudança se concentra no **corpo editorial principal**, não nos campos específicos de workflow.

## Segurança editorial

O portal não aceitará HTML arbitrário como card. Imagens serão servidas pelo armazenamento gerenciado do projeto ou por URL HTTPS; embeds serão restritos ao provedor aprovado; e a tela pública renderizará somente nós conhecidos pelo schema do editor. A regra evita que uma publicação editorial injete scripts no portal.

## Referências

[1]: https://ghost.org/help/cards/ "Ghost Help — Editor cards"
[2]: https://docs.ghost.org/publishing "Ghost Developer Docs — Publishing"
