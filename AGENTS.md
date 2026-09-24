# Instruções de desenvolvimento do Trama Editorial

## Estado do banco durante o pré-lançamento

- Trate o banco central como vazio e descartável. Não preserve estado de contas, licenças, integrantes, convites, sessões, tokens ou auditoria de desenvolvimento.
- Não crie migrações de dados, backfills ou camadas de compatibilidade apenas para manter esse estado. Use migrações somente quando uma alteração estrutural de schema for necessária para o produto final.
- Considere que existe apenas a administradora geral na operação central durante esta fase.
- Preserve o conteúdo, a identidade e a configuração das publicações **Tutoriais de IA** e **O café que te dei**. Antes de qualquer reinicialização que possa afetá-las, garanta uma estratégia de exportação, bootstrap ou restauração.
- Reavalie estas regras antes do lançamento, da entrada de clientes reais ou da ativação de cobrança.

A justificativa e o escopo completo estão em `docs/DEVELOPMENT_DATA_POLICY.md`.
