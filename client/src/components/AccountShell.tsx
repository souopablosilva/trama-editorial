import { createContext, useContext, type ReactNode } from "react";
import { t } from "@/lib/i18n";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc, type RouterOutputs } from "@/lib/trpc";
import { AccountMobileNav, AccountSidebar } from "@/components/AccountSidebar";
import { AccountClosurePending } from "@/components/AccountClosurePanel";
import { ArrowLeft } from "lucide-react";
import { useLocation } from "wouter";

export type AccountBundle = NonNullable<RouterOutputs["accounts"]["getBySlug"]>;

type AccountWorkspaceContextValue = {
  bundle: AccountBundle;
  canManage: boolean;
  canManageLicense: boolean;
  role: string | null;
};

const AccountWorkspaceContext = createContext<AccountWorkspaceContextValue | null>(null);

export function useAccountWorkspace() {
  const value = useContext(AccountWorkspaceContext);
  if (!value) throw new Error("useAccountWorkspace deve ser usado dentro de AccountShell.");
  return value;
}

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

export function AccountShell({ accountSlug, active, eyebrow, title, children }: { accountSlug: string; active: string; eyebrow: string; title: string; children: ReactNode }) {
  const { user, loading, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const portfolio = trpc.accounts.getBySlug.useQuery({ accountSlug }, { enabled: Boolean(accountSlug && isAuthenticated) });

  if (loading || portfolio.isLoading) return <div className="min-h-screen bg-[#F3F5F7]" />;

  if (!isAuthenticated) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#101827] p-5 text-white">
        <div className="max-w-md rounded-[28px] border border-white/10 bg-white/[.04] p-8">
          <div className="font-mono-brand text-[10px] uppercase tracking-[.16em] text-[#9FE7D7]">{t("Trama Editorial · conta")}</div>
          <h1 className="mt-3 font-display text-4xl font-bold tracking-[-.06em]">{t("Entre para abrir este portfólio.")}</h1>
          <button onClick={() => startLogin(`/${accountSlug}/admin`)} className="mt-6 rounded-xl bg-[#5EE0C2] px-5 py-3 font-semibold text-[#0D1724]">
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

  const bundle = portfolio.data;
  const { account, role, license, isOperational, operationalBlock } = bundle;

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

  const canManage = user?.role === "admin" || role === "owner" || role === "admin";
  const canManageLicense = user?.role === "admin";

  return (
    <AccountWorkspaceContext.Provider value={{ bundle, canManage, canManageLicense, role }}>
      <div className="min-h-screen bg-[#F3F5F7] text-[#152133]">
        <div className="flex">
          <AccountSidebar accountSlug={accountSlug} accountName={account.name} active={active} isOwner={role === "owner"} />
          <div className="min-w-0 flex-1">
            <header className="flex min-h-[76px] items-center justify-between gap-3 border-b border-[#152133]/10 bg-white px-5 sm:px-8">
              <div className="flex items-center gap-3">
                <AccountMobileNav accountSlug={accountSlug} accountName={account.name} active={active} isOwner={role === "owner"} />
                <div>
                  <div className="font-mono-brand text-[9px] uppercase tracking-[.16em] text-[#617084]">{eyebrow}</div>
                  <h1 className="font-display text-xl font-bold tracking-[-.04em]">{title}</h1>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="hidden rounded-full bg-[#FFF1D7] px-3 py-1.5 font-mono-brand text-[9px] font-bold uppercase tracking-[.12em] text-[#9A6318] sm:inline-flex">{license?.plan === "free" ? t("Plano Grátis") : license?.plan}</span>
                <span className="hidden rounded-full bg-[#E6F6F1] px-3 py-1.5 font-mono-brand text-[9px] font-bold uppercase tracking-[.12em] text-[#277E76] sm:inline-flex">{t("Conta ·")}{role || "plataforma"}</span>
              </div>
            </header>
            <main className="mx-auto max-w-5xl p-5 sm:p-8">{children}</main>
          </div>
        </div>
      </div>
    </AccountWorkspaceContext.Provider>
  );
}
