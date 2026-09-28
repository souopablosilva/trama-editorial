import { t } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { AccountShell, useAccountWorkspace } from "@/components/AccountShell";
import { ArrowRight, Check, CirclePlus, ExternalLink, FolderKanban, PenLine, ShieldCheck } from "lucide-react";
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

const onboardingSteps = [
  { title: "Crie a publicação", detail: "Nome, endereço e descrição. Leva um minuto." },
  { title: "Personalize no painel", detail: "Identidade, navegação e tema do seu blog." },
  { title: "Publique o primeiro conteúdo", detail: "Editor completo com agenda e revisão." },
];

function OnboardingSteps() {
  return (
    <section className="mt-6 grid gap-3 sm:grid-cols-3">
      {onboardingSteps.map((step, index) => (
        <article key={step.title} className="rounded-2xl border border-[#152133]/10 bg-white p-5">
          <span className="grid size-9 place-items-center rounded-xl bg-[#E6F6F1] font-display text-lg font-bold text-[#277E76]">{index + 1}</span>
          <h3 className="mt-4 font-display text-xl font-bold tracking-[-.04em]">{step.title}</h3>
          <p className="mt-1 text-sm leading-6 text-[#617084]">{step.detail}</p>
        </article>
      ))}
    </section>
  );
}

function AccountOverviewContent() {
  const { bundle, canManage } = useAccountWorkspace();
  const utils = trpc.useUtils();
  const [, setLocation] = useLocation();
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const create = trpc.publications.create.useMutation({
    onSuccess: publication => {
      toast.success(t("Publicação criada no portfólio da conta."));
      void utils.accounts.getBySlug.invalidate({ accountSlug: bundle.account.slug });
      setDraft(emptyDraft);
      setLocation(`/${bundle.account.slug}/${publication.slug}/admin`);
    },
    onError: error => toast.error(error.message),
  });

  const { account, publications, license } = bundle;
  const publicationLimit = license?.publicationLimit ?? null;
  const publicationLimitReached = publicationLimit !== null && publications.length >= publicationLimit;
  const canCreate = canManage && !publicationLimitReached;
  const onboarding = publications.length === 0;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (canCreate) create.mutate({ accountSlug: account.slug, publication: draft });
  };

  return (
    <>
      <section className="rounded-[30px] bg-[#152133] p-7 text-white sm:p-9">
        <div className="grid gap-6 md:grid-cols-[1fr_auto]">
          <div>
            <div className="font-mono-brand text-[10px] uppercase tracking-[.16em] text-[#9FE7D7]">{onboarding ? t("Conta criada") : t("Portfólio de cliente")}</div>
            <h2 className="mt-3 font-display text-5xl font-bold leading-[.9] tracking-[-.075em]">{account.name}</h2>
            <p className="mt-5 max-w-2xl leading-7 text-[#C1CDD4]">
              {onboarding
                ? "Sua conta está pronta. Uma publicação é o seu blog próprio — com identidade, acervo, audiência e agenda independentes. Comece criando a primeira."
                : t("Este é o ponto de administração da conta. Cada publicação abaixo mantém seu próprio acervo, público, agenda e identidade.")}
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[.05] p-4 text-sm">
            <div className="font-mono-brand text-[9px] uppercase tracking-[.14em] text-[#9FE7D7]">{t("Capacidade")}</div>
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

      {onboarding && canManage ? <OnboardingSteps /> : null}

      {publications.length ? (
        <section className="mt-9">
          <div className="font-mono-brand text-[10px] uppercase tracking-[.14em] text-[#617084]">{t("Publicações")}</div>
          <h2 className="mt-1 font-display text-3xl font-bold tracking-[-.06em]">{t("Escolha um contexto editorial")}</h2>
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
      ) : null}

      {canManage ? (
        <section className="mt-10 rounded-[30px] border border-[#152133]/10 bg-white p-6 sm:p-8">
          <div className="grid gap-7 lg:grid-cols-[.75fr_1.25fr]">
            <div>
              <div className="flex items-center gap-2 font-mono-brand text-[10px] font-bold uppercase tracking-[.14em] text-[#277E76]">
                <CirclePlus size={15} /> {onboarding ? t("Primeira publicação") : t("Nova publicação")}</div>
              <h2 className="mt-4 font-display text-4xl font-bold leading-[.92] tracking-[-.07em]">
                {onboarding ? "Crie sua primeira publicação." : t("Expandir o portfólio sem misturar os contextos.")}
              </h2>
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
              <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
                <span className="inline-flex items-center gap-2 text-xs text-[#617084]"><ShieldCheck size={14} /> {t("Será criada no portfólio desta conta.")}</span>
                <button disabled={!canCreate || create.isPending} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#277E76] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">
                  {onboarding ? <PenLine size={16} /> : <Check size={16} />} {publicationLimitReached ? "Limite atingido" : onboarding ? "Criar minha publicação" : "Criar publicação"}
                </button>
              </div>
            </form>
          </div>
        </section>
      ) : onboarding ? (
        <section className="mt-10 rounded-[30px] border border-[#152133]/10 bg-white p-6 sm:p-8">
          <p className="text-sm leading-6 text-[#617084]">Esta conta ainda não tem publicações. Quem administra a conta pode criar a primeira a partir desta página.</p>
        </section>
      ) : null}
    </>
  );
}

export default function AccountOverviewPage({ accountSlug }: { accountSlug: string }) {
  return (
    <AccountShell accountSlug={accountSlug} active={t("Visão geral")} eyebrow={t("Conta")} title={t("Visão geral")}>
      <AccountOverviewContent />
    </AccountShell>
  );
}
