import { t } from "@/lib/i18n";
import { CircleSlash2 } from "lucide-react";
import { useLocation } from "wouter";
import type { NavigationItemKey } from "@shared/navigation";
import { trpc } from "@/lib/trpc";
import PublicHeader from "@/components/PublicHeader";

export function usePageAvailability(key: NavigationItemKey) {
  const isTutoriaisPublicRoute = typeof window !== "undefined" && window.location.pathname.startsWith("/tutoriaisdeia");
  const contextualQuery = trpc.publications.navigation.useQuery({ publicationSlug: "tutoriais-de-ia" }, { enabled: isTutoriaisPublicRoute });
  const legacyQuery = trpc.navigation.list.useQuery(undefined, { enabled: !isTutoriaisPublicRoute });
  const query = isTutoriaisPublicRoute ? contextualQuery : legacyQuery;
  return {
    isLoading: query.isLoading,
    isPublished: query.data?.some((item) => item.key === key) === true,
  };
}

export function UnavailablePage({ pageKey }: { pageKey: NavigationItemKey }) {
  const [, setLocation] = useLocation();
  const isTutoriaisPublicRoute = typeof window !== "undefined" && window.location.pathname.startsWith("/tutoriaisdeia");
  const homePath = isTutoriaisPublicRoute ? "/tutoriaisdeia" : "/";
  return <div className="min-h-screen bg-[#FFF9ED] text-[#172126]"><PublicHeader /><main className="mx-auto grid max-w-[780px] place-items-center px-5 py-24 text-center"><div className="rounded-[30px] border border-[#172126]/10 bg-white p-8 shadow-sm sm:p-12"><span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F2E9D8] text-[#9E311F]"><CircleSlash2 size={24} /></span><div className="mt-6 font-mono-brand text-[10px] uppercase tracking-[0.14em] text-[#006D77]">{t("Página indisponível")}</div><h1 className="font-display mt-3 text-4xl font-bold tracking-[-0.06em]">{t("Esta página não está publicada.")}</h1><p className="mx-auto mt-4 max-w-lg leading-7 text-[#536168]">{t("O item")}<strong>{pageKey}</strong> {t("foi retirado da navegação e do acesso público pelo time editorial.")}</p><button onClick={() => setLocation(homePath)} className="mt-7 rounded-full bg-[#C64C31] px-5 py-3 text-sm font-semibold text-white hover:bg-[#9E311F]">{t("Voltar para o início")}</button></div></main></div>;
}
