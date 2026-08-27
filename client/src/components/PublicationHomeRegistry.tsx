/**
 * Design: Registro de experiências públicas independentes. Cada publicação pode
 * optar por uma home React totalmente própria, sem cair em um template universal.
 */
import OCafePublicationHome, { type OCafePublicationHomeProps } from "./OCafePublicationHome";
import TutoriaisPublicationHome from "@/pages/Home";

export type PublicationTheme = {
  preset?: "trama-default" | "solflare" | "cafe-notebook" | "custom";
  home?: string;
  colors?: { background?: string; foreground?: string; accent?: string };
};

export function parsePublicationTheme(raw: string | null | undefined): PublicationTheme {
  if (!raw) return {};
  try { return JSON.parse(raw) as PublicationTheme; } catch { return {}; }
}

export function resolvePublicationHome(slug: string, theme: string | null | undefined) {
  const parsed = parsePublicationTheme(theme);
  if (parsed.preset === "cafe-notebook" || parsed.home === "ocafe-notebook" || slug === "o-cafe-que-te-dei") return OCafePublicationHome;
  if (parsed.preset === "solflare" || parsed.home === "tutoriais-solflare" || slug === "tutoriais-de-ia") return TutoriaisPublicationHome;
  return null;
}

export const PUBLICATION_THEME_OPTIONS = [
  { value: "trama-default", label: "Trama padrão", description: "Tema editorial limpo e adaptável." },
  { value: "solflare", label: "Solflare", description: "Direção vibrante de aprendizado e IA." },
  { value: "cafe-notebook", label: "Caderno de campo", description: "Direção tátil e serena para publicações autorais." },
  { value: "custom", label: "Tema customizado", description: "Paleta própria para esta publicação." },
] as const;

export type PublicationThemePreset = (typeof PUBLICATION_THEME_OPTIONS)[number]["value"];
export type CustomPublicationHomeProps = OCafePublicationHomeProps;
