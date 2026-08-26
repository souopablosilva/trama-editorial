import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import { ArrowLeft, ClipboardList, Download } from "lucide-react";
import { useLocation, useRoute } from "wouter";

const actionLabel = (action: string) => ({ "content.create": "Conteúdo criado", "content.update": "Conteúdo atualizado", "content.archive": "Conteúdo arquivado", "reader_entitlement.set": "Acesso de leitor atualizado", "newsletter_campaign.create": "Campanha criada" }[action] ?? action);
const csvCell = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;

export default function PublicationAudit() {
  const [, params] = useRoute("/p/:publicationSlug/admin/historico");
  const [, setLocation] = useLocation();
  const publicationSlug = params?.publicationSlug ?? "";
  const { user, loading, isAuthenticated } = useAuth();
  const canManage = Boolean(isAuthenticated && user?.role === "admin");
  const publication = trpc.publications.getBySlug.useQuery({ slug: publicationSlug }, { enabled: Boolean(publicationSlug) });
  const trail = trpc.publications.auditTrail.useQuery({ publicationSlug, limit: 80 }, { enabled: Boolean(publicationSlug && canManage) });
  const exportTrail = () => {
    if (!trail.data?.length) return;
    const rows = [["Data", "Ação", "Resumo", "Ator"], ...trail.data.map(({ event, actor }) => [new Date(event.createdAt).toISOString(), event.action, event.summary, actor.name ?? actor.email ?? `Usuário #${actor.id}`])];
    const blob = new Blob([`\uFEFF${rows.map((row) => row.map(csvCell).join(",")).join("\n")}`], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `trama-${publicationSlug}-auditoria.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };
  if (loading) return <div className="min-h-screen bg-[#FFF9ED]" />;
  if (!isAuthenticated) return <div className="grid min-h-screen place-items-center bg-[#172126] p-5 text-white"><div className="max-w-md rounded-[28px] border border-white/15 bg-white/[0.06] p-8"><div className="font-mono-brand text-[10px] uppercase tracking-[.14em] text-[#D7F052]">Histórico administrativo</div><h1 className="font-display mt-3 text-4xl font-bold tracking-[-.06em]">Entre para consultar o histórico.</h1><p className="mt-3 leading-7 text-[#C9DDDA]">O histórico pertence à publicação em que a ação ocorreu.</p><button onClick={() => startLogin(`/p/${publicationSlug}/admin/historico`)} className="mt-6 rounded-full bg-[#C64C31] px-5 py-3 font-semibold">Entrar</button></div></div>;
  if (!canManage) return <div className="grid min-h-screen place-items-center bg-[#172126] p-5 text-white"><div className="max-w-md rounded-[28px] border border-white/15 bg-white/[0.06] p-8"><h1 className="font-display text-4xl font-bold tracking-[-.06em]">Acesso restrito</h1><p className="mt-3 leading-7 text-[#C9DDDA]">Esta tela exige uma conta administradora do Trama.</p></div></div>;
  return <div className="min-h-screen bg-[#FFF9ED] text-[#172126]"><header className="flex min-h-[76px] items-center justify-between border-b border-[#172126]/10 bg-white px-5 sm:px-8"><div><div className="font-mono-brand text-[10px] uppercase tracking-[.13em] text-[#006D77]">Auditoria administrativa</div><h1 className="font-display text-xl font-bold">{publication.data?.name ?? "Publicação"}</h1></div><button onClick={() => setLocation(`/p/${publicationSlug}/admin`)} className="inline-flex items-center gap-2 rounded-full border border-[#172126]/15 px-4 py-2 text-sm font-semibold"><ArrowLeft size={15} /> Painel</button></header><main className="mx-auto max-w-5xl p-5 sm:p-8"><section className="rounded-[30px] bg-[#172126] p-7 text-white sm:p-9"><div className="flex items-start gap-4"><span className="grid size-11 place-items-center rounded-2xl bg-[#D7F052] text-[#172126]"><ClipboardList size={21} /></span><div><div className="font-mono-brand text-[10px] uppercase tracking-[.14em] text-[#D7F052]">Trilha imutável</div><h2 className="font-display mt-2 text-4xl font-bold tracking-[-.06em]">O que mudou, no blog certo.</h2><p className="mt-4 max-w-2xl leading-7 text-[#C9DDDA]">Ações de conteúdo, campanhas e acesso de leitores ficam registradas com o ator e a publicação. O histórico não armazena corpos de conteúdo, senhas ou chaves.</p></div></div></section><section className="mt-6 overflow-hidden rounded-[28px] border border-[#172126]/10 bg-white"><div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#172126]/10 p-5"><div><div className="font-mono-brand text-[10px] uppercase tracking-[.13em] text-[#006D77]">Últimos eventos</div><h2 className="font-display mt-2 text-2xl font-bold">Histórico desta publicação</h2></div><button type="button" onClick={exportTrail} disabled={!trail.data?.length} className="inline-flex items-center gap-2 rounded-full border border-[#006D77]/25 px-4 py-2 text-sm font-semibold text-[#006D77] disabled:cursor-not-allowed disabled:opacity-45"><Download size={16} /> Exportar CSV</button></div><div className="divide-y divide-[#172126]/8">{trail.isLoading ? <div className="p-6 text-sm text-[#68767B]">Carregando eventos…</div> : trail.data?.length ? trail.data.map(({ event, actor }) => <article key={event.id} className="flex flex-wrap items-start justify-between gap-4 p-5"><div><div className="text-sm font-bold text-[#006D77]">{actionLabel(event.action)}</div><p className="mt-1 text-sm leading-6 text-[#536168]">{event.summary}</p><p className="mt-2 text-xs text-[#7B858A]">por {actor.name ?? actor.email ?? `Usuário #${actor.id}`}</p></div><time className="text-xs font-medium text-[#7B858A]">{new Date(event.createdAt).toLocaleString("pt-BR")}</time></article>) : <div className="p-6 text-sm text-[#68767B]">Nenhuma ação administrativa foi registrada ainda.</div>}</div></section></main></div>;
}
