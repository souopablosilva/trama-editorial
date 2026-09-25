import { t } from "@/lib/i18n";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import { AccountGovernance } from "@/components/AccountGovernance";
import { AccountClosurePanel, AccountClosurePending } from "@/components/AccountClosurePanel";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CirclePlus,
  ExternalLink,
  FolderKanban,
  ShieldCheck,
} from "lucide-react";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import { useLocation } from "wouter";

type Draft = { name: string; slug: string; description: string };

const emptyDraft: Draft = { name: "", slug: "", description: "" };
const slugify = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

function AccountUnavailable({
  accountName,
  accountStatus,
  licenseStatus,
  blockedByLicense,
  onBack,
}: {
  accountName: string;
  accountStatus: "active" | "suspended" | "archived";
  licenseStatus?: "trial" | "active" | "past_due" | "suspended" | "canceled";
  blockedByLicense: boolean;
  onBack: () => void;
}) {
  const licenseLabel = licenseStatus === "canceled" ? "cancelada" : "suspensa";
  const accountLabel = accountStatus === "suspended" ? "suspensa" : "arquivada";

  return (
    <div className="min-h-screen bg-[#F3F5F7] text-[#152133]">
      <header className="border-b border-[#152133]/10 bg-white">
        <div className="mx-auto flex h-[78px] max-w-7xl items-center justify-between px-5 sm:px-8">
          <button onClick={onBack} className="inline-flex items-center gap-2 text-sm font-semibold text-[#425057]">
            <ArrowLeft size={16} /> {t("Voltar ao Trama")}</button>
          <span className="rounded-full bg-[#FFF1D7] px-3 py-1.5 font-mono-brand text-[9px] font-bold uppercase tracking-[.12em] text-[#9A6318]">
            {blockedByLicense ? `Licença ${licenseLabel}` : `Conta ${accountLabel}`}
          </span>
        </div>
      </header>
      <main className="mx-auto grid min-h-[calc(100vh-78px)] max-w-3xl place-items-center p-5">
        <section className="w-full rounded-[30px] border border-[#152133]/10 bg-white p-8 sm:p-12">
          <div className="font-mono-brand text-[10px] uppercase tracking-[.16em] text-[#9A6318]">{t("Operação pausada")}</div>
          <h1 className="mt-4 font-display text-5xl font-bold leading-[.9] tracking-[-.075em]">
            {t("Este portfólio não está disponível para operação.")}</h1>
          <p className="mt-6 max-w-xl leading-7 text-[#617084]">
            {blockedByLicense ? (
              <>
                {t("A licença da conta")}<strong>{accountName}</strong> {t("está")}{licenseLabel}{t(". Publicações e gestão de equipe permanecem protegidas até que a operação do Trama restaure a licença.")}</>
            ) : (
              <>
                {t("A conta")}<strong>{accountName}</strong> {t("está")}{accountLabel}{t(". Publicações e gestão de equipe permanecem protegidas até que a operação do Trama restaure o status da conta.")}</>
            )}
          </p>
          <button onClick={onBack} className="mt-8 rounded-xl bg-[#152133] px-5 py-3 text-sm font-semibold text-white">
            {t("Voltar ao Trama")}</button>
        </section>
      </main>
    </div>
  );
}

