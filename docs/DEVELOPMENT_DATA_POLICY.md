# Política de dados durante o pré-lançamento

**Autor:** Manus AI

## O banco central pode ser recriado

Enquanto o Trama Editorial não estiver em produção com clientes reais, o banco central deve ser tratado como **descartável**. Contas, licenças, integrantes, convites, sessões, tokens, auditoria e demais dados operacionais não precisam ser preservados entre mudanças de produto.

Mudanças no modelo central podem partir de um banco vazio. Não devem ser criadas migrações de dados, rotas de compatibilidade ou backfills apenas para preservar estados de contas usados durante o desenvolvimento. Migrações continuam apropriadas quando representam uma alteração estrutural necessária no schema que deverá existir no ambiente final.

## Duas publicações editoriais devem ser preservadas

As publicações **Tutoriais de IA** e **O café que te dei** são ativos editoriais do projeto. Seu conteúdo, identidade e configuração não devem ser descartados durante a limpeza do estado central. Uma alteração que possa recriar o banco deve prever exportação, bootstrap ou restauração dessas duas publicações antes de remover dados.

> O estado das contas é descartável; o conteúdo editorial das duas publicações existentes não é.

O bootstrap idempotente de **O café que te dei** já está implementado no servidor.[1] A preservação de **Tutoriais de IA** deve usar o acervo editorial existente ou um pacote de exportação versionado antes de qualquer reinicialização efetiva do banco.

## Regra de implementação

Antes do lançamento, uma mudança deve seguir estas decisões:

1. Alterar diretamente o schema e os valores padrão quando não houver necessidade de compatibilidade.
2. Evitar migrações de dados cujo único objetivo seja atualizar contas de desenvolvimento.
3. Manter apenas o bootstrap da administradora geral necessário para operar o sistema.
4. Preservar as duas publicações editoriais existentes e não assumir que seus conteúdos são dados descartáveis.
5. Reavaliar esta política antes de cadastrar clientes reais ou iniciar cobrança.

## References

[1]: ../server/ocafeBootstrap.ts "Bootstrap idempotente da publicação O café que te dei"
