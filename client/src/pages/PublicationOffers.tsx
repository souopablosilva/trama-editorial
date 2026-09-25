import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { t } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { ArrowLeft, Check, CreditCard, Sparkles } from "lucide-react";
import { useLocation, useRoute } from "wouter";

export default function PublicationOffers() {
  const [, params] = useRoute("/:accountSlug/:publicationSlug/pro");
  const [, setLocation] = useLocation();
  const accountSlug = params?.accountSlug ?? "";
  const publicationSlug = params?.publicationSlug ?? "";
  const { isAuthenticated } = useAuth();
  const publication = trpc.publications.getBySlug.useQuery({ slug: publicationSlug }, { enabled: Boolean(publicationSlug) });
  const offers = trpc.publications.accessOffers.useQuery({ publicationSlug }, { enabled: Boolean(publicationSlug) });
  const billing = trpc.publications.billingStatus.useQuery();
  const subscription = trpc.publications.readerSubscription.useQuery({ publicationSlug }, { enabled: Boolean(publicationSlug && isAuthenticated), retry: false });
  const checkout = trpc.publications.createCheckoutSession.useMutation({ onSuccess: result => window.location.assign(result.url) });
  const portal = trpc.publications.createBillingPortalSession.useMutation({ onSuccess: result => window.location.assign(result.url) });
  const returnPath = `${window.location.pathname}${window.location.search}`;
  const activeSubscription = subscription.data && ["active", "trialing", "past_due"].includes(subscription.data.status);

  const subscribe = (offerId: number) => {
    if (!isAuthenticated) return startLogin(returnPath);
    checkout.mutate({ publicationSlug, offerId, returnPath });
  };
  const manage = () => portal.mutate({ publicationSlug, returnPath });

  return <main className="min-h-screen bg-[#FFF9ED] px-5 py-8 text-[#172126] sm:px-8"><div className="mx-auto max-w-5xl"><button onClick={() => setLocation(`/${accountSlug}/${publicationSlug}`)} className="inline-flex items-center gap-2 text-sm font-semibold text-[#006D77]"><ArrowLeft size={16} /> {t("Voltar à publicação")}</button><section className="mt-6 rounded-[32px] bg-[#172126] p-7 text-white sm:p-10"><div className="flex items-start gap-4"><span className="grid size-11 place-items-center rounded-2xl bg-[#D7F052] text-[#172126]"><Sparkles size={21} /></span><div><div className="font-mono-brand text-[10px] uppercase tracking-[.14em] text-[#D7F052]">{t("Acesso da publicação")}</div><h1 className="font-display mt-3 text-4xl font-bold tracking-[-.06em]">{t("Aprofunde sua leitura em")} {publication.data?.name ?? t("esta publicação")}.</h1><p className="mt-4 max-w-2xl leading-7 text-[#C9DDDA]">{t("Escolha uma oferta desta publicação. O pagamento e a gestão da assinatura acontecem em uma página segura da Stripe.")}</p>{billing.data?.mode === "test" ? <span className="mt-4 inline-flex rounded-full bg-[#FFF0B5] px-3 py-1 text-xs font-bold text-[#624500]">{t("Modo de teste")}</span> : null}</div></div></section>
    {(checkout.error || portal.error) ? <p className="mt-5 rounded-2xl border border-[#A83A32]/20 bg-[#FCE8E7] p-4 text-sm font-semibold text-[#A83A32]">{(checkout.error ?? portal.error)?.message}</p> : null}
    <section className="mt-6 grid gap-5 md:grid-cols-2">{offers.isLoading ? <p className="rounded-3xl border border-[#172126]/10 bg-white p-6 text-sm text-[#68767B]">{t("Carregando benefícios…")}</p> : offers.data?.length ? offers.data.map(offer => <article key={offer.id} className="rounded-[28px] border border-[#172126]/10 bg-white p-6 shadow-sm"><div className="flex items-start justify-between gap-3"><div><div className="font-mono-brand text-[10px] uppercase tracking-[.14em] text-[#006D77]">{offer.level === "pro" ? "Pro" : t("Membro")}</div><h2 className="font-display mt-2 text-3xl font-bold">{offer.name}</h2></div>{offer.priceLabel && <span className="rounded-full bg-[#FFF0B5] px-3 py-1 text-xs font-bold text-[#624500]">{offer.priceLabel}</span>}</div><p className="mt-4 leading-7 text-[#536168]">{offer.summary}</p><ul className="mt-5 space-y-3 text-sm text-[#536168]">{offer.benefits.map(benefit => <li key={benefit} className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-[#006D77]" />{benefit}</li>)}</ul>{activeSubscription ? <button onClick={manage} disabled={portal.isPending} className="mt-7 inline-flex items-center gap-2 rounded-xl bg-[#006D77] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"><CreditCard size={15} /> {portal.isPending ? t("Abrindo portal…") : t("Gerenciar assinatura")}</button> : <button onClick={() => subscribe(offer.id)} disabled={checkout.isPending || !offer.stripePriceId || !billing.data?.checkoutConfigured} className="mt-7 inline-flex items-center gap-2 rounded-xl bg-[#006D77] px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-45"><CreditCard size={15} /> {checkout.isPending ? t("Abrindo Checkout…") : !offer.stripePriceId || !billing.data?.checkoutConfigured ? t("Checkout indisponível") : isAuthenticated ? t("Assinar") : t("Entrar para assinar")}</button>}</article>) : <div className="rounded-[28px] border border-dashed border-[#172126]/15 bg-white p-7 text-sm leading-6 text-[#68767B]">{t("Esta publicação ainda não disponibilizou uma oferta pública.")}</div>}</section></div></main>;
}
