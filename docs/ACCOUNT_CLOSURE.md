# Encerramento e exclusão de conta

**Autor:** Manus AI

O Trama oferece dois fluxos distintos. A pessoa com papel de **proprietária** pode iniciar apenas o encerramento reversível da própria conta. A operação global, com `users.role = "admin"`, possui uma ação separada de exclusão total imediata para remover definitivamente uma conta inteira.

## Ciclo de vida

| Etapa | Comportamento |
| --- | --- |
| Solicitação | A conta muda para `archived`, registra a autora da ação e agenda a exclusão para 30 dias depois. |
| Recuperação | Durante 30 dias, a proprietária pode cancelar o encerramento. A conta volta a `active` sem perda de dados. |
| Pausa operacional | O site público deixa de ser resolvido. Publicação agendada, newsletters e webhooks de saída deixam de ser reclamados pelos workers. |
| Exclusão definitiva | O scheduler localiza contas vencidas, cancela assinaturas Stripe não encerradas e somente então executa o purge transacional. |
| Falha | Se a Stripe ou o banco falhar, os dados permanecem disponíveis para retry e o alerta crítico `account_deletion_failed` é emitido. |

## Exclusão total pela operação global

No detalhe administrativo de `/admin/accounts/:accountSlug`, somente o administrador geral vê a **Zona de exclusão definitiva**. A ação exige a digitação exata do slug, cancela antes as assinaturas Stripe ativas ou pendentes da conta e executa o purge transacional imediatamente. Não há janela de recuperação nem endpoint equivalente para proprietárias.

O endpoint `accounts.deletePermanently` é protegido por `adminProcedure`; a confirmação é validada no servidor e a conta de demonstração `trama-inicial` permanece protegida para preservar **Tutoriais de IA** e **O Café**.

O purge remove publicações, conteúdo, templates, tags, trilhas, navegação, relações, audiência, campanhas, integrações, assinaturas espelhadas, entitlements, bibliotecas de leitoras, membros e auditoria contextual. O ledger mínimo de idempotência dos webhooks Stripe continua submetido à retenção financeira de 365 dias e não contém payload integral nem dados de cartão.[1]

A conta `trama-inicial` é protegida desse fluxo para preservar as publicações editoriais de demonstração **Tutoriais de IA** e **O Café**. Essa proteção existe tanto na solicitação quanto no purge.

## Segurança e operação

A autorização é validada no router e novamente na transação de banco. O registro da conta é bloqueado durante solicitação e cancelamento para evitar duas decisões concorrentes. O purge revalida `status`, prazo e identidade da conta antes de apagar qualquer tabela.

Assinaturas de leitoras são canceladas na Stripe antes da exclusão local. Uma assinatura já ausente no provedor é tratada como encerrada; qualquer outro erro interrompe o purge. Se parte das assinaturas já tiver sido cancelada antes de uma falha, o ciclo seguinte continua de forma idempotente.

A proprietária deve exportar o acervo editorial antes de solicitar o encerramento caso queira manter uma cópia externa. Antes da exclusão total administrativa, a operação deve confirmar que a conta correta foi selecionada, pois o purge remove os dados locais sem recuperação. Usuários que também pertencem a outras contas não são apagados globalmente; somente seus vínculos e dados pertencentes à conta removida são eliminados.

## Homologação recomendada

Em ambiente local ou de homologação, use uma conta descartável e uma assinatura Stripe de teste. Reduza temporariamente o prazo apenas no relógio injetado dos testes, nunca na constante de produção. Confirme, nesta ordem, que a conta some das rotas públicas, que os workers ignoram o tenant, que o cancelamento restaura todo o acesso e que um vencimento simulado cancela a assinatura antes do purge.

## References

[1]: ./DATA_RETENTION_POLICY.md "Política de retenção de dados do Trama"
