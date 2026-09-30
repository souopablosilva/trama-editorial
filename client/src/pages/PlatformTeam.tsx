import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { PlatformHeader } from "@/components/PlatformHeader";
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
  const { user, loading, isAuthenticated } = useAuth({ redirectOnUnauthenticated: true });
  const [, setLocation] = useLocation();
  const createUser = trpc.platform.createUser.useMutation({
    onSuccess: user => {
      if (user.activationDelivery?.status === "sent") toast.success("Usuário criado e email de ativação enviado.");
      else if (user.activationDelivery?.status === "test_recipient_required") toast.message("Usuário criado. A ativação aguarda o e-mail autorizado no modo de teste da Resend.");
      else if (user.activationDelivery?.status === "not_configured") toast.message("Usuário criado. Configure a Resend para enviar o email de ativação.");
      else toast.success(t("Usuário criado. A ativação ainda será feita em uma próxima etapa."));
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
  if (!isAuthenticated) return <div className="min-h-screen bg-[#F3F5F7]" />;
  if (user?.role !== "admin") return <PlatformGate />;
  return <div className="min-h-screen bg-[#F3F5F7] text-[#152133]"><PlatformSidebar active="Equipe" /><div className="lg:ml-[258px]"><PlatformHeader title={t("Equipe")} active="Equipe"><span className="rounded-full bg-[#E6F6F1] px-3 py-1.5 text-xs font-semibold text-[#277E76]">{t("Acesso administrativo")}</span></PlatformHeader><main className="mx-auto max-w-5xl p-5 sm:p-8"><div className="font-mono-brand text-[10px] font-bold uppercase tracking-[.14em] text-[#277E76]">{t("Equipe interna")}</div><h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-[-.065em]">{t("Adicionar pessoa ao Trama")}</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-[#617084]">Cadastre alguém da sua equipe para operar a plataforma. A pessoa recebe um email com link pessoal para criar a própria senha e ativar o acesso.</p><section className="mt-8 rounded-[28px] border border-[#152133]/10 bg-white p-6 sm:p-8"><div className="flex items-center gap-2 font-mono-brand text-[10px] font-bold uppercase tracking-[.14em] text-[#277E76]"><UserPlus size={15} />{t("Novo usuário")}</div><form onSubmit={submit} className="mt-6 grid gap-5"><label className="grid gap-2 text-sm font-semibold">{t("Nome completo")}<input required minLength={2} maxLength={160} value={draft.name} onChange={event => setDraft(current => ({ ...current, name: event.target.value }))} className="rounded-xl border border-[#152133]/15 bg-white px-4 py-3 font-normal outline-none focus:border-[#277E76]" placeholder={t("Ex.: Ana Souza")} /></label><label className="grid gap-2 text-sm font-semibold">{t("E-mail profissional")}<input required type="email" value={draft.email} onChange={event => setDraft(current => ({ ...current, email: event.target.value }))} className="rounded-xl border border-[#152133]/15 bg-white px-4 py-3 font-normal outline-none focus:border-[#277E76]" placeholder="ana@empresa.com" /></label><fieldset className="grid gap-3"><legend className="text-sm font-semibold">{t("Tipo de acesso")}</legend><div className="grid gap-3 sm:grid-cols-3">{(Object.keys(roleLabels) as PlatformRole[]).map(role => <label key={role} className={`cursor-pointer rounded-2xl border p-4 transition ${draft.role === role ? "border-[#277E76] bg-[#E6F6F1]" : "border-[#152133]/10 hover:border-[#277E76]/50"}`}><input type="radio" name="platform-role" value={role} checked={draft.role === role} onChange={() => setDraft(current => ({ ...current, role }))} className="sr-only" /><span className="block font-semibold">{roleLabels[role]}</span><span className="mt-1 block text-xs leading-5 text-[#617084]">{role === "admin" ? t("Acesso administrativo amplo") : role === "support" ? t("Atendimento e suporte operacional") : t("Rotinas financeiras e cobrança")}</span></label>)}</div></fieldset><div className="flex items-start gap-3 rounded-2xl border border-[#F2A93B]/35 bg-[#FFF9ED] p-4 text-sm leading-6 text-[#72500F]"><ShieldCheck className="mt-1 shrink-0" size={17} /><p>Nenhuma senha é definida por aqui. A pessoa cria a própria senha pelo link enviado ao email — uso único, válido por 7 dias.</p></div><button type="submit" disabled={createUser.isPending} className="w-fit rounded-xl bg-[#152133] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#277E76] disabled:cursor-not-allowed disabled:opacity-50">{createUser.isPending ? t("Criando…") : t("Criar usuário")}</button></form></section></main></div></div>;
}
