import { t } from "@/lib/i18n";
import { AccountShell, useAccountWorkspace } from "@/components/AccountShell";
import { AccountClosurePanel } from "@/components/AccountClosurePanel";

function AccountClosureContent() {
  const { bundle } = useAccountWorkspace();
  if (bundle.role !== "owner") {
    return (
      <section className="rounded-[28px] border border-[#152133]/10 bg-white p-6 sm:p-8">
        <p className="text-sm leading-6 text-[#617084]">Somente a pessoa proprietária pode agendar o encerramento desta conta.</p>
      </section>
    );
  }
  return <AccountClosurePanel account={bundle.account} />;
}

export default function AccountClosurePage({ accountSlug }: { accountSlug: string }) {
  return (
    <AccountShell accountSlug={accountSlug} active={t("Encerramento")} eyebrow={t("Conta")} title={t("Encerramento")}>
      <AccountClosureContent />
    </AccountShell>
  );
}
