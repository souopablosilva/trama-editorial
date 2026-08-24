# Trama CMS — roadmap de 20 capacidades

**Trama CMS** é a camada multiblog do projeto: uma plataforma para administrar publicações independentes, cada uma com identidade, acervo, governança editorial, audiência e operação próprios. O nome traduz o produto: conteúdos, pessoas, automações e distribuição formam uma trama, sem adotar código ou identidade visual do Ghost.

| Bloco | Capacidade | Valor para cada publicação |
|---|---|---|
| Editorial | 1. Revisões versionadas | Recuperar uma versão anterior sem perder a atual. |
| Editorial | 2. Notas e comentários internos | Separar a conversa de produção do texto público. |
| Editorial | 3. Autoria e aprovação | Tornar responsável, revisora e decisão editorial explícitos. |
| Editorial | 4. Templates e duplicação | Acelerar padrões repetidos de post, página e trilha. |
| Editorial | 5. Checklist de qualidade | Evitar publicar sem resumo, links, imagem, SEO ou revisão. |
| Descoberta | 6. Metadados SEO e social | Controlar título, descrição, canônico e apresentação compartilhada. |
| Descoberta | 7. Sitemap, feeds e arquivos | Garantir descoberta por busca, leitores RSS e páginas de arquivo. |
| Descoberta | 8. Busca e recomendações | Ajudar leitoras a encontrar a próxima leitura relevante. |
| Audiência | 9. Conta de leitora | Formar uma biblioteca pessoal e uma relação direta com a audiência. |
| Audiência | 10. Níveis e benefícios Pro | Diferenciar acesso gratuito, Pro e benefícios por publicação. |
| Audiência | 11. Interesses e preferências | Permitir opt-in e segmentação sem misturar audiências entre blogs. |
| Distribuição | 12. Newsletter por publicação | Escrever, segmentar e manter histórico de campanhas. |
| Distribuição | 13. Webhooks e integrações | Conectar publicação, análise, CRM e automações externas por evento. |
| Distribuição | 14. Importação e exportação | Manter portabilidade editorial e migração segura de acervo. |
| Analytics | 15. Eventos de ação | Medir leitura, cópia, download, início e conclusão de trilhas. |
| Analytics | 16. Funil editorial | Relacionar conteúdo, inscrição, conversão e uso de benefícios. |
| Analytics | 17. Relatórios de audiência | Acompanhar crescimento, origem e retorno de leitoras. |
| Analytics | 18. Relatórios de campanha | Acompanhar entrega, abertura, clique e conversão de newsletters. |
| Operação | 19. Auditoria e histórico | Registrar mudança de conteúdo, configuração, papel e integração. |
| Operação | 20. Saúde e alertas | Expor status de publicação, jobs, integrações e falhas operacionais. |

## Princípios de implementação

Cada recurso deve ser contextual a `publicationId`. Nenhuma publicação pode consultar, alterar ou medir dados de outra. Recursos de audiência, newsletter e níveis devem começar como estrutura e interface editorial, sem inventar membros, campanhas ou métricas; dados reais serão produzidos somente por interações de visitantes ou integrações configuradas.

O roadmap segue a ordem que reduz risco: primeiro qualidade editorial, descoberta e estrutura de audiência; depois distribuição; por fim analytics e governança. Esse percurso preserva a lógica observada nas referências oficiais do Ghost: metadados, sitemap e canônicos por conteúdo; analytics contextual à publicação; e integrações autenticadas por chaves e eventos. [1] [2] [3]

## Referências

[1]: https://ghost.org/help/seo/ "Ghost Help — SEO in Ghost"
[2]: https://ghost.org/help/native-analytics/ "Ghost Help — Native analytics"
[3]: https://ghost.org/integrations/custom-integrations/ "Ghost — Custom integrations"
