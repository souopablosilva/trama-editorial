# Instruções de desenvolvimento do Trama Editorial

## Estado do banco durante o pré-lançamento

- Trate o banco central como vazio e descartável. Não preserve estado de contas, licenças, integrantes, convites, sessões, tokens ou auditoria de desenvolvimento.
- Não crie migrações de dados, backfills ou camadas de compatibilidade apenas para manter esse estado. Use migrações somente quando uma alteração estrutural de schema for necessária para o produto final.
- Considere que existe apenas a administradora geral na operação central durante esta fase.
- Preserve o conteúdo, a identidade e a configuração das publicações **Tutoriais de IA** e **O café que te dei**. Antes de qualquer reinicialização que possa afetá-las, garanta uma estratégia de exportação, bootstrap ou restauração.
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

## Publicações editoriais de demonstração

### Tutoriais de IA

- Foi criado pela migration estrutural `drizzle/0009_bright_the_hunter.sql`.
- Seu slug é `tutoriais-de-ia` e sua descrição inicial é `IA que vira trabalho feito.`.
- A migration `drizzle/0027_slippery_shockwave.sql` criou a conta `trama-inicial` / **Conta inicial do Trama** e associou a publicação existente a ela.
- O acervo editorial desta publicação deve ser preservado durante limpezas ou recriações do banco.
- Sua experiência pública é a home React de `client/src/pages/Home.tsx`, resolvida por `client/src/components/PublicationHomeRegistry.tsx`.

### O café que te dei

- Seu slug é `o-cafe-que-te-dei`.
- Seu contrato de identidade e navegação está em `server/ocafeBootstrap.ts`.
- A rotina `ensureOCafePublicationForOwner` em `server/db.ts` cria a publicação se necessário, garante o proprietário, garante o membership e insere apenas itens de navegação ausentes.
- O bootstrap é idempotente e não deve sobrescrever proprietário, conteúdo ou configurações existentes.
- A conta proprietária é a conta do proprietário configurado no ambiente. Se esse proprietário ainda não tiver uma conta, `getOrCreateAccountForOwner` pode criar uma conta técnica no formato `conta-{userId}`. Não presumir, em código ou documentação, que o Café sempre está na mesma conta do Tutoriais sem consultar o banco.
- Sua experiência pública é `client/src/components/OCafePublicationHome.tsx`.

As duas publicações usam a resolução por publicação e por conta. Não criar fallback global que misture conteúdo, membros, audiência ou navegação entre blogs.

## Temas e identidade visual

O campo `publications.theme` armazena JSON específico de cada publicação. O registro de experiências públicas está em `client/src/components/PublicationHomeRegistry.tsx`.

Presets atualmente suportados:

- `trama-default`: tema editorial padrão;
- `solflare`: direção visual vibrante para aprendizado e IA;
- `cafe-notebook`: direção de caderno de campo para O Café;
- `custom`: paleta própria, quando o plano permitir.

A resolução atual associa `o-cafe-que-te-dei` ao `OCafePublicationHome` e `tutoriais-de-ia` à home do Tutoriais. O tema de uma publicação não deve alterar a paleta, a tipografia ou a identidade do painel central do Trama.

A tela administrativa para alterar nome, descrição, logo, capa, domínio e tema é:

```text
/:accountSlug/:publicationSlug/admin/settings
```

O formulário está em `client/src/pages/PublicationSettings.tsx`. O menu público é alterado em:

```text
/:accountSlug/:publicationSlug/admin/navigation
```

A navegação é persistida por publicação e deve permanecer isolada por `publicationId`.

## Limite atual de edição de páginas

O produto possui edição de conteúdo, templates, trilhas, navegação, identidade e temas. Ainda não possui um construtor visual genérico de páginas estáticas com blocos, drag-and-drop ou edição livre da composição da home.

Mudanças estruturais na home do Tutoriais ou do Café exigem alteração dos componentes React registrados em `PublicationHomeRegistry.tsx`. Mudanças de nome, descrição, imagens, cores, preset e menu devem ser feitas pelas telas administrativas existentes antes de criar uma nova camada de page builder.

## Exclusão de contas

Existem dois fluxos e eles não devem ser confundidos:

- A proprietária agenda o encerramento reversível da própria conta, com janela de recuperação.
- A administradora geral usa a ação exclusiva de exclusão definitiva no detalhe administrativo para cancelar assinaturas e executar o purge total da conta.

A proteção da conta `trama-inicial` e a preservação das duas publicações demo continuam obrigatórias. Detalhes operacionais estão em `docs/ACCOUNT_CLOSURE.md`.
