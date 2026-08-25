# Auditoria de integridade multiblog

**Data da verificação:** 25 de agosto de 2026. A auditoria consultou diretamente as tabelas editoriais vinculadas por `publicationId` e confirmou que não há registros órfãos nas estruturas essenciais de conteúdo, taxonomia, trilhas, navegação, audiência e membros.

| Publicação | Conteúdos | Tags | Trilhas | Navegação | Assinantes | Leads | Templates | Membros |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `tutoriais-de-ia` | 203 | 433 | 0 | 6 | 0 | 0 | 0 | 1 |
| `o-cafe-que-te-dei` | 0 | 23 | 0 | 6 | 0 | 0 | 0 | 1 |

> A checagem de orfandade retornou **0** registros sem publicação válida nas tabelas de conteúdo, tags, trilhas, navegação, assinantes e leads.

Os dois conteúdos arquivados usados exclusivamente na validação operacional de agendamento foram removidos da publicação `o-cafe-que-te-dei` após a checagem. O Café voltou a possuir zero conteúdos, preservando o isolamento observado no Preview.
