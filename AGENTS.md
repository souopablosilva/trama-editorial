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

O campo `publications.theme` armazena o tema **ativo** da publicação (`{"themeId": "...", "version": "..."}`). O ciclo de vida é o mesmo conceito do Ghost Themes:

- **Temas embutidos** (`shared/builtinThemes.ts`, constantes de código — nunca seed em migration): `trama-default`, `trama-noir`, `trama-papel`. Não ocupam storage e não são excluíveis.
- **Upload de temas** (zip, máx. 5 MB) exige a capability `customTheme`; ativar tema exige `presetThemes`. Re-upload do mesmo nome sobrescreve a versão (unique `(publicationId, themeId)` em `publicationThemes`).
- **Validação no upload** (`server/themeValidation.ts`, mini-gscan com `fflate`): erros fatais bloqueiam (zip inválido, `package.json` ausente/inválido, `name`/`version` ausentes, cor não-hex, select sem `options`, mais de 20 settings); warnings são persistidos e exibidos.
- **Manifesto** (`shared/themeManifest.ts`): o `package.json` do zip traz `name`, `version`, `description`, `author`, `license` e o bloco `trama: { colors: {background, foreground, accent}, settings: [...] }`. Cada setting declara `key`, `type` (`color` | `text` | `select` | `boolean`), `label`, `default` e, para `select`, `options`; o formulário da página de Temas é gerado a partir dessas definições e os valores efetivos vivem em `publicationThemeSettings`. Convenção: settings `accent_color`/`background_color`/`foreground_color` (quando declaradas) vencem `trama.colors`.
- **Uma única fonte de verdade**: a seleção de tema saiu de `admin/settings` e vive em `/:accountSlug/:publicationSlug/admin/themes` (router `themes`: `list`, `upload`, `activate`, `remove`, `saveSettings`, e `activeFor` público para a home). Ao excluir o tema ativo, a publicação volta para `trama-default`.
- **Runtime visual**: o tema ativo estiliza a home genérica via CSS vars (`--pub-bg`, `--pub-fg`, `--pub-accent` etc., derivadas em `buildPublicationThemeVars` em `PublicationPublic.tsx`); sem tema ativo o fallback é pixel-a-pixel a paleta editorial atual. Settings efetivos sobrescrevem as cores do manifest.

A distribuição de bundles remotos/URLs dos temas é uma etapa posterior do adaptador de runtime. Enquanto ela não estiver habilitada, um `themeId` externo cai na home editorial genérica estilizada pelas CSS vars; isso é intencional e evita acoplamento de deploy entre os repositórios. O contrato neutro em `client/src/components/PublicationHomeRegistry.tsx` permanece: o core não importa componentes React dos blogs.

A tela administrativa para alterar nome, descrição, logo, capa e domínio é:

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

## Acesso de suporte às contas (impersonation)

`role === "admin"` na plataforma **não** dá acesso implícito ao painel de uma conta. A superadmin só opera dentro de uma conta (painel da conta e workspaces das publicações) com uma **impersonação ativa e auditada** daquele tenant:

- A impersonação é aberta pelo botão "Acessar conta" no detalhe administrativo (`/admin/accounts/:slug`, procedure `accounts.impersonate`) e encerrada pelo banner "Encerrar acesso" (`accounts.stopImpersonation`), que usa `auth.me.activeImpersonation` para aparecer em qualquer tela via `useAuth()`.
- Cada abertura e encerramento grava `account.impersonation.start` / `account.impersonation.stop` em `accountAuditEvents` (visível também na linha do tempo da plataforma) e abre/fecha linhas em `accountImpersonations` (`endedAt` nulo = ativa).
- **TTL de 8h** (`IMPERSONATION_TTL_MS` em `server/db.ts`): a linha expira sozinha, sem cron; guards reavaliam o TTL a cada chamada. Uma impersonação por vez: iniciar encerra as demais ativas da mesma administradora.
- Papel efetivo concedido: `"admin"` — nunca `"owner"`. Ações exclusivas de proprietária (`requireAccountRole(..., ["owner"])`, `requirePublicationRole(..., ["owner"])`) seguem bloqueadas. Licença não é editável sob impersonação (`canManageLicense` falso); edição de licença, status, equipe de plataforma e exclusão permanecem no painel `/admin` (`adminProcedure`).
- Sob impersonação o `AccountShell` ignora o bloqueio operacional (conta suspensa/arquivada, licença suspensa): suporte precisa enxergar para ajudar.
- Operações de plataforma (listar contas, criar conta, editar licença/status, exclusão definitiva) continuam `adminProcedure` e não usam impersonação.
