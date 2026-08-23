import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { persistContentPreview, type ContentPreview, type ContentStatus, type ContentType } from "@/lib/contentPreview";
import { trpc } from "@/lib/trpc";
import { Archive, ArrowLeft, Check, Eye, FileText, LayoutDashboard, LogOut, Newspaper, PenLine, Plus, Users, Workflow } from "lucide-react";
import { FormEvent, useState } from "react";
import { toast } from "sonner";
import { useLocation } from "wouter";

type Draft = ContentPreview;

const emptyDraft: Draft = {
  type: "news", status: "draft", title: "", slug: "", summary: "", body: "", category: "Atualizações",
  tools: "", level: "Começando", duration: "5 min", artifact: "Leitura", promptContent: "", skillContent: "",
  toolOptions: "", tags: "", qaChecklist: "", featured: false,
};

const typeLabels: Record<ContentType, string> = { news: "News", guide: "Guia", workflow: "Workflow" };
const statusLabels: Record<ContentStatus, string> = { draft: "Rascunho", published: "Publicado", archived: "Arquivado" };

function slugify(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export default function Admin() {
  const [, setLocation] = useLocation();
  const { user, loading, isAuthenticated, logout } = useAuth();
  const utils = trpc.useUtils();
  const [view, setView] = useState<"content" | "editor" | "contacts">("content");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const dashboard = trpc.admin.dashboard.useQuery(undefined, { enabled: Boolean(isAuthenticated && user?.role === "admin") });
  const save = trpc.admin.content.create.useMutation({ onSuccess: afterSave, onError: (error) => toast.error(error.message) });
  const update = trpc.admin.content.update.useMutation({ onSuccess: afterSave, onError: (error) => toast.error(error.message) });
  const archive = trpc.admin.content.archive.useMutation({
    onSuccess: () => { utils.admin.dashboard.invalidate(); toast.success("Conteúdo arquivado."); },
    onError: (error) => toast.error(error.message),
  });

  function afterSave() {
    utils.admin.dashboard.invalidate();
    toast.success(editingId ? "Alterações salvas." : "Conteúdo criado.");
    setEditingId(null);
    setDraft(emptyDraft);
    setView("content");
  }

  function openNew(type: ContentType = "news") {
    setEditingId(null);
    setDraft({ ...emptyDraft, type, category: type === "news" ? "Atualizações" : type === "guide" ? "Operações" : "Workflows" });
    setView("editor");
  }

  function openEdit(item: any) {
    setEditingId(item.id);
    setDraft({
      type: item.type, status: item.status, title: item.title, slug: item.slug, summary: item.summary, body: item.body,
      category: item.category, tools: item.tools, level: item.level, duration: item.duration, artifact: item.artifact,
      promptContent: item.promptContent ?? "", skillContent: item.skillContent ?? "", toolOptions: item.toolOptions ?? "",
      tags: item.tags ?? "", qaChecklist: item.qaChecklist ?? "", featured: item.featured,
    });
    setView("editor");
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (editingId) update.mutate({ id: editingId, content: draft });
    else save.mutate(draft);
  }

  function openPreview() {
    const previewId = persistContentPreview(draft);
    window.open(`/preview/${previewId}`, "_blank", "noopener,noreferrer");
  }

  if (loading) return <div className="min-h-screen bg-[#F5F3F7]" />;
  if (!isAuthenticated) return <Gate title="Seu espaço editorial" description="Entre para gerenciar News, guias e workflows do Tutoriais de IA." action="Entrar no backoffice" onClick={() => startLogin("/admin")} />;
  if (user?.role !== "admin") return <Gate title="Acesso restrito" description="Este backoffice é reservado para administradores do portal." action="Voltar ao site" onClick={() => setLocation("/")} />;

  const content = dashboard.data?.content ?? [];
  const teamLeads = dashboard.data?.teamLeads ?? [];
  const updates = dashboard.data?.subscribers ?? [];
  const publishedCount = content.filter((item) => item.status === "published").length;

  return (
    <div className="min-h-screen bg-[#F4F2F7] text-[#24202C]">
      <div className="grid min-h-screen lg:grid-cols-[250px_1fr]">
        <aside className="border-b border-[#25202D]/10 bg-[#211A2D] p-5 text-white lg:border-b-0 lg:border-r">
          <button onClick={() => setLocation("/")} className="flex items-center gap-3 font-display text-lg font-bold tracking-[-0.05em]"><span className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-[#D9FF71] text-sm font-bold text-[#211A2D]">IA</span> Tutoriais de IA</button>
          <div className="mt-9 font-mono-brand text-[10px] uppercase tracking-[0.14em] text-[#A9A0B7]">Publicação</div>
          <nav className="mt-3 grid gap-1">
            <SideButton active={view === "content"} icon={<LayoutDashboard size={17} />} onClick={() => setView("content")}>Visão geral</SideButton>
            <SideButton active={view === "editor"} icon={<PenLine size={17} />} onClick={() => openNew()}>Novo conteúdo</SideButton>
            <SideButton active={view === "contacts"} icon={<Users size={17} />} onClick={() => setView("contacts")}>Contatos</SideButton>
          </nav>
          <div className="mt-9 font-mono-brand text-[10px] uppercase tracking-[0.14em] text-[#A9A0B7]">Atalhos</div>
          <nav className="mt-3 grid gap-1">
            <SideButton icon={<Newspaper size={17} />} onClick={() => openNew("news")}>Criar News</SideButton>
            <SideButton icon={<FileText size={17} />} onClick={() => openNew("guide")}>Criar guia</SideButton>
            <SideButton icon={<Workflow size={17} />} onClick={() => openNew("workflow")}>Criar workflow</SideButton>
          </nav>
          <div className="mt-10 border-t border-white/10 pt-5"><div className="text-sm font-semibold">{user?.name ?? "Administrador"}</div><button onClick={logout} className="mt-2 inline-flex items-center gap-2 text-xs text-[#B9B0C8] hover:text-white"><LogOut size={14} /> Sair</button></div>
        </aside>

        <main className="min-w-0">
          <header className="flex min-h-[76px] items-center justify-between border-b border-[#25202D]/10 bg-white px-5 sm:px-8"><div><div className="font-mono-brand text-[10px] uppercase tracking-[0.13em] text-[#7F3DDB]">Backoffice</div><h1 className="font-display text-xl font-bold tracking-[-0.04em]">{view === "content" ? "Conteúdo" : view === "editor" ? editingId ? "Editar conteúdo" : "Novo conteúdo" : "Contatos"}</h1></div><button onClick={() => setLocation("/")} className="inline-flex items-center gap-2 rounded-full border border-[#25202D]/15 px-4 py-2 text-sm font-semibold hover:bg-[#F6F3FA]"><ArrowLeft size={15} /> Ver site</button></header>
          {view === "content" && <ContentOverview content={content} publishedCount={publishedCount} onNew={openNew} onEdit={openEdit} onArchive={(id) => archive.mutate({ id })} />}
          {view === "editor" && <Editor draft={draft} setDraft={setDraft} editing={Boolean(editingId)} pending={save.isPending || update.isPending} onPreview={openPreview} onCancel={() => { setView("content"); setEditingId(null); setDraft(emptyDraft); }} onSubmit={submit} />}
          {view === "contacts" && <Contacts teamLeads={teamLeads} updates={updates} />}
        </main>
      </div>
    </div>
  );
}

function Gate({ title, description, action, onClick }: { title: string; description: string; action: string; onClick: () => void }) {
  return <div className="grid min-h-screen place-items-center bg-[#211A2D] p-5 text-white"><div className="max-w-md rounded-[28px] border border-white/15 bg-white/[0.06] p-8"><span className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-[#D9FF71] font-bold text-[#211A2D]">IA</span><h1 className="font-display mt-6 text-4xl font-bold tracking-[-0.06em]">{title}</h1><p className="mt-4 leading-7 text-[#CCC4D7]">{description}</p><button onClick={onClick} className="mt-7 rounded-full bg-[#D9FF71] px-5 py-3 font-semibold text-[#211A2D]">{action}</button></div></div>;
}

function SideButton({ active, icon, children, onClick }: { active?: boolean; icon: React.ReactNode; children: React.ReactNode; onClick: () => void }) {
  return <button onClick={onClick} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition ${active ? "bg-white/12 text-white" : "text-[#C3BACE] hover:bg-white/7 hover:text-white"}`}>{icon}{children}</button>;
}

function ContentOverview({ content, publishedCount, onNew, onEdit, onArchive }: { content: any[]; publishedCount: number; onNew: (type: ContentType) => void; onEdit: (item: any) => void; onArchive: (id: number) => void }) {
  const [filter, setFilter] = useState<"all" | ContentType>("all");
  const filtered = filter === "all" ? content : content.filter((item) => item.type === filter);
  return <div className="p-5 sm:p-8"><div className="grid gap-4 sm:grid-cols-3"><Metric label="Conteúdos" value={content.length} note="em todos os estados" /><Metric label="Publicados" value={publishedCount} note="visíveis no portal" /><Metric label="Rascunhos" value={content.filter((item) => item.status === "draft").length} note="prontos para revisão" /></div><div className="mt-9 rounded-[24px] border border-[#25202D]/10 bg-white"><div className="flex flex-col gap-4 border-b border-[#25202D]/10 p-5 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-display text-2xl font-bold tracking-[-0.05em]">Biblioteca editorial</h2><p className="mt-1 text-sm text-[#71687B]">Estrutura inspirada no Ghost: conteúdo, status e publicação no mesmo fluxo.</p></div><button onClick={() => onNew("news")} className="inline-flex items-center justify-center gap-2 rounded-full bg-[#211A2D] px-4 py-2.5 text-sm font-semibold text-white"><Plus size={16} /> Novo conteúdo</button></div><div className="flex flex-wrap gap-2 px-5 pt-4">{(["all", "news", "guide", "workflow"] as const).map((value) => <button key={value} onClick={() => setFilter(value)} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${filter === value ? "bg-[#EEE7F8] text-[#6526AF]" : "text-[#70677B] hover:bg-[#F4F1F7]"}`}>{value === "all" ? "Todos" : typeLabels[value]}</button>)}</div><div className="divide-y divide-[#25202D]/8">{filtered.length === 0 ? <div className="p-10 text-center text-sm text-[#72687B]">Nenhum conteúdo nesta categoria. Crie o primeiro item para começar.</div> : filtered.map((item) => <article key={item.id} className="flex flex-col gap-4 p-5 transition hover:bg-[#FCFBFD] sm:flex-row sm:items-center"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F0EBF9] text-[#7131BC]">{item.type === "news" ? <Newspaper size={18} /> : item.type === "guide" ? <FileText size={18} /> : <Workflow size={18} />}</div><button onClick={() => onEdit(item)} className="min-w-0 flex-1 text-left"><div className="flex flex-wrap items-center gap-2"><span className="font-mono-brand text-[10px] uppercase tracking-[0.12em] text-[#7F3DDB]">{typeLabels[item.type as ContentType]}</span><Status status={item.status as ContentStatus} /></div><h3 className="mt-1 truncate font-display text-lg font-bold tracking-[-0.035em]">{item.title}</h3><p className="mt-1 truncate text-sm text-[#746A7E]">{item.summary}</p></button><div className="flex shrink-0 items-center gap-2"><button onClick={() => onEdit(item)} className="rounded-lg border border-[#25202D]/12 px-3 py-2 text-xs font-semibold hover:bg-[#F5F2F8]">Editar</button>{item.status !== "archived" && <button onClick={() => onArchive(item.id)} className="rounded-lg p-2 text-[#84798E] hover:bg-[#F8EDF0] hover:text-[#B54862]" aria-label="Arquivar"><Archive size={16} /></button>}</div></article>)}</div></div></div>;
}

function Metric({ label, value, note }: { label: string; value: number; note: string }) { return <div className="rounded-[20px] border border-[#25202D]/10 bg-white p-5"><div className="font-mono-brand text-[10px] uppercase tracking-[0.13em] text-[#7F3DDB]">{label}</div><div className="font-display mt-2 text-4xl font-bold tracking-[-0.06em]">{value}</div><div className="mt-1 text-xs text-[#756B80]">{note}</div></div>; }
function Status({ status }: { status: ContentStatus }) { const style = status === "published" ? "bg-[#E2F8D9] text-[#26723B]" : status === "draft" ? "bg-[#EEE7F8] text-[#7131BC]" : "bg-[#EEECEF] text-[#726877]"; return <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${style}`}>{statusLabels[status]}</span>; }

function Editor({ draft, setDraft, editing, pending, onPreview, onCancel, onSubmit }: { draft: Draft; setDraft: React.Dispatch<React.SetStateAction<Draft>>; editing: boolean; pending: boolean; onPreview: () => void; onCancel: () => void; onSubmit: (event: FormEvent<HTMLFormElement>) => void }) {
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((current) => ({ ...current, [key]: value }));
  return <form onSubmit={onSubmit} className="p-5 sm:p-8"><div className="mx-auto max-w-6xl rounded-[24px] border border-[#25202D]/10 bg-white"><div className="flex flex-col gap-4 border-b border-[#25202D]/10 p-5 sm:flex-row sm:items-center sm:justify-between"><div className="flex flex-wrap gap-2"><select value={draft.type} onChange={(event) => set("type", event.target.value as ContentType)} className="rounded-lg border border-[#25202D]/15 px-3 py-2 text-sm font-semibold"><option value="news">News</option><option value="guide">Guia</option><option value="workflow">Workflow</option></select><select value={draft.status} onChange={(event) => set("status", event.target.value as ContentStatus)} className="rounded-lg border border-[#25202D]/15 px-3 py-2 text-sm font-semibold"><option value="draft">Salvar como rascunho</option><option value="published">Publicar agora</option><option value="archived">Arquivar</option></select></div><div className="flex flex-wrap gap-2"><button type="button" onClick={onCancel} className="rounded-full px-4 py-2 text-sm font-semibold hover:bg-[#F4F1F7]">Cancelar</button><button type="button" onClick={onPreview} className="inline-flex items-center gap-2 rounded-full border border-[#25202D]/15 px-4 py-2 text-sm font-semibold hover:bg-[#F4F1F7]"><Eye size={16} /> Ver preview</button><button disabled={pending} className="inline-flex items-center gap-2 rounded-full bg-[#211A2D] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"><Check size={16} /> {pending ? "Salvando..." : editing ? "Salvar alterações" : draft.status === "published" ? "Publicar conteúdo" : "Salvar rascunho"}</button></div></div><div className="grid lg:grid-cols-[1fr_300px]"><div className="p-5 sm:p-8"><input value={draft.title} onChange={(event) => { set("title", event.target.value); if (!editing) set("slug", slugify(event.target.value)); }} required placeholder="Título do conteúdo" className="font-display w-full border-0 bg-transparent text-4xl font-bold tracking-[-0.065em] outline-none placeholder:text-[#C8C1CF] sm:text-5xl" /><textarea value={draft.summary} onChange={(event) => set("summary", event.target.value)} required placeholder="Resumo: por que isso importa e para quem?" className="mt-6 min-h-24 w-full resize-y border-0 border-b border-[#25202D]/10 bg-transparent pb-5 text-lg leading-7 outline-none placeholder:text-[#AAA0B5]" /><textarea value={draft.body} onChange={(event) => set("body", event.target.value)} required placeholder="Escreva aqui. Use parágrafos curtos, passos claros e indique o que o leitor deve levar ao final." className="mt-7 min-h-[380px] w-full resize-y border-0 bg-transparent text-[1.02rem] leading-8 outline-none placeholder:text-[#AAA0B5]" />{draft.type === "workflow" && <section className="mt-8 space-y-5 border-t border-[#25202D]/10 pt-7"><div><div className="font-mono-brand text-[10px] uppercase tracking-[0.14em] text-[#7F3DDB]">Pacote operacional</div><h2 className="font-display mt-1 text-2xl font-bold tracking-[-0.05em]">Prompt, skill e controle de qualidade</h2></div><Field label="Prompt copiável"><textarea value={draft.promptContent} onChange={(event) => set("promptContent", event.target.value)} className="input min-h-56 resize-y font-mono-brand text-xs leading-6" placeholder="Inclua campos a preencher, instruções e formato de saída." /></Field><Field label="Skill em Markdown"><textarea value={draft.skillContent} onChange={(event) => set("skillContent", event.target.value)} className="input min-h-56 resize-y font-mono-brand text-xs leading-6" placeholder="Descreva entradas, papel da IA, revisão humana e implementação." /></Field><Field label="Ferramentas alternativas e caminhos"><textarea value={draft.toolOptions} onChange={(event) => set("toolOptions", event.target.value)} className="input min-h-40 resize-y text-sm leading-6" placeholder="Caminho mínimo, caminho integrado e alternativas por camada." /></Field><Field label="Checklist editorial"><textarea value={draft.qaChecklist} onChange={(event) => set("qaChecklist", event.target.value)} className="input min-h-32 resize-y text-sm leading-6" placeholder="Critérios de qualidade antes de publicar." /></Field></section>}</div><aside className="border-t border-[#25202D]/10 bg-[#FBFAFC] p-5 lg:border-l lg:border-t-0"><div className="font-mono-brand text-[10px] uppercase tracking-[0.14em] text-[#7F3DDB]">Detalhes</div><Field label="Slug"><input value={draft.slug} onChange={(event) => set("slug", slugify(event.target.value))} required pattern="[a-z0-9-]+" className="input" placeholder="meu-conteudo" /></Field><Field label="Categoria"><input value={draft.category} onChange={(event) => set("category", event.target.value)} required className="input" /></Field><Field label="Ferramentas"><input value={draft.tools} onChange={(event) => set("tools", event.target.value)} className="input" placeholder="ChatGPT, Notion" /></Field><Field label="Tags"><input value={draft.tags} onChange={(event) => set("tags", event.target.value)} className="input" placeholder="reuniões, escrita, revisão" /></Field><div className="grid grid-cols-2 gap-3"><Field label="Nível"><input value={draft.level} onChange={(event) => set("level", event.target.value)} className="input" /></Field><Field label="Duração"><input value={draft.duration} onChange={(event) => set("duration", event.target.value)} className="input" /></Field></div><Field label="Artefato final"><input value={draft.artifact} onChange={(event) => set("artifact", event.target.value)} className="input" /></Field><label className="mt-5 flex items-center gap-3 rounded-xl border border-[#25202D]/10 bg-white p-3 text-sm font-semibold"><input checked={draft.featured} onChange={(event) => set("featured", event.target.checked)} type="checkbox" className="h-4 w-4 accent-[#7F3DDB]" /> Destacar na listagem</label></aside></div></div></form>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) { return <label className="mt-5 block text-xs font-bold text-[#5D5368]">{label}{children}</label>; }

function Contacts({ teamLeads, updates }: { teamLeads: any[]; updates: any[] }) { return <div className="p-5 sm:p-8"><div className="grid gap-6 xl:grid-cols-2"><section className="overflow-hidden rounded-[24px] border border-[#25202D]/10 bg-white"><div className="border-b border-[#25202D]/10 p-5"><h2 className="font-display text-2xl font-bold tracking-[-0.05em]">Interesse de equipes</h2><p className="mt-1 text-sm text-[#72687B]">Solicitações de teste e contato.</p></div><div className="divide-y divide-[#25202D]/8">{teamLeads.length === 0 ? <div className="p-7 text-sm text-[#756B80]">Ainda não há pedidos de equipes.</div> : teamLeads.map((lead) => <div key={lead.id} className="p-5"><div className="font-semibold">{lead.name} <span className="font-normal text-[#756B80]">· {lead.company}</span></div><div className="mt-1 text-sm text-[#6F6579]">{lead.email} · {lead.teamSize}</div>{lead.challenge && <p className="mt-3 text-sm leading-6 text-[#544A5F]">{lead.challenge}</p>}</div>)}</div></section><section className="overflow-hidden rounded-[24px] border border-[#25202D]/10 bg-white"><div className="border-b border-[#25202D]/10 p-5"><h2 className="font-display text-2xl font-bold tracking-[-0.05em]">Pessoas que pediram atualizações</h2><p className="mt-1 text-sm text-[#72687B]">Registros do MVP; a News é a prioridade editorial atual.</p></div><div className="divide-y divide-[#25202D]/8">{updates.length === 0 ? <div className="p-7 text-sm text-[#756B80]">Nenhum registro por enquanto.</div> : updates.map((contact) => <div key={contact.id} className="flex items-center justify-between gap-3 p-5"><div><div className="font-semibold">{contact.email}</div><div className="mt-1 text-xs text-[#756B80]">Origem: {contact.source}</div></div><Status status={contact.status === "active" ? "published" : "archived"} /></div>)}</div></section></div></div>; }
