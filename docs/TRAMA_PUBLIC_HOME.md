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
| `/trama-inicial/tutoriais-de-ia` | Exemplo canônico da home pública do Tutoriais de IA. |
| `/:accountSlug/:publicationSlug` | Hierarquia pública única de todas as publicações multiblog. |
| `/:accountSlug/:publicationSlug/admin` | Backoffice contextual e técnico de cada publicação. |

> Não existem aliases públicos ou redirects de compatibilidade no produto pré-lançamento. Conta e publicação fazem parte de toda URL contextual.

As listas, os detalhes de conteúdo, os guias, os workflows, as trilhas e os tópicos sob `/trama-inicial/tutoriais-de-ia` resolvem o par conta/publicação antes de consultar dados, impedindo que o acervo de outra publicação apareça no portal.
