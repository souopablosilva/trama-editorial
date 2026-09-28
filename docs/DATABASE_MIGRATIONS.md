# Migrations do banco

## Baseline pré-lançamento

O Trama ainda não possui banco de produção nem dados que precisem ser preservados. Por isso, o histórico incremental de desenvolvimento foi compactado em uma única migration:

```text
drizzle/0000_initial_trama_schema.sql
```

Ela é gerada a partir de `drizzle/schema.ts` e cria somente a estrutura final do produto. Ela não contém `INSERT`, seed de tenant, publicação demo ou conteúdo editorial.

Uma instalação nova começa com:

- schema multitenant vazio;
- `accounts` vazia;
- `publications` vazia;
- nenhuma associação de membro ou licença;
- nenhum conteúdo editorial.

## Superadministrador

O superadministrador é obrigatório para operar `/admin`, mas não é criado por SQL com senha fixa. O bootstrap de servidor:

1. lê `SUPERADMIN_EMAIL`, `SUPERADMIN_NAME` e `SUPERADMIN_PASSWORD` do ambiente;
2. calcula o hash da senha em runtime;
3. cria ou atualiza o usuário da plataforma com papel `admin`;
4. não cria `accounts`, `publications` ou qualquer tenant editorial.

Esse desenho evita gravar credenciais ou senha inicial na migration. Sem as variáveis do superadministrador, o banco continua vazio e o servidor apenas avisa que o primeiro acesso não foi provisionado.

## Regra enquanto não houver produção

Se o schema mudar antes do lançamento, a baseline pode ser recriada novamente a partir do schema final. Depois que existir um banco com clientes reais, novas alterações deverão voltar a usar migrations incrementais e o histórico aplicado não poderá ser apagado.
