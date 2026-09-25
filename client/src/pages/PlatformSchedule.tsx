import { t } from "@/lib/i18n";
import { useAuth } from "@/_core/hooks/useAuth";
import { PlatformSidebar } from "@/components/PlatformSidebar";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import { AlertTriangle, ArrowRight, CalendarClock, CircleCheck } from "lucide-react";
import { useLocation } from "wouter";

const scheduleCopy = {
  upcoming: { label: "Programada", classes: "bg-[#E6F6F1] text-[#277E76]", icon: CircleCheck },
  overdue: { label: "Atrasada", classes: "bg-[#FFF1D7] text-[#9A6318]", icon: AlertTriangle },
  failed: { label: "Falha", classes: "bg-[#FDE8E6] text-[#B8473A]", icon: AlertTriangle },
} as const;

function PlatformGate() {
  return <div className="grid min-h-screen place-items-center bg-[#101827] p-5 text-white"><div className="max-w-md rounded-[28px] border border-white/10 bg-white/[.04] p-8"><div className="font-mono-brand text-[10px] uppercase tracking-[.16em] text-[#9FE7D7]">{t("Trama Editorial · operação SaaS")}</div><h1 className="mt-3 font-display text-4xl font-bold tracking-[-.06em]">{t("Entre para operar a plataforma.")}</h1><button onClick={() => startLogin("/admin/schedule")} className="mt-6 rounded-xl bg-[#5EE0C2] px-5 py-3 font-semibold text-[#0D1724]">{t("Entrar no Trama")}</button></div></div>;
}

export default function PlatformSchedule() {
  const { user, loading, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const snapshot = trpc.platform.operationsSnapshot.useQuery({ days: 30 }, { enabled: Boolean(isAuthenticated && user?.role === "admin") });
  if (loading || snapshot.isLoading) return <div className="min-h-screen bg-[#F3F5F7]" />;
  if (!isAuthenticated || user?.role !== "admin") return <PlatformGate />;
  const schedule = snapshot.data?.schedule ?? [];
  const summary = snapshot.data?.scheduleSummary ?? { upcoming: 0, overdue: 0, failed: 0 };

  return <div className="min-h-screen bg-[#F3F5F7] text-[#152133]"><PlatformSidebar active="Agenda" /><div className="lg:ml-[258px]"><header className="border-b border-[#152133]/10 bg-white"><div className="mx-auto flex h-[78px] max-w-7xl items-center justify-between gap-5 px-5 sm:px-8"><div><div className="font-mono-brand text-[9px] uppercase tracking-[.16em] text-[#617084]">{t("Trama Editorial")}</div><div className="font-display text-xl font-bold tracking-[-.04em]">{t("Agenda global")}</div></div><span className="rounded-full bg-[#E6F6F1] px-3 py-1.5 text-xs font-semibold text-[#277E76]">{t("Cron local")}</span></div></header><main className="mx-auto max-w-7xl p-5 sm:p-8"><section className="border-b border-[#152133]/10 pb-8"><div className="font-mono-brand text-[10px] font-bold uppercase tracking-[.14em] text-[#277E76]">{t("Ritmo editorial")}</div><h1 className="mt-2 font-display text-4xl font-bold tracking-[-.065em]">{t("Publicações programadas")}</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-[#617084]">{t("Acompanhe o próximo conteúdo de todas as contas, atrasos e falhas registradas pelo executor cron.")}</p></section><section className="mt-7 grid gap-4 sm:grid-cols-3">{(Object.keys(scheduleCopy) as Array<keyof typeof scheduleCopy>).map(key => { const state = scheduleCopy[key]; const Icon = state.icon; return <article key={key} className="rounded-[24px] border border-[#152133]/10 bg-white p-6"><Icon className={key === "failed" ? "text-[#B8473A]" : key === "overdue" ? "text-[#F2A93B]" : "text-[#277E76]"} size={20} /><div className="mt-6 font-display text-4xl font-bold tracking-[-.07em]">{summary[key]}</div><div className="mt-2 text-sm text-[#617084]">{state.label.toLocaleLowerCase("pt-BR")}</div></article>; })}</section><section className="mt-8 overflow-hidden rounded-[28px] border border-[#152133]/10 bg-white"><div className="border-b border-[#152133]/10 p-6 sm:p-8"><div className="flex items-center gap-2 font-mono-brand text-[10px] font-bold uppercase tracking-[.14em] text-[#617084]"><CalendarClock size={15} /> {t("Fila global")}</div><h2 className="mt-2 font-display text-3xl font-bold tracking-[-.06em]">{t("Próximas execuções")}</h2></div>{schedule.length ? <div className="divide-y divide-[#152133]/8">{schedule.map(item => { const display = scheduleCopy[item.state]; return <article key={item.content.id} className="grid gap-4 p-5 sm:grid-cols-[1fr_auto] sm:items-center sm:p-6"><div><div className="flex flex-wrap items-center gap-2"><h3 className="font-display text-xl font-bold tracking-[-.04em]">{item.content.title}</h3><span className={`rounded-full px-2.5 py-1 font-mono-brand text-[9px] font-bold uppercase tracking-[.1em] ${display.classes}`}>{display.label}</span></div><p className="mt-2 text-sm text-[#617084]">{item.account.name} · {item.publication.name} · {item.content.scheduledFor ? new Date(item.content.scheduledFor).toLocaleString("pt-BR") : "Sem data"}</p>{item.content.lastError ? <p className="mt-2 text-xs text-[#B8473A]">{item.content.lastError}</p> : null}</div><button onClick={() => setLocation(`/admin/accounts/${item.account.slug}`)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#152133] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#277E76]">{t("Ver conta")}<ArrowRight size={15} /></button></article>; })}</div> : <p className="p-8 text-sm text-[#617084]">{t("Não há publicações programadas neste momento.")}</p>}</section></main></div></div>;
}
