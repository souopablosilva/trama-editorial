import { t } from "@/lib/i18n";
/** Design: Roteador de homes públicas — mantém o padrão do CMS como fallback e libera experiências autorais por publicação. */
import PublicHeader from "@/components/PublicHeader";
import { publicationRouteKey } from "@/lib/publicationRoutes";
import { trpc } from "@/lib/trpc";
import { ArrowRight, BookOpenCheck, Sparkles } from "lucide-react";
import { useEffect } from "react";
import { useLocation, useRoute } from "wouter";
import type { CSSProperties } from "react";

type ActiveTheme = { colors: { background?: string; foreground?: string; accent?: string } | null; settings: Record<string, string> } | null;

const FALLBACK_VARS: Record<string, string> = {
  "--pub-bg": "#FFF9ED",
  "--pub-fg": "#172126",
  "--pub-accent": "#006D77",
  "--pub-accent-soft": "#D7F052",
  "--pub-accent-ink": "#172126",
  "--pub-hero-bg": "#172126",
  "--pub-hero-fg": "#FFFFFF",
  "--pub-hero-muted": "#C9DDDA",
  "--pub-surface": "#FFFFFF",
  "--pub-muted": "#536168",
  "--pub-border": "rgba(23,33,38,0.1)",
  "--pub-skeleton": "#E8F2F0",
  "--pub-empty": "#F2E9D8",
};

function normalizeHex(value: string) {
  const hex = value.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(hex)) return `#${hex.split("").map(char => char + char).join("")}`.toLowerCase();
  if (/^[0-9a-fA-F]{6}$/.test(hex)) return `#${hex}`.toLowerCase();
  return null;
}

function mixHex(base: string, blend: string, weight: number) {
  const parse = (hex: string) => [1, 3, 5].map(offset => parseInt(hex.slice(offset, offset + 2), 16));
  const [r1, g1, b1] = parse(base);
  const [r2, g2, b2] = parse(blend);
  const channel = (a: number, b: number) => Math.round(a + (b - a) * weight).toString(16).padStart(2, "0");
  return `#${channel(r1, r2)}${channel(g1, g2)}${channel(b1, b2)}`;
}

