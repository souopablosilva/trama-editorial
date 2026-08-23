import { startLogin } from "@/const";
import { useAuth } from "@/_core/hooks/useAuth";
import ContentTagPicker, { type TagOption } from "@/components/ContentTagPicker";
import ToolPicker from "@/components/ContentToolPicker";
import RichContentEditor from "@/components/RichContentEditor";
import { persistContentPreview, type ContentPreview, type ContentStatus, type ContentType } from "@/lib/contentPreview";
import { serializeTags } from "@/lib/contentTags";
import { trpc } from "@/lib/trpc";
import { serializeTools } from "@/lib/workflowTools";
import { Archive, ArrowLeft, Check, ChevronDown, ChevronUp, Eye, EyeOff, FileText, LayoutDashboard, LogOut, Menu, Newspaper, PenLine, Plus, Tags, Users, Workflow } from "lucide-react";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import { useLocation } from "wouter";
import type { NavigationItemKey } from "@shared/navigation";

type Draft = ContentPreview;
type NavigationDraft = { key: NavigationItemKey; label: string; href: string; targetType: "anchor" | "route"; status: "draft" | "published"; sortOrder: number };

const emptyDraft: Draft = {
  type: "news", status: "draft", title: "", slug: "", summary: "", body: "", richContent: "", category: "Atualizações", tools: "", level: "Começando", duration: "5 min", artifact: "Leitura", promptContent: "", skillContent: "", toolOptions: "", tags: "", qaChecklist: "", featured: false,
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
  const [view, setView] = useState<"content" | "editor" | "contacts" | "tags" | "navigation">("content");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [navigationDraft, setNavigationDraft] = useState<NavigationDraft[]>([]);
  const dashboard = trpc.admin.dashboard.useQuery(undefined, { enabled: Boolean(isAuthenticated && user?.role === "admin") });
  const catalog = trpc.content.tags.useQuery(undefined, { enabled: Boolean(isAuthenticated && user?.role === "admin") });
  const navigation = trpc.admin.navigation.list.useQuery(undefined, { enabled: Boolean(isAuthenticated && user?.role === "admin") });

  const afterSave = () => {
    utils.admin.dashboard.invalidate();
    toast.success(editingId ? "Alterações salvas." : "Conteúdo criado.");
    setEditingId(null);
    setDraft(emptyDraft);
    setView("content");
  };
  const save = trpc.admin.content.create.useMutation({ onSuccess: afterSave, onError: (error) => toast.error(error.message) });
  const update = trpc.admin.content.update.useMutation({ onSuccess: afterSave, onError: (error) => toast.error(error.message) });
  const archive = trpc.admin.content.archive.useMutation({
    onSuccess: () => { utils.admin.dashboard.invalidate(); toast.success("Conteúdo arquivado."); },
    onError: (error) => toast.error(error.message),
  });
  const createTag = trpc.admin.tags.create.useMutation({
    onSuccess: () => { catalog.refetch(); toast.success("Tag adicionada ao catálogo."); },
    onError: (error) => toast.error(error.message),
  });
  const updateNavigation = trpc.admin.navigation.update.useMutation({
    onSuccess: () => { utils.navigation.list.invalidate(); utils.admin.navigation.list.invalidate(); toast.success("Menu público atualizado."); setNavigationDraft([]); },
    onError: (error) => toast.error(error.message),
  });
  const openNew = (type: ContentType = "news") => {
    setEditingId(null);
    setDraft({ ...emptyDraft, type, category: type === "news" ? "Atualizações" : type === "guide" ? "Operações" : "Workflows" });
    setView("editor");
  };
  const openEdit = (item: any) => {
    setEditingId(item.id);
    setDraft({
      type: item.type, status: item.status, title: item.title, slug: item.slug, summary: item.summary, body: item.body, richContent: item.richContent ?? "", category: item.category, tools: item.tools, level: item.level, duration: item.duration, artifact: item.artifact, promptContent: item.promptContent ?? "", skillContent: item.skillContent ?? "", toolOptions: item.toolOptions ?? "", tags: item.tags ?? "", qaChecklist: item.qaChecklist ?? "", featured: item.featured,
    });
    setView("editor");
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const content = { ...draft, tools: serializeTools(draft.tools), tags: serializeTags(draft.tags) };
    if (editingId) update.mutate({ id: editingId, content }); else save.mutate(content);
  };
  const openPreview = () => {
    const previewId = persistContentPreview({ ...draft, tools: serializeTools(draft.tools), tags: serializeTags(draft.tags) });
    window.open(`/preview/${previewId}`, "_blank", "noopener,noreferrer");
  };
  const openNavigation = () => {
    setNavigationDraft((navigation.data ?? []).map((item) => ({ ...item })).sort((a, b) => a.sortOrder - b.sortOrder) as NavigationDraft[]);
    setView("navigation");
  };

  if (loading) return <div className="min-h-screen bg-[#FFF9ED]" />;
  if (!isAuthenticated) return <Gate title="Seu espaço editorial" description="Entre para gerenciar News, guias e workflows do Tutoriais de IA." action="Entrar no backoffice" onClick={() => startLogin("/admin")} />;
  if (user?.role !== "admin") return <Gate title="Acesso restrito" description="Este backoffice é reservado para administradores do portal." action="Voltar ao site" onClick={() => setLocation("/")} />;

  const content = dashboard.data?.content ?? [];
  const teamLeads = dashboard.data?.teamLeads ?? [];
  const updates = dashboard.data?.subscribers ?? [];
  const navigationItems = navigationDraft.length ? navigationDraft : (navigation.data ?? []) as NavigationDraft[];

  return (
    <div className="min-h-screen bg-[#FFF9ED] text-[#172126]">
      <div className="grid min-h-screen lg:grid-cols-[250px_1fr]">
        <aside className="border-b border-[#172126]/10 bg-[#172126] p-5 text-white lg:border-b-0 lg:border-r">
          <button onClick={() => setLocation("/")} className="flex items-center gap-3 font-display text-lg font-bold tracking-[-0.05em]">
            <span className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-[#D7F052] text-sm font-bold text-[#172126]">IA</span>
            Tutoriais de IA
          </button>
          <div className="mt-9 font-mono-brand text-[10px] uppercase tracking-[0.14em] text-[#B7CCCA]">Publicação</div>
          <nav className="mt-3 grid gap-1">
            <SideButton active={view === "content"} icon={<LayoutDashboard size={17} />} onClick={() => setView("content")}>Visão geral</SideButton>
            <SideButton active={view === "editor"} icon={<PenLine size={17} />} onClick={() => openNew()}>Novo conteúdo</SideButton>
            <SideButton active={view === "contacts"} icon={<Users size={17} />} onClick={() => setView("contacts")}>Contatos</SideButton>
            <SideButton active={view === "tags"} icon={<Tags size={17} />} onClick={() => setView("tags")}>Catálogo de tags</SideButton>
            <SideButton active={view === "navigation"} icon={<Menu size={17} />} onClick={openNavigation}>Navegação</SideButton>
            <SideButton active={view === "tags"} icon={<Tags size={17} />} onClick={() => setView("tags")}>Catálogo de tags</SideButton>
          </nav>
          <div className="mt-9 font-mono-brand text-[10px] uppercase tracking-[0.14em] text-[#B7CCCA]">Atalhos</div>
          <nav className="mt-3 grid gap-1">
            <SideButton icon={<Newspaper size={17} />} onClick={() => openNew("news")}>Criar News</SideButton>
            <SideButton icon={<FileText size={17} />} onClick={() => openNew("guide")}>Criar guia</SideButton>
            <SideButton icon={<Workflow size={17} />} onClick={() => openNew("workflow")}>Criar workflow</SideButton>
          </nav>
          <div className="mt-10 border-t border-white/10 pt-5"><div className="text-sm font-semibold">{user?.name ?? "Administrador"}</div><button onClick={logout} className="mt-2 inline-flex items-center gap-2 text-xs text-[#B7CCCA] hover:text-[#D7F052]"><LogOut size={14} /> Sair</button></div>
        </aside>
        <main className="min-w-0">
          <header className="flex min-h-[76px] items-center justify-between border-b border-[#172126]/10 bg-white px-5 sm:px-8">
            <div><div className="font-mono-brand text-[10px] uppercase tracking-[0.13em] text-[#006D77]">Backoffice</div><h1 className="font-display text-xl font-bold tracking-[-0.04em]">{view === "content" ? "Conteúdo" : view === "editor" ? editingId ? "Editar conteúdo" : "Novo conteúdo" : view === "contacts" ? "Contatos" : view === "tags" ? "Catálogo de tags" : "Navegação"}</h1></div>
            <button onClick={() => setLocation("/")} className="inline-flex items-center gap-2 rounded-full border border-[#172126]/15 px-4 py-2 text-sm font-semibold hover:bg-[#F2E9D8]"><ArrowLeft size={15} /> Ver site</button>
          </header>
          {view === "content" && <ContentOverview content={content} publishedCount={content.filter((item: any) => item.status === "published").length} onNew={openNew} onEdit={openEdit} onArchive={(id) => archive.mutate({ id })} />}
          {view === "editor" && <Editor draft={draft} tagOptions={catalog.data ?? []} setDraft={setDraft} editing={Boolean(editingId)} pending={save.isPending || update.isPending} onPreview={openPreview} onCancel={() => { setView("content"); setEditingId(null); setDraft(emptyDraft); }} onSubmit={submit} />}
          {view === "contacts" && <Contacts teamLeads={teamLeads} updates={updates} />}
          {view === "tags" && <TagCatalog tags={catalog.data ?? []} pending={createTag.isPending} onCreate={(input) => createTag.mutate(input)} />}
          {view === "navigation" && <NavigationEditor items={navigationItems} loading={navigation.isLoading} pending={updateNavigation.isPending} onChange={setNavigationDraft} onSave={() => updateNavigation.mutate(navigationItems.map((item, index) => ({ key: item.key, status: item.status, sortOrder: (index + 1) * 10 })))} />}
          {view === "tags" && <TagCatalog tags={catalog.data ?? []} pending={createTag.isPending} onCreate={(input) => createTag.mutate(input)} />}
        </main>
      </div>
    </div>
  );
}

function Gate({ title, description, action, onClick }: { title: string; description: string; action: string; onClick: () => void }) {
  return <div className="grid min-h-screen place-items-center bg-[#172126] p-5 text-white"><div className="max-w-md rounded-[28px] border border-white/15 bg-white/[0.06] p-8"><span className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-[#D7F052] font-bold text-[#172126]">IA</span><h1 className="font-display mt-6 text-4xl font-bold tracking-[-0.06em]">{title}</h1><p className="mt-4 leading-7 text-[#C9DDDA]">{description}</p><button onClick={onClick} className="mt-7 rounded-full bg-[#C64C31] px-5 py-3 font-semibold text-white hover:bg-[#9E311F]">{action}</button></div></div>;
}

function SideButton({ active, icon, children, onClick }: { active?: boolean; icon: React.ReactNode; children: React.ReactNode; onClick: () => void }) {
  return <button onClick={onClick} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition ${active ? "bg-white/12 text-white" : "text-[#C9DDDA] hover:bg-white/7 hover:text-white"}`}>{icon}{children}</button>;
}

function Metric({ label, value, note }: { label: string; value: number; note: string }) {
  return <div className="rounded-[20px] border border-[#172126]/10 bg-white p-5"><div className="font-mono-brand text-[10px] uppercase tracking-[0.13em] text-[#006D77]">{label}</div><div className="font-display mt-2 text-4xl font-bold tracking-[-0.06em]">{value}</div><div className="mt-1 text-xs text-[#68767B]">{note}</div></div>;
}

function Status({ status }: { status: ContentStatus }) {
  const style = status === "published" ? "bg-[#E2F8D9] text-[#26723B]" : status === "draft" ? "bg-[#F8D5C8] text-[#9E311F]" : "bg-[#EEECEF] text-[#68767B]";
  return <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${style}`}>{statusLabels[status]}</span>;
}

function ContentOverview({ content, publishedCount, onNew, onEdit, onArchive }: { content: any[]; publishedCount: number; onNew: (type: ContentType) => void; onEdit: (item: any) => void; onArchive: (id: number) => void }) {
  const [filter, setFilter] = useState<"all" | ContentType>("all");
  const filtered = filter === "all" ? content : content.filter((item) => item.type === filter);
  return <div className="p-5 sm:p-8"><div className="grid gap-4 sm:grid-cols-3"><Metric label="Conteúdos" value={content.length} note="em todos os estados" /><Metric label="Publicados" value={publishedCount} note="visíveis no portal" /><Metric label="Rascunhos" value={content.filter((item) => item.status === "draft").length} note="prontos para revisão" /></div><div className="mt-9 rounded-[24px] border border-[#172126]/10 bg-white"><div className="flex flex-col gap-4 border-b border-[#172126]/10 p-5 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-display text-2xl font-bold tracking-[-0.05em]">Biblioteca editorial</h2><p className="mt-1 text-sm text-[#536168]">Estrutura inspirada no Ghost: conteúdo, status e publicação no mesmo fluxo.</p></div><button onClick={() => onNew("news")} className="inline-flex items-center justify-center gap-2 rounded-full bg-[#C64C31] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#9E311F]"><Plus size={16} /> Novo conteúdo</button></div><div className="flex flex-wrap gap-2 px-5 pt-4">{(["all", "news", "guide", "workflow"] as const).map((value) => <button key={value} onClick={() => setFilter(value)} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${filter === value ? "bg-[#CBE7E4] text-[#006D77]" : "text-[#536168] hover:bg-[#F2E9D8]"}`}>{value === "all" ? "Todos" : typeLabels[value]}</button>)}</div><div className="divide-y divide-[#172126]/8">{filtered.length === 0 ? <div className="p-10 text-center text-sm text-[#68767B]">Nenhum conteúdo nesta categoria. Crie o primeiro item para começar.</div> : filtered.map((item) => <article key={item.id} className="flex flex-col gap-4 p-5 transition hover:bg-[#FFF9ED] sm:flex-row sm:items-center"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#CBE7E4] text-[#006D77]">{item.type === "news" ? <Newspaper size={18} /> : item.type === "guide" ? <FileText size={18} /> : <Workflow size={18} />}</div><button onClick={() => onEdit(item)} className="min-w-0 flex-1 text-left"><div className="flex flex-wrap items-center gap-2"><span className="font-mono-brand text-[10px] uppercase tracking-[0.12em] text-[#006D77]">{typeLabels[item.type as ContentType]}</span><Status status={item.status as ContentStatus} /></div><h3 className="mt-1 truncate font-display text-lg font-bold tracking-[-0.035em]">{item.title}</h3><p className="mt-1 truncate text-sm text-[#68767B]">{item.summary}</p></button><div className="flex shrink-0 items-center gap-2"><button onClick={() => onEdit(item)} className="rounded-lg border border-[#172126]/12 px-3 py-2 text-xs font-semibold hover:bg-[#F2E9D8]">Editar</button>{item.status !== "archived" && <button onClick={() => onArchive(item.id)} className="rounded-lg p-2 text-[#68767B] hover:bg-[#F8E4E1] hover:text-[#A83A32]" aria-label="Arquivar"><Archive size={16} /></button>}</div></article>)}</div></div></div>;
}

function Editor({ draft, tagOptions, setDraft, editing, pending, onPreview, onCancel, onSubmit }: { draft: Draft; tagOptions: TagOption[]; setDraft: React.Dispatch<React.SetStateAction<Draft>>; editing: boolean; pending: boolean; onPreview: () => void; onCancel: () => void; onSubmit: (event: FormEvent<HTMLFormElement>) => void }) {
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((current) => ({ ...current, [key]: value }));
  return <form onSubmit={onSubmit} className="p-5 sm:p-8"><div className="mx-auto max-w-6xl rounded-[24px] border border-[#172126]/10 bg-white"><div className="flex flex-col gap-4 border-b border-[#172126]/10 p-5 sm:flex-row sm:items-center sm:justify-between"><div className="flex flex-wrap gap-2"><select value={draft.type} onChange={(event) => set("type", event.target.value as ContentType)} className="rounded-lg border border-[#172126]/15 px-3 py-2 text-sm font-semibold"><option value="news">News</option><option value="guide">Guia</option><option value="workflow">Workflow</option></select><select value={draft.status} onChange={(event) => set("status", event.target.value as ContentStatus)} className="rounded-lg border border-[#172126]/15 px-3 py-2 text-sm font-semibold"><option value="draft">Salvar como rascunho</option><option value="published">Publicar agora</option><option value="archived">Arquivar</option></select></div><div className="flex flex-wrap gap-2"><button type="button" onClick={onCancel} className="rounded-full px-4 py-2 text-sm font-semibold hover:bg-[#F2E9D8]">Cancelar</button><button type="button" onClick={onPreview} className="inline-flex items-center gap-2 rounded-full border border-[#172126]/15 px-4 py-2 text-sm font-semibold hover:bg-[#F2E9D8]"><Eye size={16} /> Ver preview</button><button disabled={pending} className="inline-flex items-center gap-2 rounded-full bg-[#C64C31] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#9E311F] disabled:opacity-60"><Check size={16} /> {pending ? "Salvando..." : editing ? "Salvar alterações" : draft.status === "published" ? "Publicar conteúdo" : "Salvar rascunho"}</button></div></div><div className="grid lg:grid-cols-[1fr_300px]"><div className="p-5 sm:p-8"><input value={draft.title} onChange={(event) => { set("title", event.target.value); if (!editing) set("slug", slugify(event.target.value)); }} required placeholder="Título do conteúdo" className="font-display w-full border-0 bg-transparent text-4xl font-bold tracking-[-0.065em] outline-none placeholder:text-[#A8A3A0] sm:text-5xl" /><textarea value={draft.summary} onChange={(event) => set("summary", event.target.value)} required placeholder="Resumo: por que isso importa e para quem?" className="mt-6 min-h-24 w-full resize-y border-0 border-b border-[#172126]/10 bg-transparent pb-5 text-lg leading-7 outline-none placeholder:text-[#A8A3A0]" /><section className="mt-7"><div className="mb-3 flex items-center justify-between gap-4"><div><div className="font-mono-brand text-[10px] uppercase tracking-[0.14em] text-[#006D77]">Corpo do post</div><p className="mt-1 text-sm text-[#68767B]">Use os controles de estrutura e mídia. Tudo aparece no Preview antes de publicar.</p></div><span className="rounded-full bg-[#E8F2F0] px-3 py-1.5 font-mono-brand text-[10px] uppercase tracking-[0.12em] text-[#006D77]">Editor rico</span></div><RichContentEditor value={draft.richContent} fallback={draft.body} onChange={(richContent, body) => setDraft((current) => ({ ...current, richContent, body }))} /></section>{draft.type === "workflow" && <section className="mt-8 space-y-5 border-t border-[#172126]/10 pt-7"><div><div className="font-mono-brand text-[10px] uppercase tracking-[0.14em] text-[#006D77]">Pacote operacional</div><h2 className="font-display mt-1 text-2xl font-bold tracking-[-0.05em]">Prompt, skill e controle de qualidade</h2></div><Field label="Prompt copiável"><textarea value={draft.promptContent} onChange={(event) => set("promptContent", event.target.value)} className="input min-h-56 resize-y font-mono-brand text-xs leading-6" placeholder="Inclua campos a preencher, instruções e formato de saída." /></Field><Field label="Skill em Markdown"><textarea value={draft.skillContent} onChange={(event) => set("skillContent", event.target.value)} className="input min-h-56 resize-y font-mono-brand text-xs leading-6" placeholder="Descreva entradas, papel da IA, revisão humana e implementação." /></Field><Field label="Ferramentas alternativas e caminhos"><textarea value={draft.toolOptions} onChange={(event) => set("toolOptions", event.target.value)} className="input min-h-40 resize-y text-sm leading-6" placeholder="Caminho mínimo, caminho integrado e alternativas por camada." /></Field><Field label="Checklist editorial"><textarea value={draft.qaChecklist} onChange={(event) => set("qaChecklist", event.target.value)} className="input min-h-32 resize-y text-sm leading-6" placeholder="Critérios de qualidade antes de publicar." /></Field></section>}</div><aside className="border-t border-[#172126]/10 bg-[#F2E9D8] p-5 lg:border-l lg:border-t-0"><div className="font-mono-brand text-[10px] uppercase tracking-[0.14em] text-[#006D77]">Detalhes</div><Field label="Slug"><input value={draft.slug} onChange={(event) => set("slug", slugify(event.target.value))} required pattern="[a-z0-9-]+" className="input" placeholder="meu-conteudo" /></Field><Field label="Categoria"><input value={draft.category} onChange={(event) => set("category", event.target.value)} required className="input" /></Field><ToolPicker value={draft.tools} onChange={(tools) => set("tools", tools)} /><ContentTagPicker value={draft.tags} options={tagOptions} onChange={(tags) => set("tags", tags)} /><div className="grid grid-cols-2 gap-3"><Field label="Nível"><input value={draft.level} onChange={(event) => set("level", event.target.value)} className="input" /></Field><Field label="Duração"><input value={draft.duration} onChange={(event) => set("duration", event.target.value)} className="input" /></Field></div><Field label="Artefato final"><input value={draft.artifact} onChange={(event) => set("artifact", event.target.value)} className="input" /></Field><label className="mt-5 flex items-center gap-3 rounded-xl border border-[#172126]/10 bg-white p-3 text-sm font-semibold"><input checked={draft.featured} onChange={(event) => set("featured", event.target.checked)} type="checkbox" className="h-4 w-4 accent-[#C64C31]" /> Destacar na listagem</label></aside></div></div></form>;
}

function TagCatalog({ tags, pending, onCreate }: { tags: TagOption[]; pending: boolean; onCreate: (input: { name: string; group: string }) => void }) {
  const [name, setName] = useState("");
  const [group, setGroup] = useState("Contexto de trabalho");
  const groups = Array.from(new Set(tags.map((tag) => tag.group))).sort((a, b) => a.localeCompare(b, "pt-BR"));
  const grouped = groups.map((groupName) => ({ group: groupName, tags: tags.filter((tag) => tag.group === groupName) }));
  const submit = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); if (!name.trim()) return; onCreate({ name, group }); setName(""); };
  return <div className="p-5 sm:p-8"><div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[.85fr_1.15fr]"><section className="rounded-[24px] border border-[#172126]/10 bg-white p-5 sm:p-6"><div className="font-mono-brand text-[10px] uppercase tracking-[0.13em] text-[#006D77]">Taxonomia editorial</div><h2 className="font-display mt-2 text-3xl font-bold tracking-[-0.055em]">Tags para selecionar, não digitar.</h2><p className="mt-3 text-sm leading-6 text-[#536168]">Cadastre as opções uma vez. No editor, autores apenas buscam e selecionam tags deste catálogo.</p><form onSubmit={submit} className="mt-6 space-y-4"><label className="block text-xs font-bold text-[#425057]">Nome da tag<input value={name} onChange={(event) => setName(event.target.value)} required className="input mt-1.5" placeholder="Ex.: Gestão de projetos" /></label><label className="block text-xs font-bold text-[#425057]">Grupo<select value={group} onChange={(event) => setGroup(event.target.value)} className="input mt-1.5"><option value="Formato">Formato</option><option value="Contexto de trabalho">Contexto de trabalho</option><option value="Capacidades">Capacidades</option><option value="Público">Público</option></select></label><button disabled={pending} className="w-full rounded-full bg-[#C64C31] px-4 py-3 text-sm font-semibold text-white hover:bg-[#9E311F] disabled:opacity-60">{pending ? "Adicionando..." : "Adicionar ao catálogo"}</button></form></section><section className="rounded-[24px] border border-[#172126]/10 bg-white p-5 sm:p-6"><div className="flex items-baseline justify-between gap-3"><div><div className="font-mono-brand text-[10px] uppercase tracking-[0.13em] text-[#006D77]">Catálogo atual</div><h2 className="font-display mt-2 text-2xl font-bold tracking-[-0.05em]">{tags.length} tags disponíveis</h2></div></div><div className="mt-5 space-y-5">{grouped.map(({ group: groupName, tags: groupTags }) => <div key={groupName}><div className="font-mono-brand text-[10px] uppercase tracking-[0.13em] text-[#68767B]">{groupName}</div><div className="mt-2 flex flex-wrap gap-2">{groupTags.map((tag) => <span key={tag.id} className="rounded-full bg-[#F2E9D8] px-3 py-1.5 text-sm font-semibold text-[#425057]">{tag.name}</span>)}</div></div>)}</div></section></div></div>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="mt-5 block text-xs font-bold text-[#425057]">{label}{children}</label>;
}

function Contacts({ teamLeads, updates }: { teamLeads: any[]; updates: any[] }) {
  return <div className="p-5 sm:p-8"><div className="grid gap-6 xl:grid-cols-2"><section className="overflow-hidden rounded-[24px] border border-[#172126]/10 bg-white"><div className="border-b border-[#172126]/10 p-5"><h2 className="font-display text-2xl font-bold tracking-[-0.05em]">Interesse de equipes</h2><p className="mt-1 text-sm text-[#536168]">Solicitações de teste e contato.</p></div><div className="divide-y divide-[#172126]/8">{teamLeads.length === 0 ? <div className="p-7 text-sm text-[#68767B]">Ainda não há pedidos de equipes.</div> : teamLeads.map((lead) => <div key={lead.id} className="p-5"><div className="font-semibold">{lead.name} <span className="font-normal text-[#68767B]">· {lead.company}</span></div><div className="mt-1 text-sm text-[#536168]">{lead.email} · {lead.teamSize}</div>{lead.challenge && <p className="mt-3 text-sm leading-6 text-[#425057]">{lead.challenge}</p>}</div>)}</div></section><section className="overflow-hidden rounded-[24px] border border-[#172126]/10 bg-white"><div className="border-b border-[#172126]/10 p-5"><h2 className="font-display text-2xl font-bold tracking-[-0.05em]">Pessoas que pediram atualizações</h2><p className="mt-1 text-sm text-[#536168]">Registros do MVP; a News é a prioridade editorial atual.</p></div><div className="divide-y divide-[#172126]/8">{updates.length === 0 ? <div className="p-7 text-sm text-[#68767B]">Nenhum registro por enquanto.</div> : updates.map((contact) => <div key={contact.id} className="flex items-center justify-between gap-3 p-5"><div><div className="font-semibold">{contact.email}</div><div className="mt-1 text-xs text-[#68767B]">Origem: {contact.source}</div></div><Status status={contact.status === "active" ? "published" : "archived"} /></div>)}</div></section></div></div>;
}

function NavigationEditor({ items, loading, pending, onChange, onSave }: { items: NavigationDraft[]; loading: boolean; pending: boolean; onChange: (items: NavigationDraft[]) => void; onSave: () => void }) {
  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target]!, next[index]!];
    onChange(next.map((item, itemIndex) => ({ ...item, sortOrder: (itemIndex + 1) * 10 })));
  };
  const toggle = (key: NavigationItemKey) => onChange(items.map((item) => item.key === key ? { ...item, status: item.status === "published" ? "draft" : "published" } : item));

  return <section className="mx-auto max-w-4xl p-5 sm:p-8"><div className="rounded-[24px] border border-[#172126]/10 bg-white"><div className="border-b border-[#172126]/10 p-5 sm:p-7"><div className="font-mono-brand text-[10px] uppercase tracking-[0.14em] text-[#006D77]">Páginas e navegação</div><h2 className="font-display mt-2 text-3xl font-bold tracking-[-0.055em]">Publique as páginas do portal.</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-[#536168]">Posts como News, guias e workflows são editoriais. Aqui você controla as páginas que organizam o portal: despublicar uma página também a retira do menu e do acesso público.</p></div>{loading ? <div className="space-y-3 p-6">{Array.from({ length: 5 }).map((_, index) => <div key={index} className="h-20 animate-pulse rounded-2xl bg-[#F2E9D8]" />)}</div> : <div className="divide-y divide-[#172126]/8">{items.map((item, index) => <article key={item.key} className={`flex flex-col gap-4 p-5 sm:flex-row sm:items-center ${item.status === "published" ? "" : "bg-[#FFF9ED]"}`}><div className="flex min-w-0 flex-1 items-center gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#CBE7E4] font-mono-brand text-xs font-bold text-[#006D77]">{index + 1}</span><div className="min-w-0"><div className="font-semibold">{item.label}</div><div className="truncate text-xs text-[#68767B]">{item.href}</div></div></div><div className="flex items-center gap-2"><button type="button" onClick={() => move(index, -1)} disabled={index === 0} className="rounded-lg border border-[#172126]/12 p-2 text-[#536168] disabled:opacity-30 hover:bg-[#F2E9D8]" aria-label={`Mover ${item.label} para cima`}><ChevronUp size={16} /></button><button type="button" onClick={() => move(index, 1)} disabled={index === items.length - 1} className="rounded-lg border border-[#172126]/12 p-2 text-[#536168] disabled:opacity-30 hover:bg-[#F2E9D8]" aria-label={`Mover ${item.label} para baixo`}><ChevronDown size={16} /></button><button type="button" onClick={() => toggle(item.key)} className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold ${item.status === "published" ? "bg-[#CBE7E4] text-[#006D77]" : "bg-[#F2E9D8] text-[#68767B]"}`} aria-pressed={item.status === "published"}>{item.status === "published" ? <Eye size={15} /> : <EyeOff size={15} />}{item.status === "published" ? "Publicada" : "Despublicada"}</button></div></article>)}</div>}<div className="flex flex-col gap-3 border-t border-[#172126]/10 bg-[#F2E9D8] p-5 sm:flex-row sm:items-center sm:justify-between"><p className="text-xs leading-5 text-[#536168]">A ordem afeta o menu desktop e celular. Páginas despublicadas deixam de aparecer no menu e exibem estado de indisponibilidade na rota pública.</p><button type="button" disabled={loading || pending || !items.length} onClick={onSave} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#C64C31] px-5 py-3 text-sm font-bold text-white hover:bg-[#9E311F] disabled:opacity-60"><Check size={16} />{pending ? "Salvando..." : "Salvar páginas"}</button></div></div></section>;
}