export default function AccountWorkspace({ accountSlug }: { accountSlug: string }) {
  const { user, loading, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const utils = trpc.useUtils();
  const portfolio = trpc.accounts.getBySlug.useQuery(
    { accountSlug },
    { enabled: Boolean(accountSlug && isAuthenticated) },
  );
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const create = trpc.publications.create.useMutation({
    onSuccess: publication => {
      toast.success(t("Publicação criada no portfólio da conta."));
      void utils.accounts.getBySlug.invalidate({ accountSlug });
      setDraft(emptyDraft);
      setLocation(`/${accountSlug}/${publication.slug}/admin`);
    },
    onError: error => toast.error(error.message),
  });

  if (loading || portfolio.isLoading) return <div className="min-h-screen bg-[#F3F5F7]" />;

  if (!isAuthenticated) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#101827] p-5 text-white">
        <div className="max-w-md rounded-[28px] border border-white/10 bg-white/[.04] p-8">
          <div className="font-mono-brand text-[10px] uppercase tracking-[.16em] text-[#9FE7D7]">{t("Trama Editorial · conta")}</div>
          <h1 className="mt-3 font-display text-4xl font-bold tracking-[-.06em]">{t("Entre para abrir este portfólio.")}</h1>
          <button onClick={() => startLogin(`/${accountSlug}`)} className="mt-6 rounded-xl bg-[#5EE0C2] px-5 py-3 font-semibold text-[#0D1724]">
            {t("Entrar no Trama")}</button>
        </div>
      </div>
    );
  }

  if (!portfolio.data) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#F3F5F7] p-5">
        <div className="rounded-[28px] bg-white p-8 text-center">
          <h1 className="font-display text-3xl font-bold">{t("Conta não encontrada")}</h1>
          <button onClick={() => setLocation("/")} className="mt-6 rounded-xl bg-[#152133] px-5 py-3 text-sm font-semibold text-white">
            {t("Voltar ao Trama")}</button>
        </div>
      </div>
    );
  }

  const { account, publications, role, license, members, auditEvents, isOperational, operationalBlock } = portfolio.data;
  const canManage = user?.role === "admin" || role === "owner" || role === "admin";
  const publicationLimit = license?.publicationLimit ?? null;
  const publicationLimitReached = publicationLimit !== null && publications.length >= publicationLimit;
  const canCreate = canManage && !publicationLimitReached;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (canCreate) create.mutate({ accountSlug, publication: draft });
  };

  if (account.deletionScheduledFor && role === "owner") return <AccountClosurePending account={account} />;

  if (!isOperational) {
    return (
      <AccountUnavailable
        accountName={account.name}
        accountStatus={account.status}
        licenseStatus={license?.status}
        blockedByLicense={operationalBlock === "license_status"}
        onBack={() => setLocation("/")}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F3F5F7] text-[#152133]">
      <header className="border-b border-[#152133]/10 bg-white">
        <div className="mx-auto flex h-[78px] max-w-7xl items-center justify-between px-5 sm:px-8">
          <button onClick={() => setLocation("/")} className="inline-flex items-center gap-2 text-sm font-semibold text-[#425057]">
            <ArrowLeft size={16} /> {t("Trama Editorial")}</button>
          <div className="flex items-center gap-2"><span className="rounded-full bg-[#FFF1D7] px-3 py-1.5 font-mono-brand text-[9px] font-bold uppercase tracking-[.12em] text-[#9A6318]">{license?.plan === "free" ? t("Plano Grátis") : license?.plan}</span><span className="rounded-full bg-[#E6F6F1] px-3 py-1.5 font-mono-brand text-[9px] font-bold uppercase tracking-[.12em] text-[#277E76]">
            {t("Conta ·")}{role || "plataforma"}
          </span></div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl p-5 sm:p-8">
        <section className="rounded-[30px] bg-[#152133] p-7 text-white sm:p-9">
          <div className="grid gap-6 md:grid-cols-[1fr_auto]">
            <div>
              <div className="font-mono-brand text-[10px] uppercase tracking-[.16em] text-[#9FE7D7]">{t("Portfólio de cliente")}</div>
              <h1 className="mt-3 font-display text-5xl font-bold leading-[.9] tracking-[-.075em]">{account.name}</h1>
              <p className="mt-5 max-w-2xl leading-7 text-[#C1CDD4]">
                {t("Este é o ponto de administração da conta. Cada publicação abaixo mantém seu próprio acervo, público, agenda e identidade.")}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[.05] p-4 text-sm">
              <div className="font-mono-brand text-[9px] uppercase tracking-[.14em] text-[#9FE7D7]">Capacidade</div>
              <div className="mt-2 font-display text-4xl font-bold">
                {publications.length}{publicationLimit !== null ? ` / ${publicationLimit}` : ""}
              </div>
              <div className="text-[#B9C5CF]">
                {publicationLimitReached
                  ? "limite de publicações atingido"
                  : publications.length === 1
                    ? "publicação"
                    : "publicações"}
              </div>
            </div>
          </div>
        </section>

        <section className="mt-9">
          <div className="flex items-end justify-between">
            <div>
              <div className="font-mono-brand text-[10px] uppercase tracking-[.14em] text-[#617084]">{t("Publicações")}</div>
              <h2 className="mt-1 font-display text-3xl font-bold tracking-[-.06em]">{publications.length ? t("Escolha um contexto editorial") : t("Crie sua primeira publicação")}</h2>
            </div>
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {publications.map((publication, index) => (
              <article key={publication.id} className="rounded-[26px] border border-[#152133]/10 bg-white p-6">
                <div className="flex items-start justify-between">
                  <span className="grid size-11 place-items-center rounded-xl bg-[#E6F6F1] text-[#277E76]"><FolderKanban size={20} /></span>
                  <span className="font-mono-brand text-[10px] text-[#8A9AA4]">0{index + 1}</span>
                </div>
                <h3 className="mt-6 font-display text-3xl font-bold tracking-[-.06em]">{publication.name}</h3>
                <p className="mt-2 min-h-12 text-sm leading-6 text-[#617084]">{publication.description}</p>
                <div className="mt-6 flex gap-2">
                  <button onClick={() => setLocation(`/${account.slug}/${publication.slug}/admin`)} className="inline-flex items-center gap-2 rounded-xl bg-[#152133] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#277E76]">
                    Administrar <ArrowRight size={15} />
                  </button>
                  <button onClick={() => setLocation(`/${account.slug}/${publication.slug}`)} aria-label={`Abrir ${publication.name}`} className="rounded-xl border border-[#152133]/12 px-3 py-2.5 transition hover:bg-[#F3F5F7]">
                    <ExternalLink size={16} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        {canManage ? (
          <section className="mt-10 rounded-[30px] border border-[#152133]/10 bg-white p-6 sm:p-8">
            <div className="grid gap-7 lg:grid-cols-[.75fr_1.25fr]">
              <div>
                <div className="flex items-center gap-2 font-mono-brand text-[10px] font-bold uppercase tracking-[.14em] text-[#277E76]">
                  <CirclePlus size={15} /> {t("Nova publicação")}</div>
                <h2 className="mt-4 font-display text-4xl font-bold leading-[.92] tracking-[-.07em]">{t("Expandir o portfólio sem misturar os contextos.")}</h2>
                <p className="mt-4 leading-7 text-[#617084]">
                  {publicationLimitReached
                    ? `A licença atual permite até ${publicationLimit} publicação(ões). Ajuste o plano ou o limite na operação do Trama para expandir este portfólio.`
                    : "A publicação receberá identidade, navegação, acervo e controles próprios desde sua criação."}
                </p>
              </div>
              <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
                <fieldset disabled={!canCreate || create.isPending} className="contents disabled:opacity-55">
                  <label className="text-sm font-semibold">
                    Nome
                    <input value={draft.name} onChange={event => setDraft(current => ({ ...current, name: event.target.value, slug: slugify(event.target.value) }))} required className="mt-2 w-full rounded-xl border border-[#152133]/12 bg-[#F3F5F7] px-3 py-3 font-normal outline-none focus:border-[#277E76] focus:bg-white" />
                  </label>
                  <label className="text-sm font-semibold">
                    {t("Endereço")}<input value={draft.slug} onChange={event => setDraft(current => ({ ...current, slug: slugify(event.target.value) }))} required className="mt-2 w-full rounded-xl border border-[#152133]/12 bg-[#F3F5F7] px-3 py-3 font-normal outline-none focus:border-[#277E76] focus:bg-white" />
                  </label>
                  <label className="text-sm font-semibold sm:col-span-2">
                    {t("Descrição")}<textarea value={draft.description} onChange={event => setDraft(current => ({ ...current, description: event.target.value }))} required className="mt-2 min-h-24 w-full rounded-xl border border-[#152133]/12 bg-[#F3F5F7] p-3 font-normal outline-none focus:border-[#277E76] focus:bg-white" />
                  </label>
                </fieldset>
                <div className="flex items-center justify-between sm:col-span-2">
                  <span className="inline-flex items-center gap-2 text-xs text-[#617084]"><ShieldCheck size={14} /> {t("Será criada no portfólio desta conta.")}</span>
                  <button disabled={!canCreate || create.isPending} className="inline-flex items-center gap-2 rounded-xl bg-[#277E76] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">
                    <Check size={16} /> {publicationLimitReached ? "Limite atingido" : "Criar publicação"}
                  </button>
                </div>
              </form>
            </div>
          </section>
        ) : null}

        <AccountGovernance
          accountSlug={accountSlug}
          license={license}
          members={members ?? []}
          auditEvents={auditEvents ?? []}
          canManageMembers={canManage}
          canManageLicense={user?.role === "admin"}
        />
        {role === "owner" && account.slug !== "trama-inicial" ? <AccountClosurePanel account={account} /> : null}
      </main>
    </div>
  );
}
