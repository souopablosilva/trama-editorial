import { t } from "@/lib/i18n";
import { AccountShell, useAccountWorkspace } from "@/components/AccountShell";
import { ScrollText } from "lucide-react";

function AccountAuditContent() {
  const { bundle } = useAccountWorkspace();
  const { auditEvents } = bundle;

  return (
    <section className="rounded-[28px] border border-[#152133]/10 bg-white p-6 sm:p-8">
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
    </section>
  );
}

export default function AccountAuditPage({ accountSlug }: { accountSlug: string }) {
  return (
    <AccountShell accountSlug={accountSlug} active={t("Auditoria")} eyebrow={t("Conta")} title={t("Auditoria")}>
      <AccountAuditContent />
    </AccountShell>
  );
}
