import { Archive, ArrowLeft, Copy, FileText, Newspaper, PenLine, Workflow } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { useLocation, useRoute } from "wouter";
import { trpc } from "@/lib/trpc";

type ContentType = "news" | "guide" | "workflow";
type ContentStatus = "draft" | "scheduled" | "published" | "archived";

const typeLabels: Record<ContentType, string> = { news: "News", guide: "Guia", workflow: "Workflow" };
const statusLabels: Record<ContentStatus, string> = { draft: "Rascunho", scheduled: "Agendado", published: "Publicado", archived: "Arquivado" };

function TypeIcon({ type }: { type: ContentType }) {
  return type === "news" ? <Newspaper size={18} /> : type === "workflow" ? <Workflow size={18} /> : <FileText size={18} />;
}

export default function PublicationContentManager() {
  const [, params] = useRoute("/p/:publicationSlug/admin/conteudo");
  const [, setLocation] = useLocation();
  const publicationSlug = params?.publicationSlug ?? "";
  const publication = trpc.publications.getBySlug.useQuery({ slug: publicationSlug }, { enabled: Boolean(publicationSlug) });
  const content = trpc.publications.adminContent.useQuery({ publicationSlug }, { enabled: Boolean(publicationSlug) });
  const utils = trpc.useUtils();
  const [type, setType] = useState<"all" | ContentType>("all");
  const [status, setStatus] = useState<"all" | ContentStatus>("all");
  const archive = trpc.publications.archiveContent.useMutation({
    onSuccess: () => { utils.publications.adminContent.invalidate({ publicationSlug }); toast.success("Conteúdo arquivado nesta publicação."); },
    onError: error => toast.error(error.message),
  });
  const duplicate = trpc.publications.duplicateContent.useMutation({
    onSuccess: copy => { utils.publications.adminContent.invalidate({ publicationSlug }); toast.success("Rascunho duplicado nesta publicação."); if (copy.id) setLocation(`/p/${publicationSlug}/admin/editor?contentId=${copy.id}`); },
    onError: error => toast.error(error.message),
  });
  const filtered = useMemo(() => (content.data ?? []).filter(item => (type === "all" || item.type === type) && (status === "all" || item.status === status)), [content.data, status, type]);

  if (publication.isLoading) return <div className="min-h-screen bg-[#FFF9ED]" />;
  if (!publication.data) return <div className="grid min-h-screen place-items-center bg-[#FFF9ED] p-6"><div className="rounded-[28px] bg-white p-8 text-center"><h1 className="font-display text-3xl font-bold">Publicação não encontrada</h1><button onClick={() => setLocation("/admin")} className="mt-5 rounded-full bg-[#006D77] px-5 py-3 text-white">Voltar aos blogs</button></div></div>;

  return <div className="min-h-screen bg-[#FFF9ED] text-[#172126]"><header className="flex min-h-[76px] items-center justify-between border-b border-[#172126]/10 bg-white px-5 sm:px-8"><div><div className="font-mono-brand text-[10px] uppercase tracking-[.13em] text-[#006D77]">Biblioteca editorial</div><h1 className="font-display text-xl font-bold">{publication.data.name}</h1></div><button onClick={() => setLocation(`/p/${publicationSlug}/admin`)} className="inline-flex items-center gap-2 rounded-full border border-[#172126]/15 px-4 py-2 text-sm font-semibold"><ArrowLeft size={15} /> Workspace</button></header><main className="mx-auto max-w-6xl p-5 sm:p-8"><div className="flex flex-col gap-5 rounded-[28px] border border-[#172126]/10 bg-white p-5 sm:flex-row sm:items-end sm:justify-between"><div><div className="font-mono-brand text-[10px] uppercase tracking-[.14em] text-[#006D77]">Acervo isolado</div><h2 className="font-display mt-2 text-4xl font-bold tracking-[-.06em]">Conteúdo desta publicação</h2><p className="mt-2 text-sm text-[#536168]">Filtre, edite, duplique ou arquive sem cruzar o acervo de outro blog.</p></div><button onClick={() => setLocation(`/p/${publicationSlug}/admin/editor`)} className="inline-flex items-center justify-center gap-2 rounded-full bg-[#C64C31] px-5 py-3 text-sm font-bold text-white"><PenLine size={16} /> Novo conteúdo</button></div><div className="mt-6 flex flex-col gap-3 rounded-2xl border border-[#172126]/10 bg-white p-4 sm:flex-row"><label className="flex-1 text-xs font-bold text-[#425057]">Tipo<select value={type} onChange={event => setType(event.target.value as typeof type)} className="mt-1.5 w-full rounded-xl border border-[#172126]/12 bg-white px-3 py-2 text-sm"><option value="all">Todos os tipos</option><option value="news">News</option><option value="guide">Guias</option><option value="workflow">Workflows</option></select></label><label className="flex-1 text-xs font-bold text-[#425057]">Status<select value={status} onChange={event => setStatus(event.target.value as typeof status)} className="mt-1.5 w-full rounded-xl border border-[#172126]/12 bg-white px-3 py-2 text-sm"><option value="all">Todos os status</option><option value="draft">Rascunhos</option><option value="scheduled">Agendados</option><option value="published">Publicados</option><option value="archived">Arquivados</option></select></label></div><section className="mt-5 overflow-hidden rounded-[28px] border border-[#172126]/10 bg-white"><div className="divide-y divide-[#172126]/8">{content.isLoading ? <div className="p-8 text-sm text-[#536168]">Carregando acervo…</div> : filtered.length === 0 ? <div className="p-10 text-center text-sm text-[#68767B]">Nenhum conteúdo corresponde aos filtros selecionados.</div> : filtered.map(item => <article key={item.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center"><div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#CBE7E4] text-[#006D77]"><TypeIcon type={item.type as ContentType} /></div><button onClick={() => setLocation(`/p/${publicationSlug}/admin/editor?contentId=${item.id}`)} className="min-w-0 flex-1 text-left"><div className="flex flex-wrap gap-2"><span className="font-mono-brand text-[10px] font-bold uppercase tracking-[.12em] text-[#006D77]">{typeLabels[item.type as ContentType]}</span><span className="rounded-full bg-[#F2E9D8] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#536168]">{statusLabels[item.status as ContentStatus]}</span></div><h3 className="mt-1 truncate font-display text-lg font-bold">{item.title}</h3><p className="mt-1 truncate text-sm text-[#68767B]">{item.summary}</p></button><div className="flex gap-2"><button disabled={duplicate.isPending} onClick={() => duplicate.mutate({ publicationSlug, contentId: item.id })} className="rounded-lg border border-[#006D77]/20 px-3 py-2 text-xs font-bold text-[#006D77] hover:bg-[#E8F2F0]" aria-label={`Duplicar ${item.title}`}><Copy size={14} /></button><button onClick={() => setLocation(`/p/${publicationSlug}/admin/editor?contentId=${item.id}`)} className="rounded-lg border border-[#172126]/12 px-3 py-2 text-xs font-bold hover:bg-[#F2E9D8]">Editar</button>{item.status !== "archived" && <button disabled={archive.isPending} onClick={() => archive.mutate({ publicationSlug, contentId: item.id })} className="rounded-lg p-2 text-[#68767B] hover:bg-[#F8E4E1] hover:text-[#A83A32]" aria-label={`Arquivar ${item.title}`}><Archive size={16} /></button>}</div></article>)}</div></section></main></div>;
}
