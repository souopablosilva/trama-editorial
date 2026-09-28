import { t } from "@/lib/i18n";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import { WorkspaceMobileNav } from "@/components/WorkspaceMobileNav";
import { WorkspaceSidebar } from "@/pages/PublicationManager";
import { ArrowLeft, Check, ChevronDown, ChevronUp, Copy, GitFork, ListTree, Plus, Route, Trash2, Workflow } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { toast } from "sonner";
import { useLocation, useRoute } from "wouter";

type PathDraft = {
  title: string;
  slug: string;
  summary: string;
  category: string;
  level: string;
  estimatedDuration: string;
  coverImageUrl: string;
  status: "draft" | "published";
  featured: boolean;
  items: Array<{ contentItemId: number; note: string }>;
};
type RelationDraft = Array<{ targetContentId: number; relationType: "next" | "deepens" | "implements" }>;
type PathRecord = Omit<PathDraft, "coverImageUrl" | "items"> & {
  id: number;
  coverImageUrl: string | null;
  items: Array<{ contentItemId: number; note: string | null }>;
};

const emptyPath: PathDraft = {
  title: "",
  slug: "",
  summary: "",
  category: "Operações",
  level: "Começando",
  estimatedDuration: "45 min",
  coverImageUrl: "",
  status: "draft",
  featured: false,
  items: [],
};

const slugify = (value: string) => value
  .normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "")
  .toLowerCase()
  .trim()
  .replace(/[^a-z0-9]+/g, "-")
  .replace(/^-|-$/g, "");

