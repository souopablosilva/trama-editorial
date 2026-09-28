# Política de dados durante o pré-lançamento

**Autor:** Manus AI

## O banco central pode ser recriado

Enquanto o Trama Editorial não estiver em produção com clientes reais, o banco central deve ser tratado como **descartável**. Contas, licenças, integrantes, convites, sessões, tokens, auditoria e demais dados operacionais não precisam ser preservados entre mudanças de produto.

Mudanças no modelo central podem partir de um banco vazio. Não devem ser criadas migrações de dados, rotas de compatibilidade ou backfills apenas para preservar estados de contas usados durante o desenvolvimento. Migrações continuam apropriadas quando representam uma alteração estrutural necessária no schema que deverá existir no ambiente final.

## Duas publicações editoriais devem ser preservadas

As publicações **Tutoriais de IA** e **O café que te dei** são ativos editoriais do projeto. Seu conteúdo, identidade e configuração não devem ser descartados durante a limpeza do estado central. Uma alteração que possa recriar o banco deve prever exportação, bootstrap ou restauração dessas duas publicações antes de remover dados.

> O estado das contas é descartável; o conteúdo editorial das duas publicações existentes não é.

O bootstrap idempotente de **O café que te dei** já está implementado no servidor.[1] A preservação de **Tutoriais de IA** deve usar o acervo editorial existente ou um pacote de exportação versionado antes de qualquer reinicialização efetiva do banco.

## Estado funcional conhecido para agentes

Uma conta nova nasce sem blog. O cadastro freemium e a criação administrativa inserem a conta, a proprietária, a licença e os registros operacionais, mas a publicação é criada posteriormente pelo fluxo de `createPublication`. Não introduzir um blog padrão em novas contas sem decisão explícita de produto.

`Tutoriais de IA` foi criado pela migration `0009_bright_the_hunter.sql` e associado à conta `trama-inicial` pela migration `0027_slippery_shockwave.sql`. `O café que te dei` é mantido pelo bootstrap idempotente de `server/ocafeBootstrap.ts`; a conta dele é a conta do proprietário configurado no ambiente e pode ser uma conta técnica criada por `getOrCreateAccountForOwner` quando necessário. A associação do Café não deve ser presumida sem consultar o banco.

As publicações já possuem o conceito de tema no campo `publications.theme`. O registro de presets e homes fica em `client/src/components/PublicationHomeRegistry.tsx`. Os presets atuais são `trama-default`, `solflare`, `cafe-notebook` e `custom`. A identidade, o tema e a navegação são configurados por publicação. A tela de identidade é `/:accountSlug/:publicationSlug/admin/settings`; a tela de navegação é `/:accountSlug/:publicationSlug/admin/navigation`.

Ainda não existe um page builder visual genérico. O conteúdo, os templates, as trilhas, a navegação, a identidade e o tema são editáveis pelo painel. A composição estrutural das homes do Tutoriais e do Café continua sendo código React em `client/src/pages/Home.tsx` e `client/src/components/OCafePublicationHome.tsx`.

## Regra de implementação

Antes do lançamento, uma mudança deve seguir estas decisões:

1. Alterar diretamente o schema e os valores padrão quando não houver necessidade de compatibilidade.
2. Evitar migrações de dados cujo único objetivo seja atualizar contas de desenvolvimento.
3. Manter apenas o bootstrap da administradora geral necessário para operar o sistema.
4. Preservar as duas publicações editoriais existentes e não assumir que seus conteúdos são dados descartáveis.
5. Reavaliar esta política antes de cadastrar clientes reais ou iniciar cobrança.

## References

[1]: ../server/ocafeBootstrap.ts "Bootstrap idempotente da publicação O café que te dei"
