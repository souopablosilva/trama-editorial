import { t } from "@/lib/i18n";

/**
 * Contrato de tema da publicação.
 *
 * O Trama fornece CMS, dados, autenticação e a home editorial genérica. Temas
 * específicos vivem em repositórios próprios e são identificados por `themeId`
 * no JSON de `publications.theme`; o core não importa código de nenhum blog.
 */
export type PublicationTheme = {
  themeId?: string;
  version?: string;
  preset?: "trama-default" | "custom";
  home?: string;
  colors?: { background?: string; foreground?: string; accent?: string };
};

export function parsePublicationTheme(raw: string | null | undefined): PublicationTheme {
  if (!raw) return {};
  try {
    return JSON.parse(raw) as PublicationTheme;
  } catch {
    return {};
  }
}

/**
 * Deliberately does not resolve blog-specific React components. External
 * themes are deployed independently and selected through the theme contract.
 */
export function resolvePublicationHome(_slug: string, _theme: string | null | undefined) {
  return null;
}

export const PUBLICATION_THEME_OPTIONS = [
  { value: "trama-default", label: t("Trama padrão"), description: t("Tema editorial limpo e adaptável.") },
  { value: "custom", label: t("Tema customizado"), description: t("Paleta própria para esta publicação.") },
] as const;

export type PublicationThemePreset = (typeof PUBLICATION_THEME_OPTIONS)[number]["value"];
