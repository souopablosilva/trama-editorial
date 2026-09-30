import { useAuth } from "@/_core/hooks/useAuth";
import { t } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { LifeBuoy } from "lucide-react";
import { useLocation } from "wouter";

function ImpersonationBannerBar({ accountName, accountSlug }: { accountName: string; accountSlug: string }) {
  const [, setLocation] = useLocation();
  const utils = trpc.useUtils();
  const stop = trpc.accounts.stopImpersonation.useMutation({
    onSuccess: result => {
      void utils.auth.me.invalidate();
      const slug = result.accountSlugs[0] ?? accountSlug;
      setLocation(slug ? `/admin/accounts/${slug}` : "/admin/accounts");
    },
  });
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-b border-[#F2A93B]/40 bg-[#FFF1D7] px-4 py-2.5 text-sm text-[#6F5527]" role="status">
      <span className="inline-flex items-center gap-2 font-semibold">
        <LifeBuoy size={15} className="text-[#9A6318]" />
        {t("Você está acessando a conta")}{" "}
        <strong className="text-[#152133]">{accountName}</strong>{" "}
        {t("em modo de suporte.")}
      </span>
      <button
        type="button"
        onClick={() => stop.mutate()}
        disabled={stop.isPending}
        className="rounded-lg bg-[#152133] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#277E76] disabled:opacity-50"
      >
        {stop.isPending ? t("Encerrando…") : t("Encerrar acesso")}
      </button>
    </div>
  );
}

export function ImpersonationBanner() {
  const { user } = useAuth();
  const active = user?.activeImpersonation;
  if (!active) return null;
  return <ImpersonationBannerBar accountName={active.accountName} accountSlug={active.accountSlug} />;
}
