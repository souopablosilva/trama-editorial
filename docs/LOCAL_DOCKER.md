# Execução local com Docker

Este guia sobe o **Trama Editorial** com Node.js, MySQL e as migrações Drizzle aplicadas automaticamente. A configuração é voltada ao desenvolvimento local: o código-fonte é montado no contêiner e alterações são recarregadas pelo processo de desenvolvimento.

## Pré-requisitos

Instale o Docker Desktop (macOS/Windows) ou Docker Engine com o plugin Docker Compose (Linux). Em seguida, clone o repositório e entre na pasta do projeto.

| Requisito | Verificação esperada |
| --- | --- |
| Docker | `docker --version` |
| Docker Compose | `docker compose version` |
| Porta da aplicação | `3000` disponível |
| Porta do MySQL | `3306` disponível |

## Primeiro uso

Crie o arquivo local de ambiente a partir do modelo e escolha senhas diferentes para o banco e uma chave longa para a sessão.

```bash
cp local.env.example .env
docker compose up --build
```

Quando os logs exibirem `Server running on http://localhost:3000/`, abra [http://localhost:3000](http://localhost:3000). As migrações em `drizzle/` são executadas antes de iniciar a aplicação. No primeiro início, a aplicação cria ou promove a superadministradora definida por `SUPERADMIN_EMAIL`, `SUPERADMIN_NAME` e `SUPERADMIN_PASSWORD`.

> O Trama gerencia o próprio login. Antes de subir o Compose, troque `JWT_SECRET`, `SUPERADMIN_EMAIL` e `SUPERADMIN_PASSWORD` no `.env`. A senha não é armazenada em texto puro; somente seu hash é persistido no banco. Não transporte o `.env` para repositórios ou compartilhamentos públicos.

## Operação diária

O código local é montado em `/app`, portanto a aplicação recarrega ao alterar os arquivos. Os comandos abaixo devem ser executados em outro terminal enquanto os serviços estiverem em execução.

| Objetivo | Comando |
| --- | --- |
| Iniciar em segundo plano | `docker compose up -d` |
| Acompanhar logs | `docker compose logs -f app` |
| Rodar testes | `docker compose exec app pnpm test` |
| Checar TypeScript | `docker compose exec app pnpm check` |
| Abrir shell no app | `docker compose exec app sh` |
| Parar os serviços | `docker compose down` |
| Apagar banco e dependências locais | `docker compose down -v` |

O banco fica no volume nomeado `mysql_data`. O último comando da tabela apaga definitivamente os dados locais e deve ser usado apenas para reiniciar o ambiente de desenvolvimento.

## Recursos externos

O ambiente mínimo permite operar o portal e o backoffice com um MySQL local. Alguns recursos continuam dependendo de serviços externos e não recebem credenciais no repositório:

| Recurso | Configuração adicional |
| --- | --- |
| Upload e leitura de mídia | `BUILT_IN_FORGE_API_URL` e `BUILT_IN_FORGE_API_KEY` de um serviço Forge compatível |
| Convites de integrantes | `RESEND_API_KEY`; em teste, habilite `RESEND_TEST_MODE=true` e informe o e-mail da própria conta Resend em `RESEND_TEST_RECIPIENT_EMAIL` |
| Publicação agendada | Integração com o serviço externo de tarefas programadas; o banco e a interface local funcionam, mas a tarefa remota não é criada sem esse serviço |

Em modo de testes, a Resend usa `onboarding@resend.dev` e só permite entrega ao e-mail associado à conta Resend. Quando seu domínio estiver homologado, altere `RESEND_TEST_MODE=false` e informe `RESEND_FROM_EMAIL` no formato `Trama Editorial <convites@seu-dominio.com>`.

Para validar explicitamente as credenciais configuradas sem executar toda a suíte, use `RUN_EXTERNAL_CREDENTIAL_TESTS=true pnpm vitest run server/resendCredential.test.ts server/superAdminBootstrap.test.ts`. Esse comando envia uma única mensagem idempotente ao e-mail de teste da Resend.

Mantenha as variáveis sensíveis exclusivamente no `.env`, que é ignorado pelo Git. O arquivo `local.env.example` contém apenas valores de desenvolvimento e serve como inventário de configuração.

## Execução online em Docker

Para uma VM ou servidor próprio, mantenha as mesmas variáveis, altere `APP_URL` para a URL HTTPS pública e use segredos fortes. Em seguida, execute:

```bash
docker compose -f docker-compose.online.yml up --build -d
```

Essa composição usa `Dockerfile.runtime`, compila o frontend e o servidor, aplica as migrações antes da inicialização e mantém o MySQL em um volume persistente. Coloque a aplicação atrás de um proxy HTTPS e não exponha a porta `3306` publicamente.

## Solução de problemas

Se o banco não ficar saudável, verifique `docker compose logs db` e confirme que a porta `3306` não está em uso. Se a aplicação não iniciar, confirme que o arquivo `.env` existe e que `MYSQL_PASSWORD`, `MYSQL_ROOT_PASSWORD` e `JWT_SECRET` têm valores. Para reaplicar todas as migrações sobre um banco vazio, use `docker compose down -v` e suba o ambiente novamente.

Se a primeira tentativa apresentou `Invalid use of NULL value` ao executar `ALTER TABLE publications MODIFY COLUMN accountId`, atualize o repositório para esta correção e recrie **somente o banco local de desenvolvimento**:

```bash
docker compose down -v
docker compose up --build
```

Esse erro decorre de uma migração anterior já parcialmente aplicada no volume local. A sequência atualizada preenche as publicações legadas antes de tornar o vínculo de conta obrigatório. O comando remove apenas os volumes do Compose local; não o execute contra um banco que contenha dados que você queira preservar.