function isLight(hex: string) {
  const [r, g, b] = [1, 3, 5].map(offset => parseInt(hex.slice(offset, offset + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.5;
}

/** Paleta efetiva da home: cores do manifest com override das settings accent_color/background_color/foreground_color. */
export function buildPublicationThemeVars(active: ActiveTheme | undefined): Record<string, string> {
  if (!active?.colors) return FALLBACK_VARS;
  const settings = active.settings ?? {};
  const background = normalizeHex(settings.background_color ?? active.colors.background ?? "") ?? FALLBACK_VARS["--pub-bg"];
  const foreground = normalizeHex(settings.foreground_color ?? active.colors.foreground ?? "") ?? FALLBACK_VARS["--pub-fg"];
  const accent = normalizeHex(settings.accent_color ?? active.colors.accent ?? "") ?? FALLBACK_VARS["--pub-accent"];
  const light = isLight(background);
  return {
    "--pub-bg": background,
    "--pub-fg": foreground,
    "--pub-accent": accent,
    "--pub-accent-soft": mixHex(accent, background, 0.55),
    "--pub-accent-ink": foreground,
    "--pub-hero-bg": foreground,
    "--pub-hero-fg": background,
    "--pub-hero-muted": mixHex(background, foreground, 0.75),
    "--pub-surface": mixHex(background, "#FFFFFF", light ? 0.55 : 0.08),
    "--pub-muted": mixHex(background, foreground, 0.66),
    "--pub-border": mixHex(background, foreground, 0.88),
    "--pub-skeleton": mixHex(background, foreground, 0.06),
    "--pub-empty": mixHex(background, accent, 0.12),
  };
}

export default function PublicationPublic({ publicationSlug, accountSlug, rootRoute = false }: { publicationSlug?: string; accountSlug?: string; rootRoute?: boolean }) {
  const [, params] = useRoute("/:accountSlug/:publicationSlug");
  const [, setLocation] = useLocation();
  const resolvedAccountSlug = accountSlug ?? params?.accountSlug ?? "";
  const slug = publicationSlug ?? params?.publicationSlug ?? "";
  const scopedSlug = resolvedAccountSlug ? publicationRouteKey(resolvedAccountSlug, slug) : slug;
  const publicBase = rootRoute ? "" : `/${resolvedAccountSlug}/${slug}`;
  const adminBase = rootRoute ? "/admin" : `/${resolvedAccountSlug}/${slug}/admin`;
  const publication = trpc.publications.getBySlug.useQuery({ slug: scopedSlug }, { enabled: Boolean(scopedSlug) });
  const content = trpc.publications.content.useQuery({ publicationSlug: scopedSlug }, { enabled: Boolean(scopedSlug && publication.data) });
  useEffect(() => { if (publication.data?.name) document.title = publication.data.name; }, [publication.data?.name]);
  const activeTheme = trpc.themes.activeFor.useQuery({ slug: scopedSlug }, { enabled: Boolean(scopedSlug) });
  if (publication.isLoading) return <div className="min-h-screen bg-[#FFF9ED]" />;
  if (!publication.data) return <div className="grid min-h-screen place-items-center bg-[#FFF9ED] p-6"><div className="rounded-[28px] bg-white p-8 text-center"><h1 className="font-display text-3xl font-bold">{t("Blog não encontrado")}</h1></div></div>;
  const blog = publication.data;
  const brandInitial = blog.name.trim().charAt(0).toUpperCase() || "IA";
  const themeVars = buildPublicationThemeVars(activeTheme.data) as CSSProperties;
  return <div style={themeVars} className="min-h-screen bg-[var(--pub-bg)] text-[var(--pub-fg)]"><PublicHeader publicationSlug={scopedSlug} basePath={publicBase} brandInitial={brandInitial} brandName={blog.name} showActions={false} action={<button onClick={() => setLocation(adminBase)} className="rounded-full border border-[#172126]/15 px-4 py-2 text-sm font-semibold">{t("Administração")}</button>} /><main className="mx-auto max-w-[1180px] px-5 py-14 lg:px-8 lg:py-20"><section className="rounded-[32px] bg-[var(--pub-hero-bg)] p-7 text-white sm:p-12"><div className="inline-flex items-center gap-2 rounded-full bg-[var(--pub-accent-soft)] px-3 py-1.5 font-mono-brand text-[10px] font-bold uppercase tracking-[0.13em] text-[var(--pub-accent-ink)]"><Sparkles size={13} /> {t("Publicação independente")}</div><h1 className="font-display mt-6 max-w-4xl text-5xl font-bold leading-[0.92] tracking-[-0.07em] text-[var(--pub-hero-fg)] sm:text-7xl">{blog.name}</h1><p className="mt-6 max-w-2xl text-lg leading-8 text-[var(--pub-hero-muted)]">{blog.description}</p></section><section className="mt-12"><div className="flex items-end justify-between gap-4"><div><div className="font-mono-brand text-[10px] font-bold uppercase tracking-[0.13em] text-[var(--pub-accent)]">{t("Acervo desta publicação")}</div><h2 className="font-display mt-2 text-4xl font-bold tracking-[-0.06em]">{t("Conteúdo recente")}</h2></div><BookOpenCheck className="text-[var(--pub-accent)]" size={25} /></div><div className="mt-6 grid gap-4 md:grid-cols-2">{content.isLoading ? <><div className="h-56 animate-pulse rounded-[24px] bg-[var(--pub-skeleton)]" /><div className="h-56 animate-pulse rounded-[24px] bg-[var(--pub-skeleton)]" /></> : content.data?.length ? content.data.map(item => <article key={item.id} className="rounded-[24px] border border-[var(--pub-border)] bg-[var(--pub-surface)] p-5"><div className="font-mono-brand text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--pub-accent)]">{item.type}</div><h3 className="font-display mt-2 text-2xl font-bold tracking-[-0.045em]">{item.title}</h3><p className="mt-2 text-sm leading-6 text-[var(--pub-muted)]">{item.summary}</p><button onClick={() => setLocation(`${publicBase}/content/${item.slug}`)} className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-[var(--pub-accent)]">Abrir <ArrowRight size={15} /></button></article>) : <div className="rounded-[24px] bg-[var(--pub-empty)] p-6 text-sm text-[var(--pub-muted)]">{t("Este blog ainda não publicou conteúdo.")}</div>}</div></section></main></div>;
}
