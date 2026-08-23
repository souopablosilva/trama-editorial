# Direção cromática para o Tutoriais de IA

**Data:** 23 de agosto de 2026  
**Status:** recomendação estratégica; ainda não aplicada à interface

## Decisão recomendada: Oficina Solar

> O **Tutoriais de IA** deve migrar de uma identidade em roxo profundo para uma linguagem de **oficina editorial brasileira**: papel quente, tinta grafite, barro como energia de ação, petróleo como organização e cítrico como marcação de descoberta.

Esta direção diferencia o portal de aplicações de IA que usam roxo, gradiente azul-violeta, verde neon ou fundos escuros como atalhos para comunicar “futuro”. Mais importante, ela sustenta o que o produto realmente entrega: instruções práticas, repertório profissional e trabalho aplicável. A sensação desejada não é de laboratório abstrato, mas de uma bancada confiável onde conhecimento vira execução.

| Papel de sistema | Token proposto | Hex | Uso principal |
|---|---:|---:|---|
| Fundo de leitura | `paper` | `#FFF9ED` | Página pública, textos longos e áreas de respiro. |
| Superfície editorial | `surface` | `#F2E9D8` | Cards, filtros, caixas auxiliares e área de admin. |
| Tinta principal | `ink` | `#172126` | Títulos, texto regular, ícones e contornos de alto contraste. |
| Ação principal | `clay` | `#C64C31` | CTA primário, publicação, salvar e ações de avanço. |
| Ação pressionada / forte | `clay-dark` | `#9E311F` | Hover, foco ativo, CTA sobre imagem e ação destrutiva contextual. |
| Acento de dados | `petrol` | `#006D77` | Links, filtros selecionados, progresso, contagens e contexto operacional. |
| Superfície de dados | `petrol-soft` | `#CBE7E4` | Badges informativas, cartões de ferramentas e painéis de pesquisa. |
| Marca-texto de descoberta | `citrus` | `#D7F052` | Destaque de conceito, rótulos “novo”, snippets e áreas pontuais. |
| Acento suave | `clay-soft` | `#F8D5C8` | Chamada editorial secundária, anúncios e feedback não crítico. |
| Foco acessível | `focus` | `#005FCC` | Anel de teclado visível em todos os controles interativos. |
| Sucesso | `success` | `#1E6B46` | Publicado, concluído e estados positivos, sempre com texto explícito. |
| Alerta | `warning` | `#935A00` | Conteúdo pendente e avisos, acompanhado por ícone e rótulo. |
| Erro | `error` | `#A83A32` | Falha, exclusão e validação de formulário, acompanhado por texto. |

O **barro** é a cor autoral e deve aparecer em poucas ações com alta intenção; não como preenchimento de toda a interface. O **petróleo** organiza informação e ferramentas sem repetir o verde associado a ChatGPT ou o azul corporativo. Já o **cítrico** substitui o antigo verde-limão como uma marcação editorial sobre fundos claros: chama atenção, mas não assume a responsabilidade de contraste de um botão.

## O que a pesquisa mostra

O levantamento reuniu sistemas de IA generalistas, plataformas de pesquisa, produtos criativos e sistemas de design. A leitura não é que exista uma única “cor de IA”; pelo contrário, há uma convergência em interfaces mais neutras para trabalho contínuo e uma grande disputa em torno dos acentos de marca.

| Referência | Código visual dominante | Implicação para o Tutoriais de IA |
|---|---|---|
| The Rundown University | Fundo quase preto, módulos densos e roxo-lavanda em chamadas e destaques. [1] | A proximidade atual é perceptível. O roxo deve sair da função de primário e de CTA para preservar autoria visual. |
| ChatGPT | Interface muito neutra, branca e centrada na tarefa; a marca quase não aparece no espaço de conversa. [2] | A plataforma pode manter leitura calma e usar uma assinatura de cor apenas onde a ação exige decisão. |
| Anthropic / Claude | Papel quente, tipografia quase preta, muito espaço negativo e poucas intervenções cromáticas. [3] | Tons minerais e quentes têm legitimidade em IA; porém, o portal precisa de um acento mais distintivo que o minimalismo de Claude. |
| Perplexity | Superfície pública discreta e neutra, adequada a pesquisa e fontes. [4] | A confiança editorial nasce de baixa poluição visual, hierarquia e rastreabilidade — não de saturação constante. |
| Microsoft Copilot | Sistema unificado e contextual, focado em manter pessoas em fluxo entre ferramentas. [5] | A cor deve ter papéis semânticos claros, ajudando a organizar estados e contexto de trabalho. |
| Runway | Estrutura clara e forte contraste com visuais escuros/cinematográficos. [6] | Inovação pode ser comunicada por composição e conteúdo, sem depender de uma cor tecnológica única. |
| Google Gemini | Base de interface clara com assinatura multicolorida herdada do ecossistema Google. [7] | Gradiente espectral é um território altamente reconhecível das big techs; não é a melhor alavanca de diferenciação. |
| Mistral | Branco, preto e grafismos próprios, com cor usada com extrema disciplina. [8] | Uma marca memorável pode nascer da relação entre tipografia, grid, superfície e um acento raro. |

