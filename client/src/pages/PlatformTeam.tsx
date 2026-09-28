import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { PlatformSidebar } from "@/components/PlatformSidebar";
import { trpc } from "@/lib/trpc";
import { t } from "@/lib/i18n";
import { UserPlus, ShieldCheck } from "lucide-react";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import { useLocation } from "wouter";

function PlatformGate() {
  return <div className="grid min-h-screen place-items-center bg-[#101827] p-5 text-white"><div className="max-w-md rounded-[28px] border border-white/10 bg-white/[.04] p-8"><div className="font-mono-brand text-[10px] uppercase tracking-[.16em] text-[#9FE7D7]">{t("Trama Editorial · operação SaaS")}</div><h1 className="mt-3 font-display text-4xl font-bold tracking-[-.06em]">{t("Entre para operar a plataforma.")}</h1><button onClick={() => startLogin("/admin/team")} className="mt-6 rounded-xl bg-[#5EE0C2] px-5 py-3 font-semibold text-[#0D1724]">{t("Entrar no Trama")}</button></div></div>;
}

const roleLabels = { admin: "Admin", support: "Suporte", finance: "Financeiro" } as const;

type PlatformRole = keyof typeof roleLabels;

export default function PlatformTeam() {
  const { user, loading, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const createUser = trpc.platform.createUser.useMutation({
    onSuccess: () => {
      toast.success(t("Usuário criado. A ativação ainda será feita em uma próxima etapa."));
      setDraft({ name: "", email: "", role: "support" });
    },
    onError: error => toast.error(error.message),
  });
  const [draft, setDraft] = useState<{ name: string; email: string; role: PlatformRole }>({ name: "", email: "", role: "support" });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    createUser.mutate(draft);
  };
  if (loading) return <div className="min-h-screen bg-[#F3F5F7]" />;
  if (!isAuthenticated || user?.role !== "admin") return <PlatformGate />;
  return <div className="min-h-screen bg-[#F3F5F7] text-[#152133]"><PlatformSidebar active="Equipe" /><div className="lg:ml-[258px]"><header className="border-b border-[#152133]/10 bg-white"><div className="mx-auto flex h-[78px] max-w-7xl items-center justify-between px-5 sm:px-8"><button onClick={() => setLocation("/")} className="flex items-center gap-3 text-left"><span className="grid size-9 grid-cols-3 grid-rows-3 gap-px rounded-lg bg-[#E6F6F1] p-1.5"><i className="col-span-2 bg-[#F2A93B]" /><i className="row-span-2 bg-[#277E76]" /><i className="bg-[#152133]" /><i className="col-span-2 bg-white" /><i className="bg-[#F2A93B]" /></span><span><span className="block font-display text-base font-bold">{t("Trama Editorial")}</span><span className="block font-mono-brand text-[8px] uppercase tracking-[.16em] text-[#617084]">{t("Operação da plataforma")}</span></span></button><span className="rounded-full bg-[#E6F6F1] px-3 py-1.5 text-xs font-semibold text-[#277E76]">{t("Acesso administrativo")}</span></div></header><main className="mx-auto max-w-5xl p-5 sm:p-8"><div className="font-mono-brand text-[10px] font-bold uppercase tracking-[.14em] text-[#277E76]">{t("Equipe interna")}</div><h1 className="mt-2 font-display text-4xl font-bold tracking-[-.065em]">{t("Adicionar pessoa ao Trama")}</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-[#617084]">{t("Cadastre alguém da sua equipe para operar a plataforma. Nesta primeira versão, nenhum e-mail será enviado e a conta ficará pendente de ativação.")}</p><section className="mt-8 rounded-[28px] border border-[#152133]/10 bg-white p-6 sm:p-8"><div className="flex items-center gap-2 font-mono-brand text-[10px] font-bold uppercase tracking-[.14em] text-[#277E76]"><UserPlus size={15} />{t("Novo usuário")}</div><form onSubmit={submit} className="mt-6 grid gap-5"><label className="grid gap-2 text-sm font-semibold">{t("Nome completo")}<input required minLength={2} maxLength={160} value={draft.name} onChange={event => setDraft(current => ({ ...current, name: event.target.value }))} className="rounded-xl border border-[#152133]/15 bg-white px-4 py-3 font-normal outline-none focus:border-[#277E76]" placeholder={t("Ex.: Ana Souza")} /></label><label className="grid gap-2 text-sm font-semibold">{t("E-mail profissional")}<input required type="email" value={draft.email} onChange={event => setDraft(current => ({ ...current, email: event.target.value }))} className="rounded-xl border border-[#152133]/15 bg-white px-4 py-3 font-normal outline-none focus:border-[#277E76]" placeholder="ana@empresa.com" /></label><fieldset className="grid gap-3"><legend className="text-sm font-semibold">{t("Tipo de acesso")}</legend><div className="grid gap-3 sm:grid-cols-3">{(Object.keys(roleLabels) as PlatformRole[]).map(role => <label key={role} className={`cursor-pointer rounded-2xl border p-4 transition ${draft.role === role ? "border-[#277E76] bg-[#E6F6F1]" : "border-[#152133]/10 hover:border-[#277E76]/50"}`}><input type="radio" name="platform-role" value={role} checked={draft.role === role} onChange={() => setDraft(current => ({ ...current, role }))} className="sr-only" /><span className="block font-semibold">{roleLabels[role]}</span><span className="mt-1 block text-xs leading-5 text-[#617084]">{role === "admin" ? t("Acesso administrativo amplo") : role === "support" ? t("Atendimento e suporte operacional") : t("Rotinas financeiras e cobrança")}</span></label>)}</div></fieldset><div className="flex items-start gap-3 rounded-2xl border border-[#F2A93B]/35 bg-[#FFF9ED] p-4 text-sm leading-6 text-[#72500F]"><ShieldCheck className="mt-1 shrink-0" size={17} /><p>{t("O usuário será salvo sem senha e sem ativação. O envio do convite e a definição de credenciais serão adicionados em uma próxima etapa.")}</p></div><button type="submit" disabled={createUser.isPending} className="w-fit rounded-xl bg-[#152133] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#277E76] disabled:cursor-not-allowed disabled:opacity-50">{createUser.isPending ? t("Criando…") : t("Criar usuário")}</button></form></section></main></div></div>;
}
