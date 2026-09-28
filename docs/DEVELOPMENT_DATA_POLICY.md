# Política de dados durante o pré-lançamento

**Autor:** Manus AI

## O banco central pode ser recriado

Enquanto o Trama Editorial não estiver em produção com clientes reais, o banco central deve ser tratado como **descartável**. Contas, licenças, integrantes, convites, sessões, tokens, auditoria e demais dados operacionais não precisam ser preservados entre mudanças de produto.

O repositório `trama-editorial` não deve criar contas, publicações ou conteúdo editorial por migration, bootstrap de servidor ou variável de proprietário. Um banco novo no Railway deve conter somente o schema e o superadministrador explicitamente configurado.

## Blogs são temas independentes

Os protótipos de **Tutoriais de IA** e **O café que te dei** foram extraídos para repositórios próprios:

- [trama-theme-tutoriais-de-ia](https://github.com/souopablosilva/trama-theme-tutoriais-de-ia);
- [trama-theme-o-cafe](https://github.com/souopablosilva/trama-theme-o-cafe).

Esses repositórios são temas: não possuem autoridade sobre contas ou banco do Trama. A publicação, seu conteúdo, membros, navegação e newsletter devem ser criados pelo painel/API do Trama quando necessário. O campo `publications.theme` guarda somente a identidade do tema, por exemplo `theme-o-cafe`.

## Contrato de temas

O core mantém o contrato neutro em `client/src/components/PublicationHomeRegistry.tsx`. Ele aceita `themeId`, `version`, `preset`, `home` e cores, mas não importa componentes específicos dos blogs. A resolução de bundles remotos será adicionada em etapa própria; até lá, temas externos usam a home genérica.

## Regra de implementação

1. Não adicionar seeds ou bootstraps para blogs no core.
2. Não adicionar proteção especial para slugs de blogs demo.
3. Alterações visuais de um blog devem ocorrer no seu repositório de tema.
4. Alterações de schema e funcionalidades genéricas devem ocorrer no Trama.
5. Antes do lançamento, reavaliar retenção e migração de dados quando existirem clientes reais.
