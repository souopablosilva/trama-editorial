# Trama Editorial

Sistema para criar, organizar e operar publicações independentes. Uma conta reúne a licença, a equipe e um ou mais blogs. Cada publicação tem o próprio conteúdo, a navegação, a audiência e o tema.

## Como executar

Pré-requisitos: Node.js 22, pnpm 10 e Docker (para o MySQL local).

```bash
pnpm install
cp local.env.example .env
docker compose up --build
```

Antes de subir, troque no `.env` a `JWT_SECRET`, o `SUPERADMIN_EMAIL` e a `SUPERADMIN_PASSWORD`. A aplicação fica em [http://localhost:3000](http://localhost:3000). O guia completo, incluindo testes e o deploy, está em [`docs/LOCAL_DOCKER.md`](docs/LOCAL_DOCKER.md).

O arquivo `.env` fica fora do Git. `local.env.example` só traz valores de desenvolvimento local.

## Licença

MIT. Copyright 2026 Pablo Silva. Veja [LICENSE](LICENSE).
