import { t } from "@/lib/i18n";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import { PlatformSidebar } from "@/components/PlatformSidebar";
import {
  ArrowRight,
  Building2,
  CirclePlus,
  MailCheck,
  MailWarning,
  ScrollText,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  UsersRound,
  X,
} from "lucide-react";
import { PlatformHeader } from "@/components/PlatformHeader";
import { type FormEvent, useMemo, useState } from "react";
import { toast } from "sonner";
import { useLocation } from "wouter";
import { PLAN_DEFINITIONS } from "@shared/plans";

type AccountStatus = "active" | "suspended" | "archived";
type LicensePlan = "free" | "starter" | "studio" | "enterprise";

const accountStatus = {
  active: "Ativa",
  suspended: "Suspensa",
  archived: "Arquivada",
} as const;

const licenseStatus = {
  trial: "Em avaliação",
  active: "Ativa",
  past_due: "Pagamento pendente",
  suspended: "Suspensa",
  canceled: "Cancelada",
} as const;

const slugify = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

function PlatformGate() {
  return (
    <div className="grid min-h-screen place-items-center bg-[#101827] p-5 text-white">
      <div className="max-w-md rounded-[28px] border border-white/10 bg-white/[.04] p-8">
        <div className="font-mono-brand text-[10px] uppercase tracking-[.16em] text-[#9FE7D7]">
          {t("Trama Editorial · operação SaaS")}</div>
        <h1 className="mt-3 font-display text-4xl font-bold tracking-[-.06em]">
          {t("Entre para operar a plataforma.")}</h1>
        <button
          onClick={() => startLogin("/admin")}
          className="mt-6 rounded-xl bg-[#5EE0C2] px-5 py-3 font-semibold text-[#0D1724]"
        >
          {t("Entrar no Trama")}</button>
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <article className="rounded-2xl border border-[#152133]/10 bg-white p-5">
      <div className="font-mono-brand text-[9px] uppercase tracking-[.14em] text-[#617084]">{label}</div>
      <div className="mt-3 font-display text-4xl font-bold tracking-[-.06em]">{value}</div>
    </article>
  );
}

