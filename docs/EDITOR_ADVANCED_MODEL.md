# Modelo avançado do editor

## Blocos e composição

O documento rico passa a aceitar dois blocos adicionais: `gallery` e `table`. A galeria armazena uma lista ordenada de imagens, cada uma com URL, texto alternativo e legenda opcional. A tabela armazena linhas, células e cabeçalho de forma estruturada. Ambos serão renderizados somente por componentes conhecidos do portal.

Os blocos ficam reordenáveis por uma alça visual ao passar o cursor. A operação utiliza a capacidade nativa de arrastar nós do editor; não há uma lista paralela que possa divergir do documento salvo. No teclado, os controles de estrutura continuam disponíveis, e a reordenação visual não é o único modo de editar a sequência.

| Capacidade | Documento salvo | Editor | Página pública e Preview |
|---|---|---|---|
| Reordenação | A ordem dos nós no JSON é a fonte de verdade. | Alça de arraste por bloco. | Renderiza exatamente a ordem persistida. |
| Galeria | Array ordenado de imagens com URL, alt e legenda. | Inclusão por upload ou URL; remoção por item. | Grid responsivo, imagens com texto alternativo. |
| Tabela | Linhas e células estruturadas pelo schema Tiptap. | Inserção e ações de linha/coluna/cabeçalho. | Tabela com rolagem horizontal em telas estreitas. |

## Publicação automática no horário

> A publicação agendada é determinística: o conteúdo passa de `scheduled` para `published` no horário UTC salvo, mesmo sem visitantes acessando o portal.

Cada post agendado terá `scheduledFor` e `scheduleCronTaskUid`. Ao salvar o agendamento, o portal cria um gatilho único que chama uma rota protegida. Essa rota resolve o post exclusivamente por `taskUid`, confere que ainda está em estado `scheduled`, verifica o horário e publica de modo idempotente. Depois de publicar, remove o gatilho para que ele não volte a disparar no ano seguinte.

O editor exibirá três estados claros: **rascunho**, **agendado** e **publicado**. Alterar a data de um post agendado recria o gatilho; mudar para rascunho ou publicar agora cancela o agendamento pendente. Datas são convertidas para UTC antes de persistir; o backoffice informa explicitamente o fuso usado pela interface.

## Segurança e compatibilidade

Os conteúdos já publicados não recebem transformação automática. O fallback textual continua disponível, e novos blocos só são usados quando o documento JSON é válido. Galerias e tabelas são renderizadas por componentes próprios, sem HTML livre. O endpoint de agendamento aceita apenas chamadas autenticadas do gatilho; parâmetros enviados no corpo não identificam o post nem definem a publicação.
