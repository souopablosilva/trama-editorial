# Benchmark de backoffice — Trama CMS

## Referências analisadas

O **Ghost** concentra métricas relevantes da publicação na barra lateral de Analytics e organiza a visão por perguntas operacionais — visão geral, tráfego, newsletters e crescimento — com filtros globais de período e audiência.[1] O Trama deve absorver essa orientação por decisão, sem imitar a aparência escura ou a taxonomia literal do Ghost.

O **Strapi** separa a área de conteúdo em tipos de coleção e tipos únicos, oferecendo busca, filtros de status, ordenação e preferências de visualização persistentes por contexto.[2] Para o Trama, a consequência é tratar conteúdo, audiência, crescimento e configuração como grupos distintos, mantendo cada rota no `publicationId` ativo.

O **WordPress** agrupa os itens de conteúdo mais frequentes no topo da barra lateral e deixa funções de aparência e configuração na parte inferior; também usa uma barra utilitária para ida ao site público, criação rápida e perfil.[3] O novo Trama deverá usar essa separação funcional, mas com foco editorial e multiblog.

O repositório público do Ghost confirma uma estrutura administrativa modular para analytics, automations, comentários e layout, em vez de um único painel monolítico.[4] O redesign do Trama seguirá a mesma noção de estrutura do painel estável e workspaces especializados, preservando os contratos atuais por publicação.

## Direção proposta

O Trama terá uma identidade de **console editorial contemporâneo**: superfície grafite-azulada, navegação lateral densa e clara, acentos em verde mineral para ações e violeta elétrico para estados analíticos. A Oficina Solar continuará sendo uma identidade de publicação — em especial do Tutoriais de IA — e não a aparência do CMS.

| Área | Papel na estrutura do painel | Exemplos de destinos |
| --- | --- | --- |
| Publicar | Ações e acervo do dia a dia | Conteúdo, novo conteúdo, agenda, trilhas, templates, tags |
| Entender | Sinais de desempenho e audiência | Visão geral, analytics, audiência, campanhas, saúde |
| Operar | Pessoas, acesso e conectividade | Equipe, autoras, acesso Pro, integrações, histórico |
| Configurar | Identidade e distribuição do blog | Navegação, configurações, exportação |

## Referências

[1]: https://ghost.org/help/native-analytics/ "Ghost — Native analytics"
[2]: https://docs.strapi.io/cms/features/content-manager "Strapi — Content Manager"
[3]: https://learn.wordpress.org/lesson/getting-started-with-the-wordpress-dashboard/ "WordPress — Getting started with the dashboard"
[4]: https://github.com/TryGhost/Ghost "TryGhost/Ghost — repositório público"