export default function PlatformOperations() {
  const { user, loading, isAuthenticated } = useAuth({ redirectOnUnauthenticated: true });
  const [, setLocation] = useLocation();
  const utils = trpc.useUtils();
  const accounts = trpc.platform.accounts.useQuery(undefined, {
    enabled: Boolean(isAuthenticated && user?.role === "admin"),
  });
  const audit = trpc.platform.auditEvents.useQuery(undefined, {
    enabled: Boolean(isAuthenticated && user?.role === "admin"),
  });
  const emailDelivery = trpc.platform.emailDelivery.useQuery({ days: 30 }, {
    enabled: Boolean(isAuthenticated && user?.role === "admin"),
  });
  const [draft, setDraft] = useState({
    name: "",
    slug: "",
    ownerEmail: "",
    plan: "starter" as LicensePlan,
    publicationLimit: PLAN_DEFINITIONS.starter.publicationLimit,
    seatLimit: PLAN_DEFINITIONS.starter.seatLimit,
  });
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | AccountStatus>("all");
  const [planFilter, setPlanFilter] = useState<"all" | LicensePlan>("all");
  const createAccount = trpc.accounts.create.useMutation({
    onSuccess: account => {
      const delivery = account.invitationDelivery;
      if (delivery?.kind === "access_granted") {
        if (delivery.status === "sent") toast.success("Conta criada e proprietária notificada.");
        else if (delivery.status === "test_recipient_required") toast.message("Conta criada. A notificação aguarda o e-mail autorizado no modo de teste da Resend.");
        else if (delivery.status === "not_configured") toast.message("Conta criada. Configure a Resend para notificar a proprietária.");
        else if (delivery.status === "suppressed") toast.error(t("Conta criada, mas o endereço está suprimido e não recebeu o convite."));
        else toast.success(t("Conta criada e pronta para receber publicações."));
      } else if (delivery?.status === "sent") toast.success(t("Conta criada e convite enviado à proprietária."));
      else if (delivery?.status === "test_recipient_required") toast.message("Conta criada. O convite aguarda o e-mail autorizado no modo de teste da Resend.");
      else if (delivery?.status === "not_configured") toast.message("Conta criada. Configure a Resend para enviar o convite à proprietária.");
      else if (delivery?.status === "suppressed") toast.error(t("Conta criada, mas o endereço está suprimido e não recebeu o convite."));
      else toast.success(t("Conta criada e pronta para receber publicações."));
      void utils.platform.accounts.invalidate();
      setLocation(`/admin/accounts/${account.slug}`);
    },
    onError: error => toast.error(error.message),
  });

  const allAccounts = accounts.data ?? [];
  const portfolio = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("pt-BR");
    return allAccounts.filter(item => {
      const searchable = [item.account.name, item.account.slug, item.owner?.name, item.owner?.email]
        .filter(Boolean)
        .join(" ")
        .toLocaleLowerCase("pt-BR");
      return (
        (!normalized || searchable.includes(normalized)) &&
        (statusFilter === "all" || item.account.status === statusFilter) &&
        (planFilter === "all" || item.license?.plan === planFilter)
      );
    });
  }, [allAccounts, planFilter, query, statusFilter]);

  const activeAccounts = allAccounts.filter(item => item.account.status === "active").length;
  const publications = allAccounts.reduce((total, item) => total + item.publicationCount, 0);
  const seats = allAccounts.reduce((total, item) => total + item.memberCount, 0);
  const hasFilters = Boolean(query || statusFilter !== "all" || planFilter !== "all");
  const visibleOperations = (audit.data ?? []).filter(operation =>
    portfolio.some(item => item.account.slug === operation.account.slug),
  );
  const emailEventCounts = new Map((emailDelivery.data?.eventCounts ?? []).map(item => [item.eventType, item.total]));
  const deliveredEmails = emailEventCounts.get("email.delivered") ?? 0;
  const problemEmails = ["email.bounced", "email.complained", "email.failed", "email.suppressed"].reduce((total, eventType) => total + (emailEventCounts.get(eventType) ?? 0), 0);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    createAccount.mutate(draft);
  };
  const clearFilters = () => {
    setQuery("");
    setStatusFilter("all");
    setPlanFilter("all");
  };

  if (loading) return <div className="min-h-screen bg-[#F3F5F7]" />;
  if (!isAuthenticated) return <div className="min-h-screen bg-[#F3F5F7]" />;
  if (user?.role !== "admin") return <PlatformGate />;

  return (
    <div className="min-h-screen bg-[#F3F5F7] text-[#152133]"><PlatformSidebar active="Contas" />
      <div className="lg:ml-[258px]">
      <PlatformHeader title={t("Contas da plataforma")} active="Contas">
        <span className="rounded-full bg-[#E6F6F1] px-3 py-1.5 text-xs font-semibold text-[#277E76]">
          {t("Acesso administrativo")}</span>
      </PlatformHeader>

      <main className="mx-auto max-w-7xl p-5 sm:p-8">
        <section className="flex flex-col gap-5 border-b border-[#152133]/10 pb-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="font-mono-brand text-[10px] font-bold uppercase tracking-[.14em] text-[#277E76]">
              Clientes
            </div>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-[-.065em]">{t("Contas da plataforma")}</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-[#617084]">
              {t("Consulte o contrato, a proprietária, a capacidade e as publicações de cada conta antes de qualquer atendimento.")}</p>
          </div>
          <div className="grid grid-cols-1 gap-2 w-full sm:w-[390px] sm:grid-cols-3"><Metric label="Ativas" value={activeAccounts} /><Metric label={t("Publicações")} value={publications} /><Metric label="Pessoas" value={seats} /></div>
        </section>

        <section className="mt-8 rounded-[28px] border border-[#152133]/10 bg-white p-5 sm:p-6">
          <div className="flex items-center gap-2 font-mono-brand text-[10px] font-bold uppercase tracking-[.14em] text-[#277E76]"><CirclePlus size={15} /> {t("Nova conta")}</div>
          <form onSubmit={submit} className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <label className="text-sm font-semibold">{t("Nome da conta")}<input value={draft.name} onChange={event => setDraft(current => ({ ...current, name: event.target.value, slug: slugify(event.target.value) }))} required className="mt-2 w-full rounded-xl border border-[#152133]/12 bg-[#F3F5F7] px-3 py-3 font-normal outline-none focus:border-[#277E76]" /></label>
            <label className="text-sm font-semibold">{t("Endereço")}<input value={draft.slug} onChange={event => setDraft(current => ({ ...current, slug: slugify(event.target.value) }))} required className="mt-2 w-full rounded-xl border border-[#152133]/12 bg-[#F3F5F7] px-3 py-3 font-normal outline-none focus:border-[#277E76]" /></label>
            <label className="text-sm font-semibold">{t("E-mail da proprietária")}<input type="email" value={draft.ownerEmail} onChange={event => setDraft(current => ({ ...current, ownerEmail: event.target.value }))} required placeholder={t("proprietaria@cliente.com")} className="mt-2 w-full rounded-xl border border-[#152133]/12 bg-[#F3F5F7] px-3 py-3 font-normal outline-none focus:border-[#277E76]" /></label>
            <label className="text-sm font-semibold">Plano<select value={draft.plan} onChange={event => { const plan = event.target.value as LicensePlan; const definition = PLAN_DEFINITIONS[plan]; setDraft(current => ({ ...current, plan, publicationLimit: definition.publicationLimit, seatLimit: definition.seatLimit })); }} className="mt-2 w-full rounded-xl border border-[#152133]/12 bg-[#F3F5F7] px-3 py-3 font-normal outline-none focus:border-[#277E76]"><option value="free">{t("Grátis")}</option><option value="starter">Starter</option><option value="studio">Studio</option><option value="enterprise">Enterprise</option></select></label>
            <div className="flex items-end"><button disabled={createAccount.isPending} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#277E76] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"><ShieldCheck size={16} /> {t("Criar conta")}</button></div>
            <label className="text-sm font-semibold">{t("Limite de publicações")}<input type="number" min="1" value={draft.publicationLimit} onChange={event => setDraft(current => ({ ...current, publicationLimit: Number(event.target.value) }))} className="mt-2 w-full rounded-xl border border-[#152133]/12 bg-[#F3F5F7] px-3 py-3 font-normal outline-none focus:border-[#277E76]" /></label>
            <label className="text-sm font-semibold">{t("Limite de assentos")}<input type="number" min="1" value={draft.seatLimit} onChange={event => setDraft(current => ({ ...current, seatLimit: Number(event.target.value) }))} className="mt-2 w-full rounded-xl border border-[#152133]/12 bg-[#F3F5F7] px-3 py-3 font-normal outline-none focus:border-[#277E76]" /></label>
          </form>
        </section>

        <section className="mt-9">
          <div className="flex items-end justify-between"><div><div className="font-mono-brand text-[10px] uppercase tracking-[.14em] text-[#617084]">{t("Base de contas")}</div><h2 className="mt-1 font-display text-3xl font-bold tracking-[-.06em]">{t("Acompanhe cada contrato")}</h2></div><span className="text-sm text-[#617084]">{portfolio.length} de {allAccounts.length}</span></div>
          <div className="mt-5 rounded-[24px] border border-[#152133]/10 bg-white p-4 sm:p-5"><div className="flex flex-col gap-3 lg:flex-row"><label className="relative min-w-0 flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#617084]" size={17} /><input aria-label={t("Buscar contas")} value={query} onChange={event => setQuery(event.target.value)} placeholder={t("Buscar nome, endereço ou proprietária")} className="w-full rounded-xl border border-[#152133]/12 bg-[#F3F5F7] py-3 pl-10 pr-3 text-sm outline-none focus:border-[#277E76] focus:bg-white" /></label><label className="flex items-center gap-2 rounded-xl border border-[#152133]/12 bg-[#F3F5F7] px-3"><SlidersHorizontal size={15} className="text-[#617084]" /><select aria-label={t("Filtrar por status")} value={statusFilter} onChange={event => setStatusFilter(event.target.value as "all" | AccountStatus)} className="min-w-0 bg-transparent py-3 text-sm outline-none"><option value="all">{t("Todos os status")}</option><option value="active">Ativas</option><option value="suspended">Suspensas</option><option value="archived">Arquivadas</option></select></label><label className="rounded-xl border border-[#152133]/12 bg-[#F3F5F7] px-3"><select aria-label={t("Filtrar por plano")} value={planFilter} onChange={event => setPlanFilter(event.target.value as "all" | LicensePlan)} className="min-w-0 bg-transparent py-3 text-sm outline-none"><option value="all">{t("Todos os planos")}</option><option value="free">{t("Grátis")}</option><option value="starter">Starter</option><option value="studio">Studio</option><option value="enterprise">Enterprise</option></select></label>{hasFilters ? <button onClick={clearFilters} className="inline-flex items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-semibold text-[#617084] hover:bg-[#F3F5F7]"><X size={16} /> Limpar</button> : null}</div></div>
          <div className="mt-5 overflow-hidden rounded-[24px] border border-[#152133]/10 bg-white">
            {accounts.isLoading ? (
              <div className="h-56 animate-pulse bg-white" />
            ) : portfolio.length ? (
              <div className="divide-y divide-[#152133]/8">
                {portfolio.map(({ account, license, owner, publicationCount, memberCount }) => (
                  <article key={account.id} className="grid gap-4 p-5 transition hover:bg-[#F8FAFA] md:grid-cols-[1.35fr_.8fr_.65fr_.65fr_auto] md:items-center">
                    <div><div className="flex items-center gap-2"><h3 className="font-display text-2xl font-bold tracking-[-.05em]">{account.name}</h3><span className={`rounded-full px-2.5 py-1 font-mono-brand text-[9px] font-bold uppercase tracking-[.1em] ${account.status === "active" ? "bg-[#E6F6F1] text-[#277E76]" : "bg-[#FFF1D7] text-[#9A6318]"}`}>{accountStatus[account.status as AccountStatus]}</span></div><p className="mt-1 text-sm text-[#617084]">/{account.slug} · {owner?.name || owner?.email || "Sem proprietária"}</p></div>
                    <div><div className="font-mono-brand text-[9px] uppercase tracking-[.13em] text-[#8A9AA4]">{t("Licença")}</div><div className="mt-1 text-sm font-semibold">{license ? `${license.plan} · ${licenseStatus[license.status]}` : "Não configurada"}</div></div>
                    <div><div className="font-mono-brand text-[9px] uppercase tracking-[.13em] text-[#8A9AA4]">{t("Publicações")}</div><div className="mt-1 text-sm font-semibold">{publicationCount}{license ? ` / ${license.publicationLimit}` : ""}</div></div>
                    <div><div className="font-mono-brand text-[9px] uppercase tracking-[.13em] text-[#8A9AA4]">Pessoas</div><div className="mt-1 flex items-center gap-1 text-sm font-semibold"><UsersRound size={14} /> {memberCount}</div></div>
                    <button onClick={() => setLocation(`/admin/accounts/${account.slug}`)} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#152133] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#277E76]">{t("Ver detalhes")}<ArrowRight size={15} /></button>
                  </article>
                ))}
              </div>
            ) : (
              <div className="p-8 text-sm text-[#617084]">{hasFilters ? "Nenhuma conta corresponde aos filtros atuais." : "Nenhuma conta foi provisionada."}</div>
            )}
          </div>
        </section>

        <section className="mt-9 rounded-[30px] border border-[#152133]/10 bg-white p-6 sm:p-8"><div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><div className="flex items-center gap-2 font-mono-brand text-[10px] font-bold uppercase tracking-[.14em] text-[#277E76]"><MailCheck size={15} /> {t("Resend")}</div><h2 className="mt-3 font-display text-3xl font-bold tracking-[-.06em]">{t("Saúde dos e-mails")}</h2><p className="mt-2 text-sm text-[#617084]">{t("Eventos assinados recebidos nos últimos 30 dias.")}</p></div></div><div className="mt-6 grid gap-3 sm:grid-cols-3"><Metric label={t("Entregues")} value={deliveredEmails} /><Metric label={t("Com problema")} value={problemEmails} /><Metric label={t("Supressões ativas")} value={emailDelivery.data?.activeSuppressionTotal ?? 0} /></div><div className="mt-6 divide-y divide-[#152133]/8">{emailDelivery.isLoading ? <div className="h-28 animate-pulse rounded-xl bg-[#F3F5F7]" /> : emailDelivery.data?.events.length ? emailDelivery.data.events.slice(0, 12).map(event => <article key={event.id} className="grid gap-3 py-4 sm:grid-cols-[1fr_auto] sm:items-center"><div><div className="flex items-center gap-2 text-sm font-semibold">{event.eventType.includes("bounced") || event.eventType.includes("failed") || event.eventType.includes("complained") || event.eventType.includes("suppressed") ? <MailWarning size={15} className="text-[#A43622]" /> : <MailCheck size={15} className="text-[#277E76]" />}{event.eventType}</div><div className="mt-1 text-xs text-[#617084]">{event.recipientEmail || t("Destinatário não informado")}{event.category ? ` · ${event.category}` : ""}{event.detail ? ` · ${event.detail}` : ""}</div></div><time className="text-xs text-[#617084]">{new Date(event.occurredAt).toLocaleString()}</time></article>) : <p className="py-5 text-sm text-[#617084]">{t("Nenhum evento da Resend foi recebido ainda.")}</p>}</div></section>

        <section className="mt-9 rounded-[30px] border border-[#152133]/10 bg-white p-6 sm:p-8"><div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"><div><div className="flex items-center gap-2 font-mono-brand text-[10px] font-bold uppercase tracking-[.14em] text-[#277E76]"><ScrollText size={15} /> {t("Linha do tempo")}</div><h2 className="mt-3 font-display text-3xl font-bold tracking-[-.06em]">{t("Operações recentes")}</h2></div><span className="font-mono-brand text-[10px] uppercase tracking-[.12em] text-[#617084]">{visibleOperations.length} {t("evento(s)")}</span></div><div className="mt-6 divide-y divide-[#152133]/8">{audit.isLoading ? <div className="h-28 animate-pulse rounded-xl bg-[#F3F5F7]" /> : visibleOperations.length ? visibleOperations.map(({ event, account, actor }) => <article key={event.id} className="grid gap-3 py-4 sm:grid-cols-[1fr_auto] sm:items-center"><div><div className="text-sm font-semibold">{event.summary}</div><div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#617084]"><button onClick={() => setLocation(`/admin/accounts/${account.slug}`)} className="font-semibold text-[#277E76] hover:underline">{account.name}</button><span>·</span><span>{actor.name || actor.email || "Operação do Trama"}</span><span>·</span><span>{event.action}</span></div></div><time className="text-xs text-[#617084]">{new Date(event.createdAt).toLocaleString("pt-BR")}</time></article>) : <p className="py-5 text-sm text-[#617084]">{hasFilters ? "Nenhum evento corresponde às contas filtradas." : "Ainda não há eventos registrados para as contas da plataforma."}</p>}</div></section>
      </main></div>
    </div>
  );
}
