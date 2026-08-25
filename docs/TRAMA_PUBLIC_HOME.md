# Direção da home pública do Trama CMS

A página raiz do Trama deve apresentar o CMS como uma plataforma editorial multiblog, enquanto cada publicação mantém uma entrada pública própria. A referência analisada, Magic Pages, usa uma proposta curta no hero, duas ações claras, uma faixa de evidências e seções que separam o que a pessoa cria do que a plataforma opera. Essa estrutura será adaptada à identidade **Oficina Solar**, sem copiar texto, marca ou elementos proprietários da referência.

| Decisão | Aplicação no Trama |
| --- | --- |
| Hero de benefício claro | “Seu conteúdo em circulação. Seu sistema editorial em ordem.” |
| Duas ações principais | Abrir o painel do Trama e conhecer uma publicação em funcionamento. |
| Faixa de capacidades | Multiblog, editor rico, agenda e domínio próprio. |
| Explicação por responsabilidades | O editor publica; o Trama organiza publicação, equipe, conteúdo e operação. |
| Prova de produto | Cartões de fluxo editorial, agenda e identidade por publicação. |

## Arquitetura pública definida

| Caminho | Papel |
| --- | --- |
| `/` | Página institucional do Trama CMS. |
| `/tutoriaisdeia` | Home pública atual do Tutoriais de IA. |
| `/p/:publicationSlug` | Fallback técnico para publicações multiblog e compatibilidade. |
| `/p/:publicationSlug/admin` | Backoffice contextual e técnico de cada publicação. |

> A rota com `/p/` é o identificador técnico de isolamento multiblog. Ela continuará como fallback e não será apresentada como entrada principal do Tutoriais de IA.

As listas, os detalhes de conteúdo, os guias, os workflows, as trilhas e os tópicos sob `/tutoriaisdeia` usam contratos públicos com `publicationSlug: "tutoriais-de-ia"`, impedindo que o acervo de outra publicação apareça no portal.
