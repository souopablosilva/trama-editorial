import { t } from "@/lib/i18n";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { DEFAULT_NAVIGATION_ITEMS } from "@shared/navigation";

type PublicHeaderProps = {
  onAnchor?: (id: string) => void;
  onNavigation?: (key: string) => boolean;
  showActions?: boolean;
  publicationSlug?: string;
  basePath?: string;
  accountPath?: string;
};

export default function PublicHeader({ onAnchor, onNavigation, showActions = false, publicationSlug, basePath, accountPath }: PublicHeaderProps) {
  const [, setLocation] = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const isTutoriaisPublicRoute = typeof window !== "undefined" && window.location.pathname.startsWith("/tutoriaisdeia");
  const resolvedBasePath = basePath ?? (isTutoriaisPublicRoute ? "/tutoriaisdeia" : "");
  const resolvedPublicationSlug = publicationSlug ?? (isTutoriaisPublicRoute ? "tutoriais-de-ia" : undefined);
  const publicationNavigation = trpc.publications.navigation.useQuery({ publicationSlug: resolvedPublicationSlug ?? "" }, { enabled: Boolean(resolvedPublicationSlug) });
  const legacyNavigation = trpc.navigation.list.useQuery(undefined, { enabled: !resolvedPublicationSlug });
  const data = resolvedPublicationSlug ? publicationNavigation.data : legacyNavigation.data;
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
    <header className="sticky top-0 z-50 border-b border-[#172126]/10 bg-[#FFF9ED]/90 backdrop-blur-lg">
      <div className="mx-auto flex h-[72px] max-w-[1280px] items-center justify-between px-5 lg:px-8">
        <button onClick={() => { setLocation(resolvedBasePath || "/"); setMenuOpen(false); }} className="group flex items-center gap-3 text-left" aria-label={t("Ir para o início")}>
          <span className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-[#172126] text-sm font-bold text-white transition-transform duration-200 group-hover:-rotate-6">IA</span>
          <span className="font-display text-lg font-bold tracking-[-0.055em]">{t("Tutoriais de IA")}</span>
        </button>
        <nav className="hidden items-center gap-7 text-sm font-medium text-[#425057] lg:flex" aria-label={t("Navegação principal")}>
          {items.map((item) => <button key={item.key} onClick={() => goTo(item)} className="transition-colors hover:text-[#006D77]">{item.label}</button>)}
        </nav>
        {showActions ? <div className="hidden items-center gap-3 lg:flex">{resolvedPublicationSlug && <button onClick={() => setLocation(accountPath ?? `/p/${resolvedPublicationSlug}/conta`)} className="rounded-full px-4 py-2 text-sm font-semibold text-[#23363B] transition-colors hover:bg-[#F2E9D8]">{t("Minha conta")}</button>}{news && <button onClick={() => goTo(news)} className="rounded-full px-4 py-2 text-sm font-semibold text-[#23363B] transition-colors hover:bg-[#F2E9D8]">{t("Ler News")}</button>}{pro && <button onClick={() => goTo(pro)} className="rounded-full bg-[#C64C31] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_5px_0_#9E311F] transition-transform duration-200 hover:-translate-y-0.5 active:translate-y-0">{t("Conhecer o Pro")}</button>}</div> : <button onClick={() => setLocation(resolvedBasePath || "/")} className="hidden rounded-full border border-[#172126]/15 px-4 py-2 text-sm font-semibold text-[#425057] hover:bg-white lg:inline-flex">{t("Início")}</button>}
        <button onClick={() => setMenuOpen((current) => !current)} className="rounded-lg border border-[#172126]/10 p-2 lg:hidden" aria-label={menuOpen ? "Fechar menu" : "Abrir menu"} aria-expanded={menuOpen}>
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
      {menuOpen && <div className="border-t border-[#172126]/10 bg-[#FFF9ED] px-5 py-5 lg:hidden"><nav className="flex flex-col gap-2 text-base font-medium" aria-label={t("Navegação móvel")}>{items.map((item) => <button key={item.key} onClick={() => goTo(item)} className="rounded-xl px-3 py-2.5 text-left transition hover:bg-[#F2E9D8]">{item.label}</button>)}{resolvedPublicationSlug && <button onClick={() => { setLocation(accountPath ?? `/p/${resolvedPublicationSlug}/conta`); setMenuOpen(false); }} className="rounded-xl px-3 py-2.5 text-left transition hover:bg-[#F2E9D8]">{t("Minha conta")}</button>}</nav></div>}
    </header>
  );
}
