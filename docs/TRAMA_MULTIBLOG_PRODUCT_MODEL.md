# Modelo de produto: Trama Editorial multiblog

## Proposta

O Trama Editorial não trata uma conta como sinônimo de um único site. Uma conta mantém um **portfólio editorial**: um conjunto de publicações independentes que compartilham o acesso ao produto, mas nunca o contexto de conteúdo, audiência, agenda, identidade ou permissões.

> **Uma licença do Trama libera uma operação editorial; essa operação pode sustentar várias publicações.**

Uma pessoa que administra, por exemplo, *productoversee.com* e *abouttolead.com* não precisa abrir uma segunda conta nem alternar entre instalações. Após entrar no Trama, ela escolhe qual publicação deseja operar.

## Jornada administrativa

| Momento | Comportamento do Trama |
| --- | --- |
| Entrada | `/admin` mostra o **Portfólio editorial** da conta autenticada. |
| Seleção | Cada cartão representa uma publicação e informa o papel da pessoa naquele contexto. |
| Operação | A seleção abre `/p/:slug/admin`; todas as leituras e escritas seguem o `publicationId` daquela publicação. |
| Retorno | O seletor de publicação da navegação lateral retorna ao portfólio sem perder a separação dos workspaces. |
| Expansão | A pessoa proprietária pode criar uma nova publicação diretamente do portfólio. |

## Isolamento que não pode ser relaxado

| Dimensão | Regra |
| --- | --- |
| Conteúdo | Postagens, trilhas, templates, tags e relações pertencem a uma única publicação. |
| Audiência | Assinantes, campanhas, segmentos e leitura não atravessam publicações. |
| Operação | Agenda, saúde, integrações e auditoria permanecem contextuais. |
| Identidade | Domínio, navegação e tema público são próprios de cada publicação. |
| Pessoas | Uma pessoa pode ter papéis distintos em cada publicação. |

## Base já implementada

O núcleo atual já representa este modelo com `users`, `publicationMembers` e `publications`. A listagem de `/admin` consulta somente as associações da pessoa autenticada; a entrada em um workspace ocorre pelo slug contextual; os contratos administrativos verificam o papel no blog selecionado.

## Limite explícito desta etapa

Esta evolução **não implementa cobrança nem processa licenças**. A palavra “licença” descreve a embalagem comercial do produto. Quando pagamentos forem introduzidos, uma camada de conta/plano poderá controlar limites de publicações sem mudar o invariante editorial: cada publicação continuará isolada pelo próprio `publicationId`.
