# Modelo de produto: Trama Editorial multiblog

**Autor:** Manus AI

## A conta organiza um portfólio editorial

O Trama Editorial não trata uma conta como sinônimo de um único site. Cada conta mantém um **portfólio editorial** com publicações independentes. As publicações compartilham a licença da conta, mas não compartilham conteúdo, audiência, agenda, identidade ou permissões.

> **Uma conta do Trama representa uma operação editorial que pode sustentar várias publicações.**

Uma pessoa que administra mais de uma publicação não precisa abrir outra conta. Depois de entrar no Trama, ela acessa o portfólio da conta e escolhe o contexto editorial que deseja operar.

## O cadastro aberto começa no plano Grátis

A rota `/create-account` permite que qualquer pessoa crie sua própria conta. O cadastro cria uma pessoa proprietária, um portfólio e uma licença `free` ativa. O painel é liberado imediatamente para exploração, mas a publicação externa exige que a pessoa confirme o endereço de e-mail pelo link enviado após o cadastro.[1] [2]

O plano **Grátis** permite até cinco publicações e uma pessoa proprietária. Ele inclui painel, criação e edição de conteúdo, publicação manual, analytics básicos, navegação, tags, trilhas e temas predefinidos. Recursos avançados continuam visíveis na interface para comunicar o potencial do produto, mas permanecem bloqueados no frontend e no backend.[1]

| Incluído no Grátis | Visível, mas bloqueado |
| --- | --- |
| Até 5 publicações | Agendamento |
| 1 pessoa proprietária | Equipe e permissões adicionais |
| Editor rico | Templates editoriais |
| Publicação manual | Newsletter e segmentação |
| Analytics básicos | Analytics avançado |
| Navegação, tags e trilhas | Domínio e tema customizados |
| Temas predefinidos | Acesso Pro, integrações e API |
| Painel administrativo | Importação, exportação e operação avançada |

A matriz de capacidades fica centralizada em `shared/plans.ts`. Novos planos devem reutilizar essa matriz para evitar regras divergentes entre páginas, rotas e procedimentos do backend.[1]

## Jornada administrativa

| Momento | Comportamento do Trama |
| --- | --- |
| Cadastro | `/create-account` cria a conta Grátis, inicia a sessão e envia a verificação de e-mail. |
| Portfólio | `/:accountSlug` apresenta as publicações da conta e a capacidade disponível. |
| Seleção | Cada cartão representa uma publicação e informa o papel da pessoa naquele contexto. |
| Operação | `/:accountSlug/:publicationSlug/admin` abre o workspace isolado da publicação. |
| Expansão | A pessoa proprietária pode criar publicações até atingir o limite da licença. |
| Recurso avançado | A rota continua acessível, mas exibe o gate do plano quando a capacidade não está liberada. |

A rota `/admin` permanece como entrada de resolução: uma operadora global acessa a plataforma, enquanto uma pessoa proprietária comum é direcionada ao próprio portfólio.

## O isolamento editorial não pode ser relaxado

| Dimensão | Regra |
| --- | --- |
| Conteúdo | Postagens, trilhas, templates, tags e relações pertencem a uma única publicação. |
| Audiência | Assinantes, campanhas, segmentos e leitura não atravessam publicações. |
| Operação | Agenda, saúde, integrações e auditoria permanecem contextuais. |
| Identidade | Domínio, navegação e tema público são próprios de cada publicação. |
| Pessoas | Uma pessoa pode ter papéis distintos em cada publicação. |
| Plano | Limites e capacidades pertencem à conta e são aplicados a cada publicação do portfólio. |

Os procedimentos de publicação exigem uma sessão válida e verificam o papel da pessoa na publicação. Eles não dependem do papel administrativo global da plataforma. Essa separação permite que uma proprietária do plano Grátis opere o próprio conteúdo sem receber acesso à operação SaaS do Trama.[3]

## Cobrança continua fora desta etapa

O plano Grátis já funciona como uma licença real dentro do produto, com limites e capacidades aplicados. Esta etapa ainda não implementa checkout, cobrança recorrente, troca automática de plano ou sincronização com um provedor de pagamentos. Os planos pagos podem ser definidos depois sem alterar o cadastro aberto nem o isolamento editorial.

## References

[1]: ../shared/plans.ts "Matriz central de planos e capacidades"
[2]: ../server/db.ts "Persistência de cadastro, licença e verificação de e-mail"
[3]: ../server/routers.ts "Contratos de autenticação, autorização contextual e gates de plano"
