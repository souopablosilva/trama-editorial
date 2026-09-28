import { t } from "@/lib/i18n";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import { WorkspaceMobileNav } from "@/components/WorkspaceMobileNav";
import { WorkspaceSidebar } from "@/pages/PublicationManager";
import { ArrowLeft, ClipboardList, Download } from "lucide-react";
import { useLocation, useRoute } from "wouter";

const actionLabel = (action: string) => ({ "content.create": "Conteúdo criado", "content.update": "Conteúdo atualizado", "content.archive": "Conteúdo arquivado", "reader_entitlement.set": "Acesso de leitor atualizado", "newsletter_campaign.create": "Campanha criada" }[action] ?? action);
const csvCell = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;

export default function PublicationAudit() {
  const [, params] = useRoute("/:accountSlug/:publicationSlug/admin/history");
  const [, setLocation] = useLocation();
  const accountSlug = params?.accountSlug ?? "";
  const publicationSlug = params?.publicationSlug ?? "";
  const { loading, isAuthenticated } = useAuth();
  const canManage = Boolean(isAuthenticated);
  const publication = trpc.publications.getBySlug.useQuery({ slug: publicationSlug }, { enabled: Boolean(publicationSlug) });
  const trail = trpc.publications.auditTrail.useQuery({ publicationSlug, limit: 80 }, { enabled: Boolean(publicationSlug && canManage) });
  const exportTrail = () => {
    if (!trail.data?.length) return;
    const rows = [["Data", "Ação", "Resumo", "Ator"], ...trail.data.map(({ event, actor }) => [new Date(event.createdAt).toISOString(), event.action, event.summary, actor.name ?? actor.email ?? `Usuário #${actor.id}`])];
    const blob = new Blob([`\uFEFF${rows.map(row => row.map(csvCell).join(",")).join("\n")}`], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `trama-${publicationSlug}-auditoria.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };
  if (loading) return <div className="min-h-screen bg-[#F3F5F7]" />;
  if (!isAuthenticated) return <Gate title={t("Entre para consultar o histórico.")} description={t("O histórico pertence à publicação em que a ação ocorreu.")} loginPath={`/${accountSlug}/${publicationSlug}/admin/history`} />;
  if (publication.isLoading) return <div className="min-h-screen bg-[#F3F5F7]" />;
  if (!publication.data) return <div className="grid min-h-screen place-items-center bg-[#F3F5F7] p-6"><div className="rounded-[28px] bg-white p-8 text-center"><h1 className="font-display text-3xl font-bold text-[#152133]">{t("Publicação não encontrada")}</h1><button onClick={() => setLocation("/admin")} className="mt-5 rounded-xl bg-[#277E76] px-5 py-3 text-sm font-semibold text-white">{t("Voltar ao portfólio")}</button></div></div>;

  return <div className="min-h-screen bg-[#F3F5F7] text-[#152133]"><div className="flex"><WorkspaceSidebar publication={publication.data} active="Histórico" /><div className="min-w-0 flex-1"><header className="flex min-h-[76px] items-center justify-between border-b border-[#152133]/10 bg-white px-5 sm:px-8"><div><div className="font-mono-brand text-[10px] uppercase tracking-[.13em] text-[#277E76]">{t("Auditoria administrativa")}</div><h1 className="font-display text-xl font-bold">{t("Histórico operacional")}</h1></div><div className="flex items-center gap-2"><WorkspaceMobileNav publication={publication.data} accountSlug={accountSlug} active="Histórico" /><button onClick={() => setLocation(`/${accountSlug}/${publicationSlug}/admin`)} className="inline-flex items-center gap-2 rounded-xl border border-[#152133]/15 px-4 py-2 text-sm font-semibold"><ArrowLeft size={15} /> {t("Visão geral")}</button></div></header><main className="mx-auto max-w-6xl p-5 sm:p-8"><section className="rounded-[30px] bg-[#152133] p-7 text-white sm:p-9"><div className="flex flex-col justify-between gap-5 md:flex-row md:items-end"><div><div className="font-mono-brand text-[10px] uppercase tracking-[.14em] text-[#9FE7D7]">{t("Trilha imutável")}</div><h2 className="font-display mt-3 text-4xl font-bold tracking-[-.065em]">{t("O que mudou,")}<br />{t("no blog certo.")}</h2><p className="mt-4 max-w-2xl leading-7 text-[#B9C5CF]">{t("Ações de conteúdo, campanhas e acesso de leitores ficam registradas com ator e publicação. O histórico não armazena corpos de conteúdo, senhas ou chaves.")}</p></div><div className="rounded-2xl border border-white/10 bg-white/[.04] p-4"><div className="font-mono-brand text-[9px] uppercase tracking-[.14em] text-[#9FE7D7]">{t("Eventos disponíveis")}</div><div className="mt-2 font-display text-3xl font-bold">{trail.data?.length ?? 0}</div><p className="mt-1 text-sm text-[#B9C5CF]">{t("no recorte carregado")}</p></div></div></section><section className="mt-7 overflow-hidden rounded-[28px] border border-[#152133]/10 bg-white"><div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#152133]/10 p-6"><div><div className="font-mono-brand text-[10px] font-bold uppercase tracking-[.13em] text-[#277E76]">{t("Últimos eventos")}</div><h2 className="font-display mt-3 text-3xl font-bold tracking-[-.05em]">{t("Histórico desta publicação")}</h2><p className="mt-2 text-sm text-[#617084]">{t("Cada evento está vinculado ao blog e à pessoa que executou a ação.")}</p></div><button type="button" onClick={exportTrail} disabled={!trail.data?.length} className="inline-flex items-center gap-2 rounded-xl border border-[#277E76]/30 px-4 py-2.5 text-sm font-semibold text-[#277E76] disabled:cursor-not-allowed disabled:opacity-45"><Download size={16} /> {t("Exportar CSV")}</button></div><div className="divide-y divide-[#152133]/8">{trail.isLoading ? <div className="p-6 text-sm text-[#617084]">{t("Carregando eventos…")}</div> : trail.data?.length ? trail.data.map(({ event, actor }) => <article key={event.id} className="flex flex-wrap items-start justify-between gap-4 p-6"><div><div className="text-sm font-bold text-[#277E76]">{actionLabel(event.action)}</div><p className="mt-1 text-sm leading-6 text-[#617084]">{event.summary}</p><p className="mt-2 text-xs text-[#8B9AA7]">por {actor.name ?? actor.email ?? `Usuário #${actor.id}`}</p></div><time className="rounded-lg bg-[#F3F5F7] px-2 py-1 text-xs font-medium text-[#617084]">{new Date(event.createdAt).toLocaleString("pt-BR")}</time></article>) : <div className="p-6 text-sm text-[#617084]">{t("Nenhuma ação administrativa foi registrada ainda.")}</div>}</div></section></main></div></div></div>;
}

function Gate({ title, description, loginPath }: { title: string; description: string; loginPath?: string }) { return <div className="grid min-h-screen place-items-center bg-[#101827] p-5 text-white"><div className="max-w-md rounded-[28px] border border-white/10 bg-white/[.04] p-8"><h1 className="font-display text-4xl font-bold tracking-[-.06em]">{title}</h1><p className="mt-3 leading-7 text-[#B9C5CF]">{description}</p>{loginPath ? <button onClick={() => startLogin(loginPath)} className="mt-6 rounded-xl bg-[#5EE0C2] px-5 py-3 font-semibold text-[#101827]">{t("Entrar no Trama")}</button> : null}</div></div>; }