export default function PublicationPathsAdmin() {
  const [, params] = useRoute("/:accountSlug/:publicationSlug/admin/paths");
  const [, setLocation] = useLocation();
  const accountSlug = params?.accountSlug ?? "";
  const publicationSlug = params?.publicationSlug ?? "";
  const { loading, isAuthenticated } = useAuth();
  const canManage = Boolean(isAuthenticated);
  const utils = trpc.useUtils();
  const publication = trpc.publications.getBySlug.useQuery({ slug: publicationSlug }, { enabled: Boolean(publicationSlug) });
  const paths = trpc.publications.adminLearningPaths.useQuery({ publicationSlug }, { enabled: Boolean(publicationSlug && canManage) });
  const content = trpc.publications.adminContent.useQuery({ publicationSlug }, { enabled: Boolean(publicationSlug && canManage) });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [draft, setDraft] = useState<PathDraft>(emptyPath);
  const [relationSourceId, setRelationSourceId] = useState<number | null>(null);
  const relations = trpc.publications.relations.useQuery(
    { publicationSlug, sourceContentId: relationSourceId as number },
    { enabled: Boolean(publicationSlug && canManage && relationSourceId) },
  );
  const [relationDraft, setRelationDraft] = useState<RelationDraft>([]);
  const allContent = content.data ?? [];

  useEffect(() => {
    if (relations.data) {
      setRelationDraft(relations.data.map(item => ({ targetContentId: item.targetContentId, relationType: item.relationType })));
    }
  }, [relations.data]);

  const invalidate = () => {
    utils.publications.adminLearningPaths.invalidate({ publicationSlug });
    utils.publications.learningPaths.invalidate({ publicationSlug });
  };
  const reset = () => {
    setEditingId(null);
    setDraft(emptyPath);
  };
  const openEdit = (path: PathRecord) => {
    setEditingId(path.id);
    setDraft({
      title: path.title,
      slug: path.slug,
      summary: path.summary,
      category: path.category,
      level: path.level,
      estimatedDuration: path.estimatedDuration,
      coverImageUrl: path.coverImageUrl ?? "",
      status: path.status,
      featured: path.featured,
      items: path.items.map(item => ({ contentItemId: item.contentItemId, note: item.note ?? "" })),
    });
  };
  const create = trpc.publications.createLearningPath.useMutation({
    onSuccess: () => {
      toast.success(t("Trilha criada nesta publicação."));
      invalidate();
      reset();
    },
    onError: error => toast.error(error.message),
  });
  const update = trpc.publications.updateLearningPath.useMutation({
    onSuccess: () => {
      toast.success(t("Trilha atualizada."));
      invalidate();
      reset();
    },
    onError: error => toast.error(error.message),
  });
  const archive = trpc.publications.archiveLearningPath.useMutation({
    onSuccess: () => {
      toast.success(t("Trilha retirada da área pública."));
      invalidate();
    },
    onError: error => toast.error(error.message),
  });
  const duplicate = trpc.publications.duplicateLearningPath.useMutation({
    onSuccess: copy => {
      toast.success(t("Trilha duplicada como rascunho."));
      invalidate();
      const path = paths.data?.find(value => value.id === copy.id);
      if (path) openEdit(path as PathRecord);
    },
    onError: error => toast.error(error.message),
  });
  const saveRelations = trpc.publications.replaceRelations.useMutation({
    onSuccess: () => {
      toast.success(t("Relações editoriais atualizadas."));
      utils.publications.relatedContent.invalidate();
    },
    onError: error => toast.error(error.message),
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const path = {
      ...draft,
      coverImageUrl: draft.coverImageUrl || null,
      items: draft.items.map(item => ({ contentItemId: item.contentItemId, note: item.note || null })),
    };
    if (editingId) update.mutate({ publicationSlug, id: editingId, path });
    else create.mutate({ publicationSlug, path });
  };
  const moveItem = (index: number, direction: -1 | 1) => setDraft(current => {
    const next = index + direction;
    if (next < 0 || next >= current.items.length) return current;
    const items = [...current.items];
    [items[index], items[next]] = [items[next]!, items[index]!];
    return { ...current, items };
  });
  const toggleRelation = (targetContentId: number) => setRelationDraft(current => current.some(item => item.targetContentId === targetContentId)
    ? current.filter(item => item.targetContentId !== targetContentId)
    : [...current, { targetContentId, relationType: "next" }]);

  if (loading) return <div className="min-h-screen bg-[#F3F5F7]" />;
  if (!isAuthenticated) {
    return <PathsGate
      title={t("Entre para cuidar das trilhas.")}
      description={t("A curadoria editorial permanece separada em cada publicação.")}
      onLogin={() => startLogin(`/${accountSlug}/${publicationSlug}/admin/paths`)}
    />;
  }
  if (publication.isLoading) return <div className="min-h-screen bg-[#F3F5F7]" />;
  if (!publication.data) {
    return <div className="grid min-h-screen place-items-center bg-[#F3F5F7] p-6 text-[#152133]"><div className="rounded-[28px] bg-white p-8 text-center shadow-sm"><h1 className="font-display text-3xl font-bold">{t("Publicação não encontrada")}</h1><button onClick={() => setLocation("/admin")} className="mt-5 rounded-xl bg-[#277E76] px-5 py-3 font-semibold text-white">{t("Voltar às publicações")}</button></div></div>;
  }

  return <div className="min-h-screen bg-[#F3F5F7] text-[#152133]"><div className="flex"><WorkspaceSidebar publication={publication.data} active="Trilhas" /><div className="min-w-0 flex-1"><PathsHeader publicationName={publication.data.name} accountSlug={accountSlug} publication={publication.data} onBack={() => setLocation(`/${accountSlug}/${publicationSlug}/admin`)} /><main className="mx-auto max-w-7xl p-5 sm:p-8"><section className="rounded-[30px] bg-[#152133] p-7 text-white sm:p-9"><div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end"><div className="max-w-3xl"><div className="flex items-center gap-2 font-mono-brand text-[10px] uppercase tracking-[.15em] text-[#9FE7D7]"><Workflow size={16} /> {t("Curadoria editorial")}</div><h2 className="font-display mt-4 text-4xl font-bold tracking-[-.065em] sm:text-5xl">{t("Jornadas que levam da descoberta à aplicação.")}</h2><p className="mt-4 max-w-2xl text-sm leading-7 text-[#C9DDDA]">{t("Monte trilhas com conteúdos exclusivos desta publicação, ordene cada etapa e ofereça o próximo passo certo para cada pessoa leitora.")}</p></div><div className="grid grid-cols-2 gap-3"><HeroMetric label="Trilhas" value={paths.data?.length ?? 0} /><HeroMetric label="Publicadas" value={(paths.data ?? []).filter(path => path.status === "published").length} /></div></div></section>

  <div className="mt-6 grid gap-6 xl:grid-cols-[0.82fr_1.35fr]"><PathList paths={paths.data ?? []} loading={paths.isLoading} editingId={editingId} onNew={reset} onEdit={openEdit} onDuplicate={id => duplicate.mutate({ publicationSlug, id })} onArchive={id => archive.mutate({ publicationSlug, id })} duplicatePending={duplicate.isPending} archivePending={archive.isPending} /><PathEditor draft={draft} editingId={editingId} allContent={allContent} isPending={create.isPending || update.isPending} onCancel={reset} onSubmit={submit} onDraftChange={setDraft} onMoveItem={moveItem} /></div>

  <EditorialRelations allContent={allContent} relationSourceId={relationSourceId} relationDraft={relationDraft} loading={relations.isLoading} saving={saveRelations.isPending} onSourceChange={value => setRelationSourceId(value)} onToggleRelation={toggleRelation} onRelationTypeChange={(targetContentId, relationType) => setRelationDraft(current => current.map(item => item.targetContentId === targetContentId ? { ...item, relationType } : item))} onSave={() => { if (relationSourceId) saveRelations.mutate({ publicationSlug, relations: { sourceContentId: relationSourceId, targets: relationDraft } }); }} />
</main></div></div></div>;
}

function PathsGate({ title, description, onLogin }: { title: string; description: string; onLogin?: () => void }) {
  return <div className="grid min-h-screen place-items-center bg-[#101827] p-5 text-white"><div className="max-w-md rounded-[28px] border border-white/10 bg-white/[0.04] p-8"><div className="font-mono-brand text-[10px] uppercase tracking-[.16em] text-[#9FE7D7]">{t("Trama Editorial")}</div><h1 className="font-display mt-3 text-4xl font-bold tracking-[-.06em]">{title}</h1><p className="mt-3 leading-7 text-[#B9C5CF]">{description}</p>{onLogin && <button onClick={onLogin} className="mt-6 rounded-xl bg-[#5EE0C2] px-5 py-3 font-semibold text-[#0D1724]">{t("Entrar no Trama")}</button>}</div></div>;
}

function PathsHeader({ publicationName, accountSlug, publication, onBack }: { publicationName: string; accountSlug: string; publication: { name: string; slug: string }; onBack: () => void }) {
  return <header className="flex min-h-[76px] items-center justify-between border-b border-[#152133]/10 bg-white px-5 sm:px-8"><div><div className="font-mono-brand text-[10px] uppercase tracking-[.13em] text-[#277E76]">{t("Curadoria contextual")}</div><h1 className="font-display text-xl font-bold">{publicationName}</h1></div><div className="flex items-center gap-2"><WorkspaceMobileNav publication={publication} accountSlug={accountSlug} active="Trilhas" /><button type="button" onClick={onBack} className="inline-flex items-center gap-2 rounded-xl border border-[#152133]/15 px-4 py-2 text-sm font-semibold transition hover:bg-[#F3F5F7]"><ArrowLeft size={15} /> {t("Visão geral")}</button></div></header>;
}

function HeroMetric({ label, value }: { label: string; value: number }) {
  return <div className="rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3"><div className="font-mono-brand text-[9px] uppercase tracking-[.13em] text-[#9FE7D7]">{label}</div><div className="font-display mt-1 text-3xl font-bold">{value}</div></div>;
}

function PathList({ paths, loading, editingId, onNew, onEdit, onDuplicate, onArchive, duplicatePending, archivePending }: { paths: PathRecord[]; loading: boolean; editingId: number | null; onNew: () => void; onEdit: (path: PathRecord) => void; onDuplicate: (id: number) => void; onArchive: (id: number) => void; duplicatePending: boolean; archivePending: boolean }) {
  return <section className="h-fit overflow-hidden rounded-[28px] border border-[#152133]/10 bg-white"><div className="flex items-start justify-between gap-4 border-b border-[#152133]/10 p-5 sm:p-6"><div><div className="font-mono-brand text-[10px] uppercase tracking-[.13em] text-[#277E76]">{t("Biblioteca de jornadas")}</div><h2 className="font-display mt-2 text-3xl font-bold tracking-[-.05em]">{t("Trilhas editoriais")}</h2><p className="mt-2 text-sm leading-6 text-[#617084]">{t("Crie, edite ou reutilize uma sequência no blog certo.")}</p></div><button type="button" onClick={onNew} className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#277E76] px-3.5 py-2.5 text-sm font-bold text-white transition hover:bg-[#226b65]"><Plus size={16} /> Nova</button></div><div className="divide-y divide-[#152133]/8">{loading ? <div className="space-y-3 p-5"><div className="h-20 animate-pulse rounded-2xl bg-[#F3F5F7]" /><div className="h-20 animate-pulse rounded-2xl bg-[#F3F5F7]" /></div> : paths.length ? paths.map(path => <article key={path.id} className={`p-5 transition ${editingId === path.id ? "bg-[#E6F6F1]/65" : "hover:bg-[#F8FAFA]"}`}><button type="button" onClick={() => onEdit(path)} className="w-full text-left"><div className="flex items-center justify-between gap-3"><span className={`rounded-full px-2.5 py-1 font-mono-brand text-[9px] font-bold uppercase tracking-[.12em] ${path.status === "published" ? "bg-[#E6F6F1] text-[#277E76]" : "bg-[#F3F5F7] text-[#617084]"}`}>{path.status === "published" ? "Publicada" : "Rascunho"}</span><span className="text-xs font-medium text-[#617084]">{path.items.length} etapas</span></div><h3 className="font-display mt-3 text-xl font-bold tracking-[-.035em]">{path.title}</h3><p className="mt-1 line-clamp-2 text-sm leading-6 text-[#617084]">{path.summary}</p></button><div className="mt-4 flex flex-wrap gap-2"><button type="button" disabled={duplicatePending} onClick={() => onDuplicate(path.id)} className="inline-flex items-center gap-1.5 rounded-lg border border-[#277E76]/20 px-2.5 py-1.5 text-xs font-bold text-[#277E76] transition hover:bg-[#E6F6F1] disabled:opacity-50"><Copy size={13} /> {t("Duplicar como rascunho")}</button><button type="button" disabled={archivePending} onClick={() => onArchive(path.id)} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold text-[#617084] transition hover:bg-[#F8E4E1] hover:text-[#A83A32] disabled:opacity-50"><Trash2 size={13} /> Retirar</button></div></article>) : <div className="p-7"><div className="grid size-11 place-items-center rounded-xl bg-[#E6F6F1] text-[#277E76]"><ListTree size={20} /></div><h3 className="font-display mt-4 text-xl font-bold">{t("Comece uma jornada.")}</h3><p className="mt-2 text-sm leading-6 text-[#617084]">{t("A primeira trilha conecta conteúdos existentes em uma sequência útil para esta publicação.")}</p></div>}</div></section>;
}

function PathEditor({ draft, editingId, allContent, isPending, onCancel, onSubmit, onDraftChange, onMoveItem }: { draft: PathDraft; editingId: number | null; allContent: Array<{ id: number; type: string; title: string }>; isPending: boolean; onCancel: () => void; onSubmit: (event: FormEvent) => void; onDraftChange: React.Dispatch<React.SetStateAction<PathDraft>>; onMoveItem: (index: number, direction: -1 | 1) => void }) {
  const addContent = (contentItemId: number) => {
    if (!contentItemId || draft.items.some(item => item.contentItemId === contentItemId)) return;
    onDraftChange(current => ({ ...current, items: [...current.items, { contentItemId, note: "" }] }));
  };
  return <form onSubmit={onSubmit} className="overflow-hidden rounded-[28px] border border-[#152133]/10 bg-white"><div className="flex flex-col gap-4 border-b border-[#152133]/10 p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6"><div><div className="font-mono-brand text-[10px] uppercase tracking-[.13em] text-[#277E76]">{editingId ? "Edição de jornada" : "Nova jornada"}</div><h2 className="font-display mt-2 text-3xl font-bold tracking-[-.05em]">{editingId ? "Aprimore a sequência." : "Desenhe a sequência."}</h2><p className="mt-2 text-sm text-[#617084]">{t("Os módulos aceitam apenas conteúdos desta publicação.")}</p></div><div className="flex gap-2"><button type="button" onClick={onCancel} className="rounded-xl border border-[#152133]/12 px-3.5 py-2.5 text-sm font-semibold transition hover:bg-[#F3F5F7]">Limpar</button><button disabled={isPending} className="inline-flex items-center gap-2 rounded-xl bg-[#152133] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#223044] disabled:opacity-50"><Check size={16} /> {editingId ? "Salvar" : "Criar trilha"}</button></div></div><div className="space-y-6 p-5 sm:p-6"><div><label className="sr-only" htmlFor="path-title">{t("Nome da trilha")}</label><input id="path-title" value={draft.title} onChange={event => onDraftChange(current => ({ ...current, title: event.target.value, slug: editingId ? current.slug : slugify(event.target.value) }))} placeholder={t("Nome da trilha")} required className="font-display w-full border-0 border-b border-[#152133]/12 bg-transparent pb-3 text-3xl font-bold tracking-[-.045em] outline-none transition focus:border-[#277E76]" /><label className="sr-only" htmlFor="path-summary">{t("Qual transformação esta trilha entrega?")}</label><textarea id="path-summary" value={draft.summary} onChange={event => onDraftChange(current => ({ ...current, summary: event.target.value }))} placeholder={t("Qual transformação esta trilha entrega?")} required className="mt-4 min-h-24 w-full rounded-xl border border-[#152133]/12 bg-white p-3 text-sm leading-6 outline-none transition focus:border-[#277E76] focus:ring-2 focus:ring-[#E6F6F1]" /></div><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Field label="Slug" value={draft.slug} onChange={value => onDraftChange(current => ({ ...current, slug: slugify(value) }))} /><Field label="Categoria" value={draft.category} onChange={value => onDraftChange(current => ({ ...current, category: value }))} /><Field label={t("Nível")} value={draft.level} onChange={value => onDraftChange(current => ({ ...current, level: value }))} /><Field label={t("Duração")} value={draft.estimatedDuration} onChange={value => onDraftChange(current => ({ ...current, estimatedDuration: value }))} /></div><div className="flex flex-wrap gap-3"><Toggle checked={draft.status === "published"} label={t("Publicar trilha")} onChange={checked => onDraftChange(current => ({ ...current, status: checked ? "published" : "draft" }))} /><Toggle checked={draft.featured} label={t("Destacar na publicação")} onChange={featured => onDraftChange(current => ({ ...current, featured }))} /></div><section className="rounded-2xl bg-[#F3F5F7] p-4 sm:p-5"><div className="flex items-start gap-3"><span className="grid size-9 place-items-center rounded-xl bg-[#E6F6F1] text-[#277E76]"><ListTree size={18} /></span><div><div className="font-mono-brand text-[10px] uppercase tracking-[.13em] text-[#277E76]">{t("Módulos da trilha")}</div><p className="mt-1 text-sm leading-6 text-[#617084]">{t("Adicione conteúdos locais e organize a ordem de aprendizagem.")}</p></div></div><label className="sr-only" htmlFor="path-content-picker">{t("Adicionar conteúdo à trilha")}</label><select id="path-content-picker" defaultValue="" onChange={event => { addContent(Number(event.target.value)); event.currentTarget.value = ""; }} className="mt-5 w-full rounded-xl border border-[#152133]/12 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-[#277E76]"><option value="">{t("Adicionar conteúdo à trilha…")}</option>{allContent.filter(item => !draft.items.some(selected => selected.contentItemId === item.id)).map(item => <option key={item.id} value={item.id}>{item.type.toUpperCase()} · {item.title}</option>)}</select><div className="mt-3 space-y-2">{draft.items.map((item, index) => { const selected = allContent.find(contentItem => contentItem.id === item.contentItemId); return <div key={item.contentItemId} className="grid gap-3 rounded-xl border border-[#152133]/8 bg-white p-3 sm:grid-cols-[34px_1fr_auto]"><span className="flex size-8 items-center justify-center rounded-lg bg-[#E6F6F1] text-xs font-bold text-[#277E76]">{index + 1}</span><div className="min-w-0"><div className="truncate text-sm font-bold">{selected?.title ?? "Conteúdo"}</div><label className="sr-only" htmlFor={`path-note-${item.contentItemId}`}>{t("Orientação da etapa")}{index + 1}</label><input id={`path-note-${item.contentItemId}`} value={item.note} onChange={event => onDraftChange(current => ({ ...current, items: current.items.map((currentItem, currentIndex) => currentIndex === index ? { ...currentItem, note: event.target.value } : currentItem) }))} placeholder={t("Orientação opcional para esta etapa")} className="mt-1.5 w-full border-0 border-b border-[#152133]/10 bg-transparent py-1 text-xs outline-none transition focus:border-[#277E76]" /></div><div className="flex items-start gap-1"><button type="button" onClick={() => onMoveItem(index, -1)} disabled={index === 0} aria-label={t("Mover etapa para cima")} className="rounded-lg border border-[#152133]/12 p-1.5 transition hover:bg-[#F3F5F7] disabled:opacity-30"><ChevronUp size={15} /></button><button type="button" onClick={() => onMoveItem(index, 1)} disabled={index === draft.items.length - 1} aria-label={t("Mover etapa para baixo")} className="rounded-lg border border-[#152133]/12 p-1.5 transition hover:bg-[#F3F5F7] disabled:opacity-30"><ChevronDown size={15} /></button><button type="button" onClick={() => onDraftChange(current => ({ ...current, items: current.items.filter((_, currentIndex) => currentIndex !== index) }))} aria-label={t("Remover etapa")} className="rounded-lg border border-[#152133]/12 p-1.5 text-[#617084] transition hover:bg-[#F8E4E1] hover:text-[#A83A32]"><Trash2 size={15} /></button></div></div>; })}</div></section></div></form>;
}

function EditorialRelations({ allContent, relationSourceId, relationDraft, loading, saving, onSourceChange, onToggleRelation, onRelationTypeChange, onSave }: { allContent: Array<{ id: number; type: string; title: string }>; relationSourceId: number | null; relationDraft: RelationDraft; loading: boolean; saving: boolean; onSourceChange: (value: number | null) => void; onToggleRelation: (targetContentId: number) => void; onRelationTypeChange: (targetContentId: number, relationType: RelationDraft[number]["relationType"]) => void; onSave: () => void }) {
  return <section className="mt-6 overflow-hidden rounded-[28px] border border-[#152133]/10 bg-white"><div className="grid gap-5 border-b border-[#152133]/10 p-5 sm:p-6 lg:grid-cols-[1.2fr_.8fr]"><div className="flex items-start gap-3"><span className="grid size-10 place-items-center rounded-xl bg-[#E6F6F1] text-[#277E76]"><GitFork size={19} /></span><div><div className="font-mono-brand text-[10px] uppercase tracking-[.13em] text-[#277E76]">{t("Conexões de leitura")}</div><h2 className="font-display mt-2 text-3xl font-bold tracking-[-.05em]">{t("Relações editoriais")}</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-[#617084]">{t("Conecte próximos passos, aprofundamentos ou materiais de execução dentro do mesmo acervo.")}</p></div></div><label className="text-xs font-bold text-[#425057]">{t("Conteúdo de origem")}<select value={relationSourceId ?? ""} onChange={event => onSourceChange(event.target.value ? Number(event.target.value) : null)} className="mt-1.5 w-full rounded-xl border border-[#152133]/12 bg-white px-3 py-2.5 text-sm font-normal outline-none transition focus:border-[#277E76]"><option value="">{t("Escolha o conteúdo…")}</option>{allContent.map(item => <option key={item.id} value={item.id}>{item.type.toUpperCase()} · {item.title}</option>)}</select></label></div>{relationSourceId ? <div className="p-5 sm:p-6">{loading ? <div className="h-28 animate-pulse rounded-2xl bg-[#F3F5F7]" /> : <><div className="overflow-hidden rounded-2xl border border-[#152133]/10"><div className="divide-y divide-[#152133]/8">{allContent.filter(item => item.id !== relationSourceId).map(item => { const relation = relationDraft.find(current => current.targetContentId === item.id); return <label key={item.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center"><input type="checkbox" checked={Boolean(relation)} onChange={() => onToggleRelation(item.id)} className="size-4 accent-[#277E76]" /><span className="min-w-0 flex-1 truncate text-sm font-semibold">{item.title}</span>{relation && <select value={relation.relationType} onChange={event => onRelationTypeChange(item.id, event.target.value as RelationDraft[number]["relationType"])} className="rounded-lg border border-[#152133]/12 bg-white px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-[#277E76]"><option value="next">{t("Próximo passo")}</option><option value="deepens">Aprofunda</option><option value="implements">Implementa</option></select>}</label>; })}</div></div><button type="button" disabled={saving} onClick={onSave} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#277E76] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#226b65] disabled:opacity-50"><Route size={16} /> {t("Salvar relações")}</button></>}</div> : <div className="p-6 text-sm leading-6 text-[#617084]">{t("Selecione um conteúdo de origem para organizar seus próximos passos editoriais.")}</div>}</section>;
}

function Toggle({ checked, label, onChange }: { checked: boolean; label: string; onChange: (value: boolean) => void }) {
  return <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#152133]/10 bg-white px-3 py-2 text-sm font-semibold text-[#425057]"><input type="checkbox" checked={checked} onChange={event => onChange(event.target.checked)} className="size-4 accent-[#277E76]" />{label}</label>;
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <label className="text-xs font-bold text-[#425057]">{label}<input value={value} onChange={event => onChange(event.target.value)} required className="mt-1.5 w-full rounded-xl border border-[#152133]/12 bg-white px-3 py-2.5 text-sm font-normal outline-none transition focus:border-[#277E76] focus:ring-2 focus:ring-[#E6F6F1]" /></label>;
}