Os sistemas mais maduros tratam cor como infraestrutura semântica: fundo, superfície, conteúdo, ação, foco e feedback. Essa é também a orientação do Material Design 3, que organiza cores por funções de interface e não apenas por uma paleta decorativa. [9]

## Alternativas consideradas

As três opções abaixo foram estruturadas para evitar a base roxa atual. Todas passaram nas combinações críticas analisadas para contraste; a escolha é de posicionamento, não de acessibilidade.

| Direção | Assinatura | Leitura de marca | Risco / motivo para não ser a primeira escolha |
|---|---|---|---|
| **Oficina Solar** — recomendada | Barro `#C64C31`, petróleo `#006D77`, cítrico `#D7F052`, papel quente `#FFF9ED`. | Próxima de trabalho real, repertório editorial e energia brasileira, sem parecer infantil ou genérica. | Exige disciplina: o cítrico é sinalizador, não botão com texto branco. |
| Atlas Editorial | Azul-petróleo `#1E6A75`, pêssego `#E4784B`, dourado `#F4C95D`, papel `#F7F4EA`. | Mais serena, institucional e adequada a uma futura oferta para equipes. | É a opção menos singular e se aproxima de sistemas de consultoria e produtividade. |
| Arquivo Verde | Verde-musgo `#3D6B4E`, terracota `#C75C3D`, amarelo-folha `#D3E364`, papel `#F7F6EE`. | Transmite método, biblioteca e aprendizado progressivo. | Pode ser percebida como sustentabilidade, agro ou bem-estar antes de tecnologia aplicada. |

## Contraste e regras de acessibilidade

O critério mínimo adotado é **WCAG 2.2 AA**: 4,5:1 para texto normal e 3:1 para texto grande. O W3C recomenda também que informações não dependam apenas da cor, uma regra especialmente importante para status de publicação, dificuldade e progresso. [10]

O auditor em `scripts/audit-color-contrast.mjs` calculou as relações de luminância das combinações críticas. Os resultados da paleta recomendada estão abaixo.

| Combinação da Oficina Solar | Contraste | Resultado |
|---|---:|---|
| Tinta `#172126` sobre papel `#FFF9ED` | 15,62:1 | AAA |
| Tinta `#172126` sobre superfície `#F2E9D8` | 13,59:1 | AAA |
| Branco sobre barro `#C64C31` | 4,69:1 | AA |
| Branco sobre barro escuro `#9E311F` | 7,21:1 | AAA |
| Tinta sobre barro suave `#F8D5C8` | 11,97:1 | AAA |
| Tinta sobre cítrico `#D7F052` | 12,85:1 | AAA |
| Branco sobre foco `#005FCC` | 5,98:1 | AA |

Na implementação, botões principais devem usar **branco sobre barro**; marcas de destaque devem usar **tinta sobre cítrico**. O foco de teclado permanecerá azul por convenção e legibilidade, em vez de herdar barro ou cítrico. Estados como “Publicado”, “Rascunho” e “Arquivado” continuarão com texto, ícone e cor, não apenas uma variação cromática.

## Aplicação por área do produto

| Área | Aplicação proposta |
|---|---|
| Home pública | Papel quente como tela principal; hero com grid grafite sutil e palavras-chave destacadas em cítrico; CTA de abertura em barro. |
| Workflow Hub | Filtros ativos e dados em petróleo; badges de ferramentas em petróleo suave; cards em papel e superfície, sem faixas roxas. |
| Conteúdo detalhado | Leitura longa sobre papel; prompt e skill em superfície editorial; ações de copiar, baixar e implementar em barro. |
| News | Chamadas e metadados em petróleo; selo “novo” em cítrico com tinta grafite; imagens ou ilustrações com contraste alto. |
| Backoffice | Fundo de superfície, campos brancos, publicar/salvar em barro, status semântico e foco azul consistente. |

## Migração proposta, caso a direção seja aprovada

A mudança deve ocorrer primeiro no sistema de tokens em `client/src/index.css`, substituindo os valores roxos de `primary`, `secondary`, `accent`, `border` e `ring` por papéis equivalentes da Oficina Solar. Em seguida, as cores codificadas diretamente em Home, Workflow Hub, detalhe e Admin devem ser convertidas para os tokens semânticos. O processo deve terminar com uma revisão no Preview em desktop e celular, novo cálculo de contraste para pares adicionais e a execução completa de testes e checagem de tipos.

Não recomendo alterar tipografia, estrutura de navegação ou conteúdo como parte desta etapa. A mudança de cor deve ser mensurável: a pergunta a validar é se a nova assinatura parece **mais própria, mais editorial e menos dependente da The Rundown**, mantendo a rapidez de leitura já aprovada na página inicial.

## Referências

[1]: https://app.therundown.ai/ "The Rundown University"
[2]: https://chatgpt.com/ "ChatGPT"
[3]: https://www.anthropic.com/ "Anthropic"
[4]: https://www.perplexity.ai/ "Perplexity"
[5]: https://microsoft.design/articles/a-simplified-system/ "Microsoft Design — A simplified system"
[6]: https://runway.com/ "Runway"
[7]: https://gemini.google.com/ "Google Gemini"
[8]: https://mistral.ai/ "Mistral"
[9]: https://m3.material.io/styles/color/system/how-the-system-works "Material Design 3 — Color"
[10]: https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html "W3C WCAG 2.2 — Contrast (Minimum)"
