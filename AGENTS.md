# Instruções de desenvolvimento do Trama Editorial

## Estado do banco durante o pré-lançamento

- Trate o banco central como vazio e descartável. Não preserve estado de contas, licenças, integrantes, convites, sessões, tokens ou auditoria de desenvolvimento.
- Não crie migrações de dados, backfills ou camadas de compatibilidade apenas para manter esse estado. Use migrações somente quando uma alteração estrutural de schema for necessária para o produto final.
- Considere que existe apenas a administradora geral na operação central durante esta fase.
- Não preserve nem restaure tenants editoriais de desenvolvimento. Publicações e contas só existem depois de uma ação explícita do fluxo de produto.
- Reavalie estas regras antes do lançamento, da entrada de clientes reais ou da ativação de cobrança.

A justificativa e o escopo completo estão em `docs/DEVELOPMENT_DATA_POLICY.md`.

## Modelo de contas e publicações

`account` é o tenant comercial e administrativo. Ele agrupa a proprietária, os membros, a licença, os limites do plano e uma ou mais publicações editoriais. `publication` é um blog independente dentro de uma conta; não significa um post individual.

A hierarquia esperada é:

```text
Usuário
└── Conta
    ├── Licença e plano
    ├── Membros e papéis
    └── Publicações / blogs
        ├── Conteúdo e revisões
        ├── Navegação
        ├── Audiência e newsletters
        ├── Trilhas e templates
        ├── Integrações
        └── Identidade e tema
```

Uma conta nova nasce **sem publicação padrão**. Tanto o cadastro freemium em `createFreeAccountSignup` quanto a criação administrativa em `createAccount` criam a conta, a proprietária, a licença, a reserva de rota e a auditoria, mas não inserem um blog. A publicação é criada depois pelo fluxo contextual de `createPublication`, que também cria o membership da proprietária, a navegação padrão e a rota pública.

No plano Grátis, a conta possui atualmente limite de uma publicação e uma proprietária. Não adicionar automaticamente um blog a novas contas sem uma decisão explícita de produto.

## Temas editoriais independentes

O repositório do Trama **não contém contas, publicações ou conteúdo demo**. Um banco novo deve nascer apenas com o schema, o superadministrador configurado e nenhum tenant editorial. As migrations não devem inserir nenhuma publicação, conta técnica ou tenant.
A estrutura inicial está consolidada em `drizzle/0000_initial_trama_schema.sql`; o superadministrador é provisionado em runtime a partir das variáveis secretas, nunca por seed SQL.

Os antigos blogs foram extraídos como temas independentes:

- [trama-theme-o-cafe](https://github.com/souopablosilva/trama-theme-o-cafe): tema `theme-o-cafe`;
- [trama-theme-tutoriais-de-ia](https://github.com/souopablosilva/trama-theme-tutoriais-de-ia): tema `theme-tutoriais-de-ia`.

Esses repositórios contêm somente apresentação. Contas, publicações, autores, conteúdo, navegação, newsletter, autenticação e billing continuam pertencendo ao Trama. Os temas não criam nem inicializam dados no banco.

## Temas e identidade visual

O campo `publications.theme` armazena JSON específico de cada publicação. O core mantém apenas o contrato neutro em `client/src/components/PublicationHomeRegistry.tsx`; ele não importa componentes React dos blogs. A seleção usa, por exemplo:

```json
{"themeId": "theme-o-cafe", "version": "0.1.0"}
```

Presets do core:

- `trama-default`: tema editorial padrão;
- `custom`: paleta própria, quando o plano permitir.

A distribuição de bundles remotos/URLs dos temas é uma etapa posterior do adaptador de runtime. Enquanto ela não estiver habilitada, um `themeId` externo cai na home editorial genérica; isso é intencional e evita acoplamento de deploy entre os repositórios.

A tela administrativa para alterar nome, descrição, logo, capa, domínio e tema é:

```text
/:accountSlug/:publicationSlug/admin/settings
```

O menu público é alterado em `/:accountSlug/:publicationSlug/admin/navigation`.

## Limite atual de edição de páginas

O produto possui edição de conteúdo, templates, trilhas, navegação, identidade e temas. Ainda não possui um construtor visual genérico de páginas estáticas com blocos, drag-and-drop ou edição livre da composição da home. A composição visual de cada blog deve evoluir no respectivo repositório de tema, não em `trama-editorial`.

## Exclusão de contas

Existem dois fluxos e eles não devem ser confundidos:

- A proprietária agenda o encerramento reversível da própria conta, com janela de recuperação.
- A administradora geral usa a ação exclusiva de exclusão definitiva no detalhe administrativo para cancelar assinaturas e executar o purge total da conta.

Não existe conta demo protegida no core. A exclusão de contas segue as mesmas regras para qualquer tenant criado pelo usuário; detalhes operacionais estão em `docs/ACCOUNT_CLOSURE.md`.
