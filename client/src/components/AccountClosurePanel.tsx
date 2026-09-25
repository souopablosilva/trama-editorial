import { t } from "@/lib/i18n";
import { getAppLanguage } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { AlertTriangle, ArrowLeft, RotateCcw, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useLocation } from "wouter";

type ClosureAccount = {
  slug: string;
  name: string;
  deletionScheduledFor: Date | string | null;
};

function formatDate(value: Date | string) {
  return new Intl.DateTimeFormat(getAppLanguage(), { dateStyle: "long", timeStyle: "short" }).format(new Date(value));
}

export function AccountClosurePending({ account }: { account: ClosureAccount }) {
  const [, setLocation] = useLocation();
  const utils = trpc.useUtils();
  const cancel = trpc.accounts.cancelDeletion.useMutation({
    onSuccess: async () => {
      await utils.accounts.getBySlug.invalidate({ accountSlug: account.slug });
      toast.success(t("Encerramento cancelado. A conta voltou a operar."));
    },
    onError: error => toast.error(error.message),
  });
  const scheduledFor = account.deletionScheduledFor ? formatDate(account.deletionScheduledFor) : "";

  return <div className="min-h-screen bg-[#F3F5F7] text-[#152133]">
    <header className="border-b border-[#152133]/10 bg-white"><div className="mx-auto flex h-[78px] max-w-4xl items-center justify-between px-5 sm:px-8"><button onClick={() => setLocation("/")} className="inline-flex items-center gap-2 text-sm font-semibold text-[#425057]"><ArrowLeft size={16} /> {t("Voltar ao Trama")}</button><span className="rounded-full bg-[#FDE9E5] px-3 py-1.5 font-mono-brand text-[9px] font-bold uppercase tracking-[.12em] text-[#A83A32]">{t("Encerramento agendado")}</span></div></header>
    <main className="mx-auto grid min-h-[calc(100vh-78px)] max-w-4xl place-items-center p-5"><section className="w-full rounded-[30px] border border-[#A83A32]/20 bg-white p-8 sm:p-12"><span className="grid size-12 place-items-center rounded-2xl bg-[#FDE9E5] text-[#A83A32]"><AlertTriangle size={23} /></span><div className="mt-6 font-mono-brand text-[10px] font-bold uppercase tracking-[.15em] text-[#A83A32]">{t("Janela de recuperação")}</div><h1 className="mt-3 font-display text-5xl font-bold leading-[.9] tracking-[-.07em]">{account.name}</h1><p className="mt-6 max-w-2xl text-lg leading-8 text-[#52616A]">{t("A operação, o site público e os workers desta conta estão pausados. Nenhum dado será apagado antes do fim da janela de recuperação.")}</p><div className="mt-6 rounded-2xl bg-[#F3F5F7] p-5"><div className="font-mono-brand text-[9px] font-bold uppercase tracking-[.13em] text-[#617084]">{t("Exclusão definitiva em")}</div><time className="mt-2 block font-display text-2xl font-bold" dateTime={new Date(account.deletionScheduledFor!).toISOString()}>{scheduledFor}</time><p className="mt-2 text-sm leading-6 text-[#617084]">{t("No processamento definitivo, assinaturas Stripe ativas serão canceladas antes da remoção dos dados editoriais e operacionais.")}</p></div><button disabled={cancel.isPending} onClick={() => cancel.mutate({ accountSlug: account.slug })} className="mt-7 inline-flex items-center gap-2 rounded-xl bg-[#277E76] px-5 py-3 text-sm font-bold text-white disabled:opacity-50"><RotateCcw size={16} /> {cancel.isPending ? t("Restaurando…") : t("Cancelar encerramento")}</button></section></main>
  </div>;
}

export function AccountClosurePanel({ account }: { account: ClosureAccount }) {
  const utils = trpc.useUtils();
  const [confirmation, setConfirmation] = useState("");
  const request = trpc.accounts.requestDeletion.useMutation({
    onSuccess: async () => {
      setConfirmation("");
      await utils.accounts.getBySlug.invalidate({ accountSlug: account.slug });
      toast.success(t("Encerramento agendado. Você ainda pode restaurar a conta durante 30 dias."));
    },
    onError: error => toast.error(error.message),
  });
  const confirmed = confirmation === account.slug;

  return <section className="mt-10 rounded-[30px] border border-[#A83A32]/25 bg-white p-6 sm:p-8"><div className="grid gap-7 lg:grid-cols-[.8fr_1.2fr]"><div><span className="inline-flex items-center gap-2 font-mono-brand text-[10px] font-bold uppercase tracking-[.14em] text-[#A83A32]"><Trash2 size={15} /> {t("Zona de risco")}</span><h2 className="mt-4 font-display text-4xl font-bold leading-[.92] tracking-[-.07em]">{t("Encerrar esta conta.")}</h2><p className="mt-4 leading-7 text-[#617084]">{t("A conta será pausada imediatamente e permanecerá recuperável por 30 dias. Depois, publicações, conteúdo, audiência, integrações e histórico operacional serão removidos de forma definitiva.")}</p></div><div className="rounded-2xl bg-[#FDE9E5]/60 p-5"><label className="block text-sm font-semibold text-[#6D2B23]">{t("Digite o endereço da conta para confirmar")}<span className="mt-1 block font-mono-brand text-xs font-bold">{account.slug}</span><input value={confirmation} onChange={event => setConfirmation(event.target.value)} autoComplete="off" className="mt-3 w-full rounded-xl border border-[#A83A32]/25 bg-white px-3 py-3 font-normal text-[#152133] outline-none focus:border-[#A83A32]" /></label><p className="mt-3 text-xs leading-5 text-[#7D4A43]">{t("Assinaturas Stripe de leitoras não serão abandonadas: o purge só ocorre depois que o cancelamento no provedor for confirmado.")}</p><button disabled={!confirmed || request.isPending} onClick={() => request.mutate({ accountSlug: account.slug, confirmation })} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#A83A32] px-5 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-45"><Trash2 size={16} /> {request.isPending ? t("Agendando…") : t("Agendar exclusão definitiva")}</button></div></div></section>;
}
