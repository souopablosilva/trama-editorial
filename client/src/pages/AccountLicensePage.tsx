import { t } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { AccountShell, useAccountWorkspace } from "@/components/AccountShell";
import { BadgeDollarSign, Check } from "lucide-react";
import { type FormEvent } from "react";
import { toast } from "sonner";

function AccountLicenseContent() {
  const { bundle, canManageLicense } = useAccountWorkspace();
  const utils = trpc.useUtils();
  const { account, license } = bundle;
  const updateLicense = trpc.accounts.updateLicense.useMutation({
    onSuccess: () => {
      toast.success(t("Licença atualizada."));
      void utils.accounts.getBySlug.invalidate({ accountSlug: account.slug });
    },
    onError: error => toast.error(error.message),
  });

  const saveLicense = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    updateLicense.mutate({
      accountSlug: account.slug,
      license: {
        plan: data.get("plan") as "free" | "starter" | "studio" | "enterprise",
        status: data.get("status") as "trial" | "active" | "past_due" | "suspended" | "canceled",
        publicationLimit: Number(data.get("publicationLimit")),
        seatLimit: Number(data.get("seatLimit")),
        currentPeriodEndsAt: null,
      },
    });
  };

  return (
    <section className="rounded-[28px] border border-[#152133]/10 bg-white p-6 sm:p-8">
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
    </section>
  );
}

export default function AccountLicensePage({ accountSlug }: { accountSlug: string }) {
  return (
    <AccountShell accountSlug={accountSlug} active={t("Licença")} eyebrow={t("Conta")} title={t("Licença")}>
      <AccountLicenseContent />
    </AccountShell>
  );
}
