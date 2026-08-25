# Notas de arquitetura do Ghost para o núcleo multiblog

## Fonte consultada

| Fonte | Achado relevante para o Trama |
| --- | --- |
| [Arquitetura do Ghost](https://docs.ghost.org/architecture) | O Ghost separa uma API JSON central, o cliente administrativo e a camada de front-end. A API distingue claramente operações públicas de conteúdo e operações administrativas autenticadas. |
| [Fórum oficial sobre multissite](https://forum.ghost.org/t/ghost-multisite-setup-multiple-publications-from-one-ghost-instance/9139) | O Ghost tradicional não foi concebido como multitenant em uma única instância; instalações distintas preservam o isolamento de cada site. |
| [Repositório TryGhost/Ghost](https://github.com/TryGhost/Ghost) | O repositório organiza o núcleo em diretórios de `core`, `content`, testes e tipos, reforçando limites explícitos entre código de produto, conteúdo configurável e verificação automatizada. |
| [Configuração do Ghost](https://docs.ghost.org/config) | Cada instalação configura URL, domínio administrativo, banco, cache, storage e scheduling; adapters permitem trocar infraestrutura sem reescrever o núcleo. |
| [Staff users do Ghost](https://docs.ghost.org/staff) | Papéis de staff delimitam capacidade editorial e arquivos públicos de autor são derivados apenas de conteúdo publicado atribuído ao usuário. |
| [Segurança do Ghost](https://docs.ghost.org/security) | Validação, serialização, controle de permissões e separação entre front-end e admin em domínios distintos são centrais para reduzir risco de escalada de privilégio. |
| [Memberships do Ghost](https://docs.ghost.org/members) | Membresia e acesso a conteúdo são aplicados no servidor por site, com níveis de acesso e dados de assinante tratados como domínio do publisher. |

## Princípios extraídos

1. **Separação de contextos:** a interface administrativa, a entrega pública e os contratos de dados devem ser componentes desacoplados.
2. **Superfície pública cacheável:** leitura publicada deve ser estritamente read-only, ter contratos estáveis e carregar o contexto da publicação antes da consulta de conteúdo.
3. **Superfície administrativa protegida:** escrita e configuração exigem autenticação, autorização por papel e escopo explícito do site/publicação.
4. **Isolamento como limite operacional:** o Trama não deve repetir a limitação do Ghost de uma instância por site. Cada consulta, índice, chave de armazenamento, job e domínio precisa incluir `publicationId` como invariante.
5. **Adaptadores e contratos estáveis:** armazenamento, tarefas e integrações devem ser tratadas como serviços dependentes do contexto da publicação, com APIs versionáveis e pontos de extensão claros.
6. **Configuração resolvida no início:** domínio público, host administrativo, cache, mídia e scheduler precisam ser resolvidos em um contexto único antes de o código de recurso ser executado.
7. **Dados de audiência pertencem ao publisher:** leitores, entitlement e comunicação devem ser sempre filtrados pelo site/publicação antes de qualquer regra de acesso.

## Implicação para o Trama

O Trama deve ir além do padrão multissite por instalação do Ghost: um único núcleo pode hospedar diversas publicações desde que o resolvedor de contexto ocorra no início de toda requisição e seja propagado de forma obrigatória por leitura, escrita, mídia, scheduler, audiência, acesso e cache.

> Esta nota é uma base de pesquisa; a matriz comparativa, o inventário de invariantes e os reforços de código serão registrados nas próximas etapas.
