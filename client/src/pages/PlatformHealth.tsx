import { t } from "@/lib/i18n";
import { useAuth } from "@/_core/hooks/useAuth";
import { PlatformSidebar } from "@/components/PlatformSidebar";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import { Activity, ArrowRight, CircleAlert, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { useLocation } from "wouter";

const healthCopy = {
  healthy: { label: t("Saudável"), classes: "bg-[#E6F6F1] text-[#277E76]" },
  attention: { label: "Acompanhamento", classes: "bg-[#FFF1D7] text-[#9A6318]" },
  critical: { label: t("Crítica"), classes: "bg-[#FDE8E6] text-[#B8473A]" },
} as const;

function PlatformGate() {
  return <div className="grid min-h-screen place-items-center bg-[#101827] p-5 text-white"><div className="max-w-md rounded-[28px] border border-white/10 bg-white/[.04] p-8"><div className="font-mono-brand text-[10px] uppercase tracking-[.16em] text-[#9FE7D7]">{t("Trama Editorial · operação SaaS")}</div><h1 className="mt-3 font-display text-4xl font-bold tracking-[-.06em]">{t("Entre para operar a plataforma.")}</h1><button onClick={() => startLogin("/admin/health")} className="mt-6 rounded-xl bg-[#5EE0C2] px-5 py-3 font-semibold text-[#0D1724]">{t("Entrar no Trama")}</button></div></div>;
}

export default function PlatformHealth() {
  const { user, loading, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const [days, setDays] = useState<7 | 30 | 90>(30);
  const snapshot = trpc.platform.operationsSnapshot.useQuery({ days }, { enabled: Boolean(isAuthenticated && user?.role === "admin") });
  if (loading || snapshot.isLoading) return <div className="min-h-screen bg-[#F3F5F7]" />;
  if (!isAuthenticated || user?.role !== "admin") return <PlatformGate />;
  const accounts = snapshot.data?.health ?? [];
  const counts = accounts.reduce((total, account) => ({ ...total, [account.health]: total[account.health] + 1 }), { healthy: 0, attention: 0, critical: 0 });

  return <div className="min-h-screen bg-[#F3F5F7] text-[#152133]"><PlatformSidebar active="Saúde" /><div className="lg:ml-[258px]"><header className="border-b border-[#152133]/10 bg-white"><div className="mx-auto flex h-[78px] max-w-7xl items-center justify-between gap-5 px-5 sm:px-8"><div><div className="font-mono-brand text-[9px] uppercase tracking-[.16em] text-[#617084]">{t("Trama Editorial")}</div><div className="font-display text-xl font-bold tracking-[-.04em]">{t("Saúde da plataforma")}</div></div><label className="rounded-xl border border-[#152133]/10 bg-[#F3F5F7] px-3"><span className="sr-only">{t("Período")}</span><select value={days} onChange={event => setDays(Number(event.target.value) as 7 | 30 | 90)} className="bg-transparent py-2 text-sm font-semibold outline-none"><option value={7}>{t("Últimos 7 dias")}</option><option value={30}>{t("Últimos 30 dias")}</option><option value={90}>{t("Últimos 90 dias")}</option></select></label></div></header><main className="mx-auto max-w-7xl p-5 sm:p-8"><section className="border-b border-[#152133]/10 pb-8"><div className="font-mono-brand text-[10px] font-bold uppercase tracking-[.14em] text-[#277E76]">{t("Monitoramento operacional")}</div><h1 className="mt-2 font-display text-4xl font-bold tracking-[-.065em]">{t("Contas que pedem atenção")}</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-[#617084]">{t("Licenças, capacidade, convites, atividade e agenda são avaliados por conta sem abrir o portfólio da proprietária.")}</p></section><section className="mt-7 grid gap-4 sm:grid-cols-3"><article className="rounded-[24px] border border-[#152133]/10 bg-white p-6"><ShieldCheck className="text-[#277E76]" size={20} /><div className="mt-6 font-display text-4xl font-bold tracking-[-.07em]">{counts.healthy}</div><div className="mt-2 text-sm text-[#617084]">{t("conta(s) saudável(is)")}</div></article><article className="rounded-[24px] border border-[#152133]/10 bg-white p-6"><CircleAlert className="text-[#F2A93B]" size={20} /><div className="mt-6 font-display text-4xl font-bold tracking-[-.07em]">{counts.attention}</div><div className="mt-2 text-sm text-[#617084]">{t("em acompanhamento")}</div></article><article className="rounded-[24px] border border-[#152133]/10 bg-white p-6"><Activity className="text-[#B8473A]" size={20} /><div className="mt-6 font-display text-4xl font-bold tracking-[-.07em]">{counts.critical}</div><div className="mt-2 text-sm text-[#617084]">{t("com ação prioritária")}</div></article></section><section className="mt-8 overflow-hidden rounded-[28px] border border-[#152133]/10 bg-white"><div className="border-b border-[#152133]/10 p-6 sm:p-8"><div className="font-mono-brand text-[10px] font-bold uppercase tracking-[.14em] text-[#617084]">{t("Carteira monitorada")}</div><h2 className="mt-2 font-display text-3xl font-bold tracking-[-.06em]">{t("Sinais por conta")}</h2></div>{accounts.length ? <div className="divide-y divide-[#152133]/8">{accounts.map(item => { const display = healthCopy[item.health]; return <article key={item.account.id} className="grid gap-4 p-5 sm:grid-cols-[1fr_auto] sm:items-center sm:p-6"><div><div className="flex flex-wrap items-center gap-2"><h3 className="font-display text-2xl font-bold tracking-[-.05em]">{item.account.name}</h3><span className={`rounded-full px-2.5 py-1 font-mono-brand text-[9px] font-bold uppercase tracking-[.1em] ${display.classes}`}>{display.label}</span></div><div className="mt-3 flex flex-wrap gap-2">{item.signals.length ? item.signals.map(signal => <span key={signal.label} className="rounded-lg bg-[#F3F5F7] px-2.5 py-1.5 text-xs text-[#617084]">{signal.label}</span>) : <span className="text-sm text-[#617084]">{t("Sem sinais operacionais.")}</span>}</div></div><button onClick={() => setLocation(`/admin/accounts/${item.account.slug}`)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#152133] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#277E76]">{t("Ver conta")}<ArrowRight size={15} /></button></article>; })}</div> : <p className="p-8 text-sm text-[#617084]">{t("Ainda não há contas para monitorar.")}</p>}</section></main></div></div>;
}
