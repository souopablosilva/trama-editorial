import { t } from "@/lib/i18n";
import { Menu, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { DEFAULT_NAVIGATION_ITEMS } from "@shared/navigation";

type PublicHeaderProps = {
  onAnchor?: (id: string) => void;
  onNavigation?: (key: string) => boolean;
  showActions?: boolean;
  publicationSlug: string;
  basePath?: string;
  accountPath?: string;
  brandInitial?: string;
  brandName?: string;
  action?: ReactNode;
};

export default function PublicHeader({ onAnchor, onNavigation, showActions = false, publicationSlug, basePath, accountPath, brandInitial = "IA", brandName, action }: PublicHeaderProps) {
  const [, setLocation] = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const resolvedBasePath = basePath ?? "";
  const resolvedPublicationSlug = publicationSlug;
  const publicationNavigation = trpc.publications.navigation.useQuery({ publicationSlug: resolvedPublicationSlug });
  const data = publicationNavigation.data;
  const items = data ?? DEFAULT_NAVIGATION_ITEMS;
  const news = items.find((item) => item.key === "news");
  const pro = items.find((item) => item.key === "pro");

  const goTo = (item: (typeof items)[number]) => {
    if (onNavigation?.(item.key)) {
      setMenuOpen(false);
      return;
    }
    if (item.targetType === "anchor") {
      const id = item.href.replace(/^#/, "");
      if (onAnchor) onAnchor(id);
      else setLocation(`${resolvedBasePath || ""}/#${id}`);
    } else {
      setLocation(`${resolvedBasePath}${item.href}`);
    }
    setMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--pub-border,rgba(23,33,38,0.1))] bg-[color-mix(in_srgb,var(--pub-bg,#FFF9ED)_90%,transparent)] backdrop-blur-lg">
      <div className="mx-auto flex h-[72px] max-w-[1280px] items-center justify-between px-5 lg:px-8">
        <button onClick={() => { setLocation(resolvedBasePath || "/"); setMenuOpen(false); }} className="group flex items-center gap-3 text-left" aria-label={t("Ir para o início")}>
          <span className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-[var(--pub-fg,#172126)] text-sm font-bold text-[var(--pub-bg,#FFF9ED)] transition-transform duration-200 group-hover:-rotate-6">{brandInitial}</span>
          <span className="font-display text-lg font-bold tracking-[-0.055em]">{brandName ?? t("Trama Editorial")}</span>
        </button>
        <nav className="hidden items-center gap-7 text-sm font-medium text-[var(--pub-muted,#425057)] lg:flex" aria-label={t("Navegação principal")}>
          {items.map((item) => <button key={item.key} onClick={() => goTo(item)} className="transition-colors hover:text-[var(--pub-accent,#006D77)]">{item.label}</button>)}
        </nav>
        <div className="hidden items-center gap-3 lg:flex">{showActions ? <>{resolvedPublicationSlug && resolvedBasePath && <button onClick={() => setLocation(accountPath ?? `${resolvedBasePath}/account`)} className="rounded-full px-4 py-2 text-sm font-semibold text-[var(--pub-fg,#23363B)] transition-colors hover:bg-[var(--pub-empty,#F2E9D8)]">{t("Minha conta")}</button>}{news && <button onClick={() => goTo(news)} className="rounded-full px-4 py-2 text-sm font-semibold text-[var(--pub-fg,#23363B)] transition-colors hover:bg-[var(--pub-empty,#F2E9D8)]">{t("Ler News")}</button>}{pro && <button onClick={() => goTo(pro)} className="rounded-full bg-[#C64C31] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_5px_0_#9E311F] transition-transform duration-200 hover:-translate-y-0.5 active:translate-y-0">{t("Conhecer o Pro")}</button>}</> : <button onClick={() => setLocation(resolvedBasePath || "/")} className="rounded-full border border-[var(--pub-border,rgba(23,33,38,0.1))] px-4 py-2 text-sm font-semibold text-[var(--pub-muted,#425057)] hover:bg-[var(--pub-surface,#FFFFFF)]">{t("Início")}</button>}{action}</div>
        <button onClick={() => setMenuOpen((current) => !current)} className="rounded-lg border border-[var(--pub-border,rgba(23,33,38,0.1))] p-2 lg:hidden" aria-label={menuOpen ? "Fechar menu" : "Abrir menu"} aria-expanded={menuOpen}>
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
      {menuOpen && <div className="border-t border-[var(--pub-border,rgba(23,33,38,0.1))] bg-[var(--pub-bg,#FFF9ED)] px-5 py-5 lg:hidden"><nav className="flex flex-col gap-2 text-base font-medium" aria-label={t("Navegação móvel")}>{items.map((item) => <button key={item.key} onClick={() => goTo(item)} className="rounded-xl px-3 py-2.5 text-left transition hover:bg-[var(--pub-empty,#F2E9D8)]">{item.label}</button>)}{resolvedPublicationSlug && resolvedBasePath && <button onClick={() => { setLocation(accountPath ?? `${resolvedBasePath}/account`); setMenuOpen(false); }} className="rounded-xl px-3 py-2.5 text-left transition hover:bg-[var(--pub-empty,#F2E9D8)]">{t("Minha conta")}</button>}</nav>{action ? <div className="mt-3 border-t border-[var(--pub-border,rgba(23,33,38,0.1))] pt-3" onClick={() => setMenuOpen(false)}>{action}</div> : null}</div>}
    </header>
  );
}
