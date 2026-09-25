import { t } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { BadgeCheck, Pencil, Plus } from "lucide-react";
import { type FormEvent, useState } from "react";

type OfferDraft = {
  level: "member" | "pro";
  name: string;
  summary: string;
  priceLabel: string;
  priceAmount: string;
  currency: string;
  billingPeriod: "monthly" | "yearly";
  stripePriceId: string;
  benefitsText: string;
  status: "draft" | "published";
};

const emptyDraft: OfferDraft = { level: "pro", name: "", summary: "", priceLabel: "", priceAmount: "", currency: "BRL", billingPeriod: "monthly", stripePriceId: "", benefitsText: "", status: "draft" };

export default function PublicationAccessOffers({ publicationSlug }: { publicationSlug: string }) {
  const utils = trpc.useUtils();
  const offers = trpc.publications.adminAccessOffers.useQuery({ publicationSlug });
  const [draft, setDraft] = useState<OfferDraft>(emptyDraft);
  const save = trpc.publications.upsertAccessOffer.useMutation({ onSuccess: () => { void utils.publications.adminAccessOffers.invalidate({ publicationSlug }); setDraft(emptyDraft); } });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const benefits = draft.benefitsText.split("\n").map(benefit => benefit.trim()).filter(Boolean);
    const parsedAmount = draft.priceAmount ? Math.round(Number(draft.priceAmount.replace(",", ".")) * 100) : null;
    if (!benefits.length || (parsedAmount !== null && (!Number.isInteger(parsedAmount) || parsedAmount < 1))) return;
    save.mutate({ publicationSlug, offer: { level: draft.level, name: draft.name.trim(), summary: draft.summary.trim(), priceLabel: draft.priceLabel.trim() || undefined, currency: draft.currency.trim().toLowerCase(), unitAmount: parsedAmount, billingPeriod: draft.billingPeriod, stripePriceId: draft.stripePriceId.trim() || null, benefits, status: draft.status } });
  };
  const edit = (offer: NonNullable<typeof offers.data>[number]) => setDraft({ level: offer.level, name: offer.name, summary: offer.summary, priceLabel: offer.priceLabel, priceAmount: offer.unitAmount ? (offer.unitAmount / 100).toFixed(2) : "", currency: offer.currency.toUpperCase(), billingPeriod: offer.billingPeriod ?? "monthly", stripePriceId: offer.stripePriceId ?? "", benefitsText: offer.benefits.join("\n"), status: offer.status });

  return <section className="mt-7 grid gap-6 xl:grid-cols-[.8fr_1.4fr]">
    <form onSubmit={submit} className="rounded-[28px] border border-[#152133]/10 bg-white p-6">
      <div className="flex items-start gap-3"><BadgeCheck size={20} className="mt-1 text-[#277E76]" /><div><div className="font-mono-brand text-[10px] font-bold uppercase tracking-[.13em] text-[#277E76]">{t("Vitrine contextual")}</div><h2 className="font-display mt-2 text-3xl font-bold tracking-[-.05em]">{t("Configurar oferta.")}</h2><p className="mt-2 text-sm leading-6 text-[#617084]">{t("Apresente os benefícios e conecte um preço recorrente criado no modo de teste da Stripe.")}</p></div></div>
      <label className="mt-6 block text-sm font-semibold">{t("Nível")}<select aria-label={t("Nível da oferta")} value={draft.level} onChange={event => setDraft(current => ({ ...current, level: event.target.value as OfferDraft["level"] }))} className="mt-2 w-full rounded-xl border border-[#152133]/12 bg-[#F3F5F7] p-3 font-normal outline-none focus:border-[#277E76]"><option value="member">Membro</option><option value="pro">Pro</option></select></label>
      <label className="mt-4 block text-sm font-semibold">{t("Nome")}<input aria-label={t("Nome da oferta")} required minLength={2} maxLength={120} value={draft.name} onChange={event => setDraft(current => ({ ...current, name: event.target.value }))} className="mt-2 w-full rounded-xl border border-[#152133]/12 bg-[#F3F5F7] p-3 font-normal outline-none focus:border-[#277E76]" /></label>
      <label className="mt-4 block text-sm font-semibold">{t("Resumo")}<textarea aria-label={t("Resumo da oferta")} required minLength={10} maxLength={500} value={draft.summary} onChange={event => setDraft(current => ({ ...current, summary: event.target.value }))} className="mt-2 min-h-20 w-full rounded-xl border border-[#152133]/12 bg-[#F3F5F7] p-3 font-normal outline-none focus:border-[#277E76]" /></label>
      <label className="mt-4 block text-sm font-semibold">{t("Preço exibido (opcional)")}<input aria-label={t("Preço da oferta")} maxLength={80} value={draft.priceLabel} onChange={event => setDraft(current => ({ ...current, priceLabel: event.target.value }))} className="mt-2 w-full rounded-xl border border-[#152133]/12 bg-[#F3F5F7] p-3 font-normal outline-none focus:border-[#277E76]" /></label>
      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_90px_1fr]"><label className="block text-sm font-semibold">{t("Valor recorrente")}<input aria-label={t("Valor recorrente")} inputMode="decimal" placeholder="19,90" value={draft.priceAmount} onChange={event => setDraft(current => ({ ...current, priceAmount: event.target.value }))} className="mt-2 w-full rounded-xl border border-[#152133]/12 bg-[#F3F5F7] p-3 font-normal outline-none focus:border-[#277E76]" /></label><label className="block text-sm font-semibold">{t("Moeda")}<input aria-label={t("Moeda")} maxLength={3} value={draft.currency} onChange={event => setDraft(current => ({ ...current, currency: event.target.value.toUpperCase() }))} className="mt-2 w-full rounded-xl border border-[#152133]/12 bg-[#F3F5F7] p-3 font-normal uppercase outline-none focus:border-[#277E76]" /></label><label className="block text-sm font-semibold">{t("Período")}<select aria-label={t("Período")} value={draft.billingPeriod} onChange={event => setDraft(current => ({ ...current, billingPeriod: event.target.value as OfferDraft["billingPeriod"] }))} className="mt-2 w-full rounded-xl border border-[#152133]/12 bg-[#F3F5F7] p-3 font-normal outline-none focus:border-[#277E76]"><option value="monthly">{t("Mensal")}</option><option value="yearly">{t("Anual")}</option></select></label></div>
      <label className="mt-4 block text-sm font-semibold">{t("Stripe Price ID (modo de teste)")}<input aria-label={t("Stripe Price ID")} placeholder="price_..." value={draft.stripePriceId} onChange={event => setDraft(current => ({ ...current, stripePriceId: event.target.value }))} className="mt-2 w-full rounded-xl border border-[#152133]/12 bg-[#F3F5F7] p-3 font-mono text-sm font-normal outline-none focus:border-[#277E76]" /><span className="mt-2 block text-xs font-normal leading-5 text-[#617084]">{t("Sem esse identificador, a oferta continua visível, mas não pode iniciar o Checkout.")}</span></label>
      <label className="mt-4 block text-sm font-semibold">{t("Benefícios, um por linha")}<textarea aria-label={t("Benefícios da oferta")} required value={draft.benefitsText} onChange={event => setDraft(current => ({ ...current, benefitsText: event.target.value }))} className="mt-2 min-h-28 w-full rounded-xl border border-[#152133]/12 bg-[#F3F5F7] p-3 font-normal outline-none focus:border-[#277E76]" /></label>
      <label className="mt-4 block text-sm font-semibold">{t("Visibilidade")}<select aria-label={t("Visibilidade da oferta")} value={draft.status} onChange={event => setDraft(current => ({ ...current, status: event.target.value as OfferDraft["status"] }))} className="mt-2 w-full rounded-xl border border-[#152133]/12 bg-[#F3F5F7] p-3 font-normal outline-none focus:border-[#277E76]"><option value="draft">{t("Rascunho")}</option><option value="published">{t("Publicada")}</option></select></label>
      {save.error ? <p className="mt-3 text-sm font-semibold text-[#A83A32]">{save.error.message}</p> : null}
      <button disabled={save.isPending || draft.name.trim().length < 2 || draft.summary.trim().length < 10 || !draft.benefitsText.trim()} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#277E76] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"><Plus size={15} /> {save.isPending ? t("Salvando…") : t("Salvar oferta")}</button>
    </form>
    <section className="overflow-hidden rounded-[28px] border border-[#152133]/10 bg-white"><div className="border-b border-[#152133]/10 p-6"><div className="font-mono-brand text-[10px] font-bold uppercase tracking-[.13em] text-[#277E76]">{t("Ofertas desta publicação")}</div><h2 className="font-display mt-3 text-3xl font-bold tracking-[-.05em]">{t("Benefícios configurados")}</h2></div><div className="divide-y divide-[#152133]/8">{offers.isLoading ? <div className="p-6 text-sm text-[#617084]">{t("Carregando ofertas…")}</div> : offers.data?.length ? offers.data.map(offer => <article key={offer.id} className="p-5"><div className="flex items-start justify-between gap-3"><div><div className="font-semibold text-[#152133]">{offer.name}</div><div className="mt-1 text-xs font-bold uppercase tracking-wide text-[#277E76]">{offer.level === "pro" ? "Pro" : t("Membro")} · {offer.status === "published" ? t("pública") : t("rascunho")} · {offer.stripePriceId ? t("Stripe conectada") : t("sem Checkout")}</div></div><button onClick={() => edit(offer)} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-[#277E76] hover:bg-[#E6F6F1]"><Pencil size={13} /> {t("Editar")}</button></div><p className="mt-3 text-sm text-[#617084]">{offer.summary}</p><ul className="mt-3 space-y-1 text-sm text-[#617084]">{offer.benefits.map(benefit => <li key={benefit}>• {benefit}</li>)}</ul></article>) : <div className="p-6 text-sm text-[#617084]">{t("Nenhuma oferta configurada neste blog.")}</div>}</div></section>
  </section>;
}
