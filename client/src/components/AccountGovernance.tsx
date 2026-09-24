import { t } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { BadgeDollarSign, Check, ScrollText, UsersRound } from "lucide-react";
import { type FormEvent } from "react";
import { toast } from "sonner";

type License = {
  plan: "free" | "starter" | "studio" | "enterprise";
  status: "trial" | "active" | "past_due" | "suspended" | "canceled";
  publicationLimit: number;
  seatLimit: number;
  currentPeriodEndsAt?: Date | string | null;
} | null | undefined;

type Member = {
  member: { id: number; role: "owner" | "admin" | "member" };
  user: { id: number; name: string | null; email: string | null };
};

type AuditEvent = {
  event: { id: number; action: string; summary: string; createdAt: Date | string };
  actor: { id: number; name: string | null; email: string | null };
};

export function AccountGovernance({
  accountSlug,
  license,
  members,
  auditEvents,
  canManageMembers,
  canManageLicense,
}: {
  accountSlug: string;
  license: License;
  members: Member[];
  auditEvents: AuditEvent[];
  canManageMembers: boolean;
  canManageLicense: boolean;
}) {
  const utils = trpc.useUtils();
  const updateLicense = trpc.accounts.updateLicense.useMutation({
    onSuccess: () => {
      toast.success(t("Licença atualizada."));
      void utils.accounts.getBySlug.invalidate({ accountSlug });
    },
    onError: error => toast.error(error.message),
  });
  const assignMember = trpc.accounts.assignMemberRole.useMutation({
    onSuccess: () => {
      toast.success(t("Equipe atualizada."));
      void utils.accounts.getBySlug.invalidate({ accountSlug });
    },
    onError: error => toast.error(error.message),
  });

  const seatLimit = license?.seatLimit ?? null;
  const seatLimitReached = seatLimit !== null && members.length >= seatLimit;
  const saveLicense = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    updateLicense.mutate({
      accountSlug,
      license: {
        plan: data.get("plan") as "free" | "starter" | "studio" | "enterprise",
        status: data.get("status") as "trial" | "active" | "past_due" | "suspended" | "canceled",
        publicationLimit: Number(data.get("publicationLimit")),
        seatLimit: Number(data.get("seatLimit")),
        currentPeriodEndsAt: null,
      },
    });
  };
  const saveMember = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (seatLimitReached) return;
    const data = new FormData(event.currentTarget);
    assignMember.mutate({
      accountSlug,
      email: String(data.get("email") ?? ""),
      role: data.get("role") as "owner" | "admin" | "member",
    });
  };

  if (!canManageMembers && !canManageLicense) return null;

  return (
    <section className="mt-10 grid gap-6 xl:grid-cols-2">
      <article className="rounded-[28px] border border-[#152133]/10 bg-white p-6">
        <div className="flex items-center gap-2 font-mono-brand text-[10px] font-bold uppercase tracking-[.14em] text-[#277E76]">
          <BadgeDollarSign size={16} /> {t("Licença da conta")}</div>
        <h2 className="mt-3 font-display text-3xl font-bold tracking-[-.06em]">{t("Capacidade sob controle.")}</h2>
        <p className="mt-2 text-sm leading-6 text-[#617084]">{t("Plano e limites pertencem à conta, nunca a uma publicação isolada.")}</p>
        {license ? (
          <form onSubmit={saveLicense} className="mt-5 grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-semibold">
              Plano
              <select name="plan" defaultValue={license.plan} disabled={!canManageLicense} className="mt-2 w-full rounded-xl border border-[#152133]/12 bg-[#F3F5F7] px-3 py-3 font-normal outline-none focus:border-[#277E76] disabled:opacity-60">
                <option value="free">{t("Grátis")}</option>
                <option value="starter">Starter</option>
                <option value="studio">Studio</option>
                <option value="enterprise">Enterprise</option>
              </select>
            </label>
            <label className="text-sm font-semibold">
              Estado
              <select name="status" defaultValue={license.status} disabled={!canManageLicense} className="mt-2 w-full rounded-xl border border-[#152133]/12 bg-[#F3F5F7] px-3 py-3 font-normal outline-none focus:border-[#277E76] disabled:opacity-60">
                <option value="trial">{t("Em avaliação")}</option>
                <option value="active">Ativa</option>
                <option value="past_due">{t("Pagamento pendente")}</option>
                <option value="suspended">Suspensa</option>
                <option value="canceled">Cancelada</option>
              </select>
            </label>
            <label className="text-sm font-semibold">
              {t("Limite de publicações")}<input name="publicationLimit" type="number" min="1" defaultValue={license.publicationLimit} disabled={!canManageLicense} className="mt-2 w-full rounded-xl border border-[#152133]/12 bg-[#F3F5F7] px-3 py-3 font-normal outline-none focus:border-[#277E76] disabled:opacity-60" />
            </label>
            <label className="text-sm font-semibold">
              {t("Limite de assentos")}<input name="seatLimit" type="number" min="1" defaultValue={license.seatLimit} disabled={!canManageLicense} className="mt-2 w-full rounded-xl border border-[#152133]/12 bg-[#F3F5F7] px-3 py-3 font-normal outline-none focus:border-[#277E76] disabled:opacity-60" />
            </label>
            {canManageLicense ? (
              <button disabled={updateLicense.isPending} className="sm:col-span-2 inline-flex items-center justify-center gap-2 rounded-xl bg-[#152133] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">
                <Check size={16} /> {t("Salvar licença")}</button>
            ) : (
              <p className="sm:col-span-2 text-xs leading-5 text-[#617084]">{t("Somente a operação do Trama altera plano, estado e limites.")}</p>
            )}
          </form>
        ) : (
          <p className="mt-5 text-sm text-[#617084]">{t("Esta conta ainda não tem licença configurada.")}</p>
        )}
      </article>

      <article className="rounded-[28px] border border-[#152133]/10 bg-white p-6">
        <div className="flex items-center gap-2 font-mono-brand text-[10px] font-bold uppercase tracking-[.14em] text-[#277E76]">
          <UsersRound size={16} /> {t("Pessoas da conta")}</div>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-3xl font-bold tracking-[-.06em]">{t("Equipe que opera o portfólio.")}</h2>
            <p className="mt-1 text-sm text-[#617084]">{t("Pessoas com acesso às publicações independentes desta conta.")}</p>
          </div>
          <span className="font-mono-brand text-[10px] uppercase tracking-[.12em] text-[#617084]">
            {members.length}{seatLimit !== null ? ` / ${seatLimit}` : ""} {t("assento(s)")}</span>
        </div>
        <div className="mt-5 space-y-2">
          {members.map(({ member, user }) => (
            <div key={member.id} className="flex items-center justify-between gap-3 rounded-xl bg-[#F3F5F7] px-3 py-3">
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold">{user.name || user.email || "Pessoa sem identificação"}</div>
                <div className="truncate text-xs text-[#617084]">{user.email}</div>
              </div>
              <span className="rounded-full bg-white px-2.5 py-1 font-mono-brand text-[9px] font-bold uppercase tracking-[.1em] text-[#435365]">{member.role}</span>
            </div>
          ))}
        </div>
        {canManageMembers ? (
          <form onSubmit={saveMember} className="mt-4 grid gap-3 sm:grid-cols-[1fr_140px_auto]">
            <fieldset disabled={seatLimitReached || assignMember.isPending} className="contents disabled:opacity-55">
              <input name="email" type="email" required placeholder={t("pessoa@empresa.com")} className="rounded-xl border border-[#152133]/12 bg-[#F3F5F7] px-3 py-3 text-sm outline-none focus:border-[#277E76]" />
              <select name="role" defaultValue="member" className="rounded-xl border border-[#152133]/12 bg-[#F3F5F7] px-3 py-3 text-sm outline-none focus:border-[#277E76]">
                <option value="member">Membro</option>
                <option value="admin">Admin</option>
                <option value="owner">{t("Proprietária")}</option>
              </select>
            </fieldset>
            <button disabled={seatLimitReached || assignMember.isPending} className="rounded-xl bg-[#277E76] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">
              {seatLimitReached ? "Limite atingido" : "Adicionar"}
            </button>
          </form>
        ) : null}
        {seatLimitReached ? <p className="mt-3 text-xs leading-5 text-[#9A6318]">{license?.plan === "free" ? t("O plano Grátis permite uma pessoa proprietária. Recursos de equipe ficam disponíveis em planos futuros.") : t("O limite de assentos da licença foi atingido. A operação do Trama pode ajustar o plano ou a capacidade.")}</p> : null}
      </article>

      <article className="rounded-[28px] border border-[#152133]/10 bg-white p-6 xl:col-span-2">
        <div className="flex items-center gap-2 font-mono-brand text-[10px] font-bold uppercase tracking-[.14em] text-[#277E76]">
          <ScrollText size={16} /> {t("Trilha da conta")}</div>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-3xl font-bold tracking-[-.06em]">{t("Operações recentes.")}</h2>
            <p className="mt-1 text-sm text-[#617084]">{t("Alterações de licença, estado e equipe registradas no contexto desta conta.")}</p>
          </div>
          <span className="font-mono-brand text-[10px] uppercase tracking-[.12em] text-[#617084]">{auditEvents.length} {t("evento(s)")}</span>
        </div>
        <div className="mt-5 divide-y divide-[#152133]/8">
          {auditEvents.length ? auditEvents.map(({ event, actor }) => (
            <div key={event.id} className="grid gap-2 py-4 sm:grid-cols-[1fr_auto] sm:items-center">
              <div>
                <div className="text-sm font-semibold text-[#152133]">{event.summary}</div>
                <div className="mt-1 text-xs text-[#617084]">{actor.name || actor.email || "Operação do Trama"} · {event.action}</div>
              </div>
              <time className="text-xs text-[#617084]">{new Date(event.createdAt).toLocaleString("pt-BR")}</time>
            </div>
          )) : <p className="py-4 text-sm text-[#617084]">{t("Ainda não há operações registradas para esta conta.")}</p>}
        </div>
      </article>
    </section>
  );
}
