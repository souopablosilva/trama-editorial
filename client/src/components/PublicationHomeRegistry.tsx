/**
 * Design: Registro de experiências públicas independentes. Cada publicação pode
 * optar por uma home React totalmente própria, sem cair em um template universal.
 */
import OCafePublicationHome, { type OCafePublicationHomeProps } from "./OCafePublicationHome";

type PublicationTheme = { home?: string };

function parseTheme(raw: string | null | undefined): PublicationTheme {
  if (!raw) return {};
  try { return JSON.parse(raw) as PublicationTheme; } catch { return {}; }
}

export function resolvePublicationHome(slug: string, theme: string | null | undefined) {
  const home = parseTheme(theme).home;
  if (home === "ocafe-notebook" || slug === "o-cafe-que-te-dei") return OCafePublicationHome;
  return null;
}

export const PUBLICATION_HOME_OPTIONS = [
  { value: "default", label: "Home padrão do Trama Editorial" },
  { value: "ocafe-notebook", label: "Caderno de campo brasileiro (O café que te dei)" },
] as const;

export type CustomPublicationHomeProps = OCafePublicationHomeProps;
