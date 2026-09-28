import { t } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { AccountShell, useAccountWorkspace } from "@/components/AccountShell";
import { UsersRound } from "lucide-react";
import { type FormEvent } from "react";
import { toast } from "sonner";

function AccountTeamContent() {
  const { bundle, canManage: canManageMembers } = useAccountWorkspace();
  const utils = trpc.useUtils();
  const { account, license, members } = bundle;
  const assignMember = trpc.accounts.assignMemberRole.useMutation({
    onSuccess: () => {
      toast.success(t("Equipe atualizada."));
      void utils.accounts.getBySlug.invalidate({ accountSlug: account.slug });
    },
    onError: error => toast.error(error.message),
  });

  const seatLimit = license?.seatLimit ?? null;
  const seatLimitReached = seatLimit !== null && members.length >= seatLimit;
  const saveMember = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (seatLimitReached) return;
    const data = new FormData(event.currentTarget);
    assignMember.mutate({
      accountSlug: account.slug,
      email: String(data.get("email") ?? ""),
      role: data.get("role") as "owner" | "admin" | "member",
    });
  };

  return (
    <section className="rounded-[28px] border border-[#152133]/10 bg-white p-6 sm:p-8">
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
    </section>
  );
}

export default function AccountTeamPage({ accountSlug }: { accountSlug: string }) {
  return (
    <AccountShell accountSlug={accountSlug} active={t("Equipe")} eyebrow={t("Conta")} title={t("Equipe")}>
      <AccountTeamContent />
    </AccountShell>
  );
}
