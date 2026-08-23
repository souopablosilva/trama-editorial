# Sincronização com GitHub

O repositório privado oficial do código é [`souopablosilva/tutoriais-de-ia`](https://github.com/souopablosilva/tutoriais-de-ia). O remoto local chamado `github` aponta para esse destino; o remoto `origin` continua reservado ao fluxo gerenciado de publicação do portal.

> **Regra operacional:** ao concluir uma mudança do portal, valide-a, salve a versão publicada e execute um único commit com push para a branch `main` do GitHub.

| Etapa | Ação |
|---|---|
| Validar | Executar `pnpm test && pnpm check` quando houver mudança de código. |
| Publicar a versão | Salvar a versão do projeto depois de conferir `todo.md`. |
| Sincronizar | Executar `pnpm sync:github -- "tipo: descrição objetiva da mudança"`. |
| Confirmar | Executar `pnpm sync:github:check` para verificar branch, remoto e compatibilidade de histórico. |

O comando de sincronização registra todas as mudanças pendentes, cria um commit e envia para `github/main`. Ele se recusa a operar fora da branch principal, contra outro repositório ou quando há histórico remoto que não pertence ao histórico local. Assim, evita sobrescrever alterações externas acidentalmente.

Para uma alteração sem código, ainda deve ser usada uma mensagem objetiva — por exemplo, `chore: atualizar documentação editorial`. Caso não haja mudanças pendentes, o comando encerra sem criar commit vazio.

## Validação fim a fim

Em 23 de agosto de 2026, o fluxo foi validado com uma mudança real do projeto usando `pnpm sync:github -- "chore: adicionar fluxo seguro de sincronização com GitHub"`. O comando criou e enviou o commit `0f63118` para `github/main`; a confirmação do remoto retornou o mesmo hash. Esta validação é distinta de `pnpm sync:github:check`, que confirma apenas branch, remoto e compatibilidade de histórico sem criar commit nem executar push.
