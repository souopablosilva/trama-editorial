import { t } from "@/lib/i18n";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import { WorkspaceMobileNav } from "@/components/WorkspaceMobileNav";
import { WorkspaceSidebar } from "@/pages/PublicationManager";
import { Activity, ArrowLeft, CalendarClock, ClipboardList, Send, Users } from "lucide-react";
import { useLocation, useRoute } from "wouter";

export default function PublicationHealth() {
  const [, params] = useRoute("/:accountSlug/:publicationSlug/admin/health");
  const [, setLocation] = useLocation();
  const accountSlug = params?.accountSlug ?? "";
  const publicationSlug = params?.publicationSlug ?? "";
  const { loading, isAuthenticated } = useAuth();
  const canManage = Boolean(isAuthenticated);
  const publication = trpc.publications.getBySlug.useQuery({ slug: publicationSlug }, { enabled: Boolean(publicationSlug) });
  const health = trpc.publications.healthSummary.useQuery({ publicationSlug }, { enabled: Boolean(publicationSlug && canManage) });
  if (loading) return <div className="min-h-screen bg-[#F3F5F7]" />;
  if (!isAuthenticated) return <Gate title={t("Entre para ver os sinais do blog.")} description={t("Cada sinal é calculado apenas com dados da publicação atual.")} action={() => startLogin(`/${accountSlug}/${publicationSlug}/admin/health`)} />;
  const data = health.data;
  return <div className="min-h-screen bg-[#F3F5F7] text-[#152133]"><div className="flex">
    {publication.data && <WorkspaceSidebar publication={publication.data} active="Operação" />}
    <div className="min-w-0 flex-1"><header className="flex min-h-[76px] items-center justify-between border-b border-[#152133]/10 bg-white px-5 sm:px-8"><div><div className="font-mono-brand text-[10px] uppercase tracking-[.13em] text-[#277E76]">{t("Saúde operacional")}</div><h1 className="font-display text-xl font-bold">{publication.data?.name ?? "Publicação"}</h1></div><div className="flex items-center gap-2"><WorkspaceMobileNav publication={publication.data ?? { name: "Publicação", slug: publicationSlug }} accountSlug={accountSlug} active="Operação" /><button onClick={() => setLocation(`/${accountSlug}/${publicationSlug}/admin`)} className="inline-flex items-center gap-2 rounded-xl border border-[#152133]/15 px-4 py-2 text-sm font-semibold"><ArrowLeft size={15} /> {t("Visão geral")}</button></div></header>
      <main className="mx-auto max-w-5xl p-5 sm:p-8"><section className="rounded-[30px] bg-[#152133] p-7 text-white sm:p-9"><div className="flex items-start gap-4"><span className="grid size-11 place-items-center rounded-2xl bg-[#D7F052] text-[#152133]"><Activity size={21} /></span><div><div className="font-mono-brand text-[10px] uppercase tracking-[.14em] text-[#D7F052]">{t("Sinal do blog")}</div><h2 className="font-display mt-2 text-4xl font-bold tracking-[-.06em]">{data?.status === "healthy" ? "Operação em ordem." : "Há pontos para acompanhar."}</h2><p className="mt-4 max-w-2xl leading-7 text-[#C9DDDA]">{t("Conteúdo, agenda, audiência e fila de campanha no mesmo contexto editorial.")}</p></div></div></section>
      {health.isLoading ? <section className="mt-6 rounded-[28px] border border-[#152133]/10 bg-white p-6 text-sm text-[#617084]">{t("Calculando sinais…")}</section> : data && <><section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><Metric icon={<Activity size={18} />} label="Publicados" value={data.content.published} detail={`${data.content.drafts} rascunho(s)`} /><Metric icon={<CalendarClock size={18} />} label="Agendados" value={data.content.scheduled} detail="na agenda editorial" /><Metric icon={<Users size={18} />} label={t("Assinantes ativos")} value={data.audience.activeSubscribers} detail="nesta publicação" /><Metric icon={<Send size={18} />} label={t("Fila de campanha")} value={data.audience.pendingDeliveries} detail={`${data.audience.campaignDrafts} rascunho(s)`} /></section><section className="mt-6 rounded-[28px] border border-[#152133]/10 bg-white"><div className="border-b border-[#152133]/10 p-5"><div className="flex items-center gap-2 font-mono-brand text-[10px] uppercase tracking-[.13em] text-[#277E76]"><ClipboardList size={14} /> {t("Alertas contextuais")}</div><h2 className="font-display mt-2 text-2xl font-bold">{t("O que acompanhar")}</h2></div><div className="divide-y divide-[#152133]/8">{data.alerts.length ? data.alerts.map(alert => <div key={alert.code} className="p-5"><div className={`text-sm font-bold ${alert.level === "attention" ? "text-[#C64C31]" : "text-[#277E76]"}`}>{alert.title}</div><p className="mt-1 text-sm text-[#617084]">{alert.detail}</p></div>) : <div className="p-5 text-sm text-[#617084]">{t("Nenhum alerta operacional no momento.")}</div>}</div>{data.lastAuditAt && <div className="border-t border-[#152133]/10 p-5 text-xs text-[#617084]">{t("Última ação administrativa:")}{new Date(data.lastAuditAt).toLocaleString("pt-BR")}</div>}</section></>}</main>
    </div></div></div>;
}

function Gate({ title, description, action }: { title: string; description: string; action?: () => void }) { return <div className="grid min-h-screen place-items-center bg-[#152133] p-5 text-white"><div className="max-w-md rounded-[28px] border border-white/15 bg-white/[0.06] p-8"><h1 className="font-display text-4xl font-bold tracking-[-.06em]">{title}</h1><p className="mt-3 leading-7 text-[#C9DDDA]">{description}</p>{action && <button onClick={action} className="mt-6 rounded-xl bg-[#D7F052] px-5 py-3 font-semibold text-[#152133]">Entrar</button>}</div></div>; }
function Metric({ icon, label, value, detail }: { icon: React.ReactNode; label: string; value: number; detail: string }) { return <article className="rounded-[24px] border border-[#152133]/10 bg-white p-5"><div className="grid size-9 place-items-center rounded-xl bg-[#E6F6F1] text-[#277E76]">{icon}</div><div className="mt-4 text-sm font-semibold text-[#617084]">{label}</div><div className="font-display mt-1 text-4xl font-bold">{value}</div><div className="mt-1 text-xs text-[#617084]">{detail}</div></article>; }
