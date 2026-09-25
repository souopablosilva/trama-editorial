import { t } from "@/lib/i18n";
import { CheckCircle2, XCircle } from "lucide-react";
import { useLocation } from "wouter";

function returnPath() {
  const value = new URLSearchParams(window.location.search).get("returnTo") ?? "/";
  return value.startsWith("/") && !value.startsWith("//") && !value.includes("\\") ? value : "/";
}

export function BillingResult({ status }: { status: "success" | "cancelled" }) {
  const [, setLocation] = useLocation();
  const success = status === "success";
  return <main className="grid min-h-screen place-items-center bg-[#FFF9ED] px-5 py-10 text-[#172126]"><section className="w-full max-w-xl rounded-[32px] border border-[#172126]/10 bg-white p-8 text-center shadow-sm sm:p-10"><span className={`mx-auto grid size-14 place-items-center rounded-2xl ${success ? "bg-[#D7F052] text-[#172126]" : "bg-[#FCE8E7] text-[#A83A32]"}`}>{success ? <CheckCircle2 size={28} /> : <XCircle size={28} />}</span><div className="font-mono-brand mt-6 text-[10px] font-bold uppercase tracking-[.14em] text-[#006D77]">{t("Cobrança Stripe")}</div><h1 className="font-display mt-3 text-4xl font-bold tracking-[-.05em]">{success ? t("Pagamento recebido.") : t("Checkout cancelado.")}</h1><p className="mx-auto mt-4 max-w-md leading-7 text-[#536168]">{success ? t("A Stripe confirmou o Checkout. O acesso é liberado pelo webhook assinado e pode levar alguns instantes para aparecer.") : t("Nenhuma cobrança foi concluída. Você pode voltar e escolher a oferta quando quiser.")}</p><button onClick={() => setLocation(returnPath())} className="mt-7 rounded-xl bg-[#006D77] px-5 py-3 text-sm font-semibold text-white">{t("Voltar à oferta")}</button></section></main>;
}
