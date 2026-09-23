# Internacionalização do Trama Editorial

O frontend do Trama Editorial usa um catálogo central de traduções com resolução automática pelo idioma preferido do sistema operacional ou do navegador. A arquitetura foi desenhada para permitir a inclusão de novos idiomas sem espalhar regras de locale pelos componentes.

## Regra de resolução

Os idiomas suportados são declarados em `client/src/lib/i18n.ts`, atualmente como `en-US` e `pt-BR`. O resolvedor compara os locales normalizados de `navigator.language` e `navigator.languages` com a lista suportada. A comparação é exata após a normalização de hífen e sublinhado; portanto, `pt-BR` é português brasileiro, enquanto `pt-PT`, `es-ES` e qualquer outro locale não listado carregam o fallback `en-US`.

O ponto de entrada do frontend chama `setAppLanguage()` antes da primeira renderização e atualiza `document.documentElement.lang`. As telas de autenticação também atualizam o atributo `lang` e o título do documento quando são renderizadas.

## Como traduzir uma interface

Componentes devem importar `t` de `client/src/lib/i18n.ts` e encapsular textos próprios da interface:

```tsx
import { t } from "@/lib/i18n";

<button aria-label={t("Save changes")}>{t("Save changes")}</button>
```

Quando uma tela precisa renderizar explicitamente um idioma diferente do locale global, use `translate(source, language)`. Esse é o caso da tela de autenticação, que monta seu conjunto de textos a partir do locale resolvido da própria tela.

Conteúdo criado pelo usuário, nomes de publicações, títulos editoriais vindos do banco, slugs, rotas, identificadores, valores de API e mensagens internas de log não devem passar pelo tradutor. O tradutor é para copy de produto, labels, placeholders, mensagens de estado, descrições operacionais e acessibilidade.

## Como adicionar um idioma

Para adicionar um novo idioma, siga estas etapas:

1. Inclua o identificador BCP 47 em `SUPPORTED_LOCALES` dentro de `client/src/lib/i18n.ts`. O identificador deve ser canônico, por exemplo `es-ES` ou `fr-FR`.
2. Adicione uma nova entrada de mesmo nome em `client/src/lib/i18nCatalog.ts`.
3. Crie no novo catálogo uma tradução para cada chave existente nos catálogos `en-US` e `pt-BR`. Os catálogos precisam manter o mesmo conjunto de chaves; esse contrato é validado por `client/src/lib/i18n.test.ts`.
4. Se o idioma exigir copy específica de uma tela, prefira adicionar as novas chaves ao catálogo geral e consumir `translate` no componente. Não crie um segundo sistema paralelo de traduções.
5. Adicione testes para a resolução do locale e para os textos críticos da superfície alterada.

O fallback permanece sempre `en-US`. Se um idioma novo estiver listado, mas uma chave específica estiver ausente, `translate` consulta primeiro o idioma ativo, depois `en-US` e, por último, devolve a chave original. A suíte deve impedir que uma chave fique ausente entre catálogos.

## Validação

A validação local deve usar a variável institucional exigida pelo teste de identidade do projeto:

```bash
export VITE_APP_TITLE='Trama Editorial — sistema para criar, organizar e operar publicações independentes.'
pnpm check
pnpm test
pnpm build
```

A implementação atual possui catálogo central para `en-US` e `pt-BR`, cobertura automática para as telas ativas e testes que verificam resolução, fallback e paridade de chaves.
