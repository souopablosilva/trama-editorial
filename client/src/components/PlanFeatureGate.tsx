import { publicationRouteKey } from "@/lib/publicationRoutes";
import { t } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { WorkspaceSidebar } from "@/pages/PublicationManager";
import type { PlanCapability } from "@shared/plans";
import { ArrowLeft, LockKeyhole } from "lucide-react";
import type { ReactNode } from "react";
import { useLocation } from "wouter";

export function PlanFeatureGate({ accountSlug, publicationSlug, capability, featureName, children }: {
  accountSlug: string;
  publicationSlug: string;
  capability: PlanCapability;
  featureName: string;
  children: ReactNode;
}) {
  const [, setLocation] = useLocation();
  const displayName = t(featureName);
  const routeKey = publicationRouteKey(accountSlug, publicationSlug);
  const access = trpc.publications.planAccess.useQuery({ publicationSlug: routeKey }, { retry: false });
  if (access.isLoading) return <div className="min-h-screen bg-[#F3F5F7]" />;
  if (!access.data || access.data.capabilities[capability]) return <>{children}</>;

  const workspaceRoot = `/${accountSlug}/${publicationSlug}/admin`;
  return <div className="min-h-screen bg-[#F3F5F7] text-[#152133]"><div className="flex"><WorkspaceSidebar publication={access.data.publication} accountSlug={accountSlug} active={displayName} /><main className="min-w-0 flex-1"><header className="flex h-[76px] items-center border-b border-[#152133]/10 bg-white px-5 sm:px-8"><button onClick={() => setLocation(workspaceRoot)} className="inline-flex items-center gap-2 text-sm font-semibold text-[#425057]"><ArrowLeft size={16} /> {t("Voltar à visão geral")}</button></header><div className="mx-auto grid min-h-[calc(100vh-76px)] max-w-3xl place-items-center p-5 sm:p-10"><section className="w-full rounded-[30px] border border-[#152133]/10 bg-white p-8 text-center sm:p-12"><span className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#FFF1D7] text-[#9A6318]"><LockKeyhole size={24} /></span><div className="mt-6 font-mono-brand text-[10px] font-bold uppercase tracking-[.16em] text-[#9A6318]">{t("Recurso avançado")}</div><h1 className="mt-3 font-display text-4xl font-bold tracking-[-.065em]">{displayName}</h1><p className="mx-auto mt-4 max-w-xl leading-7 text-[#617084]">{t("Este recurso fica visível para você conhecer o potencial do Trama, mas não está incluído no plano Grátis.")}</p><span className="mt-6 inline-flex rounded-full bg-[#E6F6F1] px-3 py-1.5 font-mono-brand text-[9px] font-bold uppercase tracking-[.12em] text-[#277E76]">{t("Disponível em um plano futuro")}</span><button onClick={() => setLocation(workspaceRoot)} className="mx-auto mt-8 block rounded-xl bg-[#152133] px-5 py-3 text-sm font-semibold text-white">{t("Voltar à visão geral")}</button></section></div></main></div></div>;
}
