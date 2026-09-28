import { t } from "@/lib/i18n";
import ContentTagPicker, { type TagOption } from "@/components/ContentTagPicker";
import ToolPicker from "@/components/ContentToolPicker";
import { PublicationEditorialGovernance } from "@/components/PublicationEditorialGovernance";
import RichContentEditor from "@/components/RichContentEditor";
import { persistContentPreview } from "@/lib/contentPreview";
import { checkEditorialQuality } from "@/lib/editorialQuality";
import { trpc } from "@/lib/trpc";
import { ArrowLeft, Eye, LockKeyhole, Save, Send, Settings2, X } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { toast } from "sonner";
import { useLocation, useRoute, useSearch } from "wouter";

type ContentType = "news" | "guide" | "workflow";
type ContentStatus = "draft" | "scheduled" | "published" | "archived";
type ContentAccessLevel = "public" | "member" | "pro";

const slugify = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const toLocal = (value: string | null) => value ? new Date(new Date(value).getTime() - new Date(value).getTimezoneOffset() * 60_000).toISOString().slice(0, 16) : "";
const statusOptions: Array<{ value: ContentStatus; label: string }> = [
  { value: "draft", label: "Rascunho" },
  { value: "scheduled", label: "Agendar" },
  { value: "published", label: "Publicar" },
  { value: "archived", label: "Arquivar" },
];

export default function PublicationEditor() {
  const [, params] = useRoute("/:accountSlug/:publicationSlug/admin/editor");
  const [, setLocation] = useLocation();
  const search = useSearch();
  const accountSlug = params?.accountSlug ?? "";
  const publicationSlug = params?.publicationSlug ?? "";
  const publication = trpc.publications.getBySlug.useQuery({ slug: publicationSlug }, { enabled: !!publicationSlug });
  const planAccess = trpc.publications.planAccess.useQuery({ publicationSlug }, { enabled: !!publicationSlug, retry: false });
  const catalog = trpc.publications.tags.useQuery({ publicationSlug }, { enabled: !!publicationSlug });
  const templates = trpc.publications.templates.useQuery({ publicationSlug }, { enabled: Boolean(publicationSlug && planAccess.data?.capabilities.templates) });
  const utils = trpc.useUtils();
  const [editingId, setEditingId] = useState<number | null>(null);
  const editingQuery = trpc.publications.contentForAdmin.useQuery({ publicationSlug, contentId: editingId ?? 0 }, { enabled: !!editingId && !!publicationSlug });
  const [type, setType] = useState<ContentType>("guide");
  const [status, setStatus] = useState<ContentStatus>("draft");
  const [accessLevel, setAccessLevel] = useState<ContentAccessLevel>("public");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [summary, setSummary] = useState("");
  const [body, setBody] = useState("");
  const [richContent, setRichContent] = useState("");
  const [category, setCategory] = useState("Geral");
  const [tools, setTools] = useState("");
  const [tags, setTags] = useState("");
  const [level, setLevel] = useState("Iniciante");
  const [duration, setDuration] = useState("5 min");
  const [artifact, setArtifact] = useState("Artigo");
  const [featured, setFeatured] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [scheduledFor, setScheduledFor] = useState<string | null>(null);
  const [promptContent, setPromptContent] = useState("");
  const [skillContent, setSkillContent] = useState("");
  const [toolOptions, setToolOptions] = useState("");
  const [qaChecklist, setQaChecklist] = useState("");
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [canonicalUrl, setCanonicalUrl] = useState("");
  const [socialTitle, setSocialTitle] = useState("");
  const [socialDescription, setSocialDescription] = useState("");
  const [socialImageUrl, setSocialImageUrl] = useState("");
  const [noIndex, setNoIndex] = useState(false);
  const [templateTitle, setTemplateTitle] = useState("");
  const [templateDescription, setTemplateDescription] = useState("");
  const [appliedTemplateId, setAppliedTemplateId] = useState<number | null>(null);

  useEffect(() => {
    const contentId = Number(new URLSearchParams(search).get("contentId"));
    setEditingId(contentId > 0 ? contentId : null);
  }, [search]);

  useEffect(() => {
    const content = editingQuery.data;
    if (!content) return;
    setType(content.type); setStatus(content.status); setAccessLevel(content.accessLevel ?? "public"); setTitle(content.title); setSlug(content.slug); setSummary(content.summary);
    setBody(content.body); setRichContent(content.richContent ?? ""); setCategory(content.category); setTools(content.tools);
    setTags(content.tags ?? ""); setLevel(content.level); setDuration(content.duration); setArtifact(content.artifact);
    setFeatured(content.featured); setScheduledFor(content.scheduledFor ? new Date(content.scheduledFor).toISOString() : null);
    setPromptContent(content.promptContent ?? ""); setSkillContent(content.skillContent ?? ""); setToolOptions(content.toolOptions ?? "");
    setQaChecklist(content.qaChecklist ?? ""); setSeoTitle(content.seoTitle ?? ""); setSeoDescription(content.seoDescription ?? "");
    setCanonicalUrl(content.canonicalUrl ?? ""); setSocialTitle(content.socialTitle ?? ""); setSocialDescription(content.socialDescription ?? "");
    setSocialImageUrl(content.socialImageUrl ?? ""); setNoIndex(content.noIndex ?? false);
  }, [editingQuery.data]);

  useEffect(() => {
    const templateId = Number(new URLSearchParams(search).get("templateId"));
    if (!templateId || editingId || appliedTemplateId === templateId) return;
    const template = templates.data?.find(item => item.id === templateId);
    if (!template) return;
    try {
      const snapshot = JSON.parse(template.snapshot) as Record<string, unknown>;
      if (!["news", "guide", "workflow"].includes(String(snapshot.type))) throw new Error("tipo inválido");
      setType(snapshot.type as ContentType); setStatus("draft"); setAccessLevel(snapshot.accessLevel === "member" || snapshot.accessLevel === "pro" ? snapshot.accessLevel : "public"); setTitle(typeof snapshot.title === "string" ? snapshot.title : ""); setSlug(typeof snapshot.slug === "string" ? snapshot.slug : ""); setSummary(typeof snapshot.summary === "string" ? snapshot.summary : ""); setBody(typeof snapshot.body === "string" ? snapshot.body : ""); setRichContent(typeof snapshot.richContent === "string" ? snapshot.richContent : ""); setCategory(typeof snapshot.category === "string" ? snapshot.category : "Geral"); setTools(typeof snapshot.tools === "string" ? snapshot.tools : ""); setTags(typeof snapshot.tags === "string" ? snapshot.tags : ""); setLevel(typeof snapshot.level === "string" ? snapshot.level : "Iniciante"); setDuration(typeof snapshot.duration === "string" ? snapshot.duration : "5 min"); setArtifact(typeof snapshot.artifact === "string" ? snapshot.artifact : "Artigo"); setPromptContent(typeof snapshot.promptContent === "string" ? snapshot.promptContent : ""); setSkillContent(typeof snapshot.skillContent === "string" ? snapshot.skillContent : ""); setToolOptions(typeof snapshot.toolOptions === "string" ? snapshot.toolOptions : ""); setQaChecklist(typeof snapshot.qaChecklist === "string" ? snapshot.qaChecklist : ""); setFeatured(Boolean(snapshot.featured)); setScheduledFor(null); setSeoTitle(typeof snapshot.seoTitle === "string" ? snapshot.seoTitle : ""); setSeoDescription(typeof snapshot.seoDescription === "string" ? snapshot.seoDescription : ""); setCanonicalUrl(typeof snapshot.canonicalUrl === "string" ? snapshot.canonicalUrl : ""); setSocialTitle(typeof snapshot.socialTitle === "string" ? snapshot.socialTitle : ""); setSocialDescription(typeof snapshot.socialDescription === "string" ? snapshot.socialDescription : ""); setSocialImageUrl(typeof snapshot.socialImageUrl === "string" ? snapshot.socialImageUrl : ""); setNoIndex(Boolean(snapshot.noIndex)); setAppliedTemplateId(templateId); toast.success(t("Template aplicado a este rascunho."));
    } catch { toast.error(t("Não foi possível aplicar este template.")); }
  }, [appliedTemplateId, editingId, search, templates.data]);

  const reset = () => {
    setEditingId(null); setType("guide"); setStatus("draft"); setAccessLevel("public"); setTitle(""); setSlug(""); setSummary(""); setBody(""); setRichContent("");
    setCategory("Geral"); setTools(""); setTags(""); setLevel("Iniciante"); setDuration("5 min"); setArtifact("Artigo"); setFeatured(false);
    setScheduledFor(null); setPromptContent(""); setSkillContent(""); setToolOptions(""); setQaChecklist("");
    setSeoTitle(""); setSeoDescription(""); setCanonicalUrl(""); setSocialTitle(""); setSocialDescription(""); setSocialImageUrl(""); setNoIndex(false);
  };

  const payload = { type, status, accessLevel, title, slug, summary, body: body || summary, richContent, category, tools, level, duration, artifact, promptContent, skillContent, toolOptions, tags, qaChecklist, featured, scheduledFor: status === "scheduled" ? scheduledFor : null, seoTitle: seoTitle || null, seoDescription: seoDescription || null, canonicalUrl: canonicalUrl || null, socialTitle: socialTitle || null, socialDescription: socialDescription || null, socialImageUrl: socialImageUrl || null, noIndex };
  const quality = checkEditorialQuality({ title, slug, summary, body, richContent, status: status === "published" ? "published" : "draft" });
  const saved = () => { toast.success(status === "published" ? "Conteúdo publicado." : status === "scheduled" ? "Publicação agendada." : "Alterações salvas."); utils.publications.adminContent.invalidate({ publicationSlug }); };
  const create = trpc.publications.createContent.useMutation({ onSuccess: saved, onError: error => toast.error(error.message) });
  const update = trpc.publications.updateContent.useMutation({ onSuccess: saved, onError: error => toast.error(error.message) });
  const createTemplate = trpc.publications.createTemplate.useMutation({ onSuccess: () => { toast.success(t("Template salvo neste blog.")); setTemplateTitle(""); setTemplateDescription(""); utils.publications.templates.invalidate({ publicationSlug }); }, onError: error => toast.error(error.message) });
  const submit = (event: FormEvent) => { event.preventDefault(); if ((status === "published" || status === "scheduled") && planAccess.data && !planAccess.data.emailVerified) return toast.error(t("Confirme seu e-mail para publicar")); if (quality.blocking.length) return toast.error(quality.blocking[0]); if (status === "scheduled" && !scheduledFor) return toast.error(t("Defina a data do agendamento.")); if (editingId) update.mutate({ publicationSlug, contentId: editingId, content: payload }); else create.mutate({ publicationSlug, content: payload }); };
  const saveTemplate = () => { if (!templateTitle.trim() || !templateDescription.trim()) return toast.error(t("Informe nome e descrição do template.")); createTemplate.mutate({ publicationSlug, title: templateTitle.trim(), description: templateDescription.trim(), contentType: type, snapshot: JSON.stringify({ ...payload, status: "draft", scheduledFor: null }) }); };
  const openPreview = () => {
    const previewId = persistContentPreview({ type, status, title, slug, summary, body: body || summary, richContent, category, tools, level, duration, artifact, promptContent, skillContent, toolOptions, tags, qaChecklist, featured, scheduledFor: status === "scheduled" ? scheduledFor : null });
    window.open(`/preview/${previewId}`, "_blank", "noopener,noreferrer");
  };

  const detailsFields = (<><section aria-label={t("Checklist de publicação")} data-testid="editorial-quality-checklist" className="mt-4 rounded-2xl border border-[#172126]/10 bg-white p-3"><div className="font-mono-brand text-[9px] font-bold uppercase tracking-[.13em] text-[#006D77]">{t("Checklist de publicação")}</div>{quality.blocking.length ? <div className="mt-2 space-y-1 text-xs font-semibold text-[#C64C31]">{quality.blocking.map(item => <p key={item}>• {item}</p>)}</div> : <p className="mt-2 text-xs font-semibold text-[#1E6B46]">{t("Pronto para salvar ou publicar.")}</p>}{quality.warnings.length ? <div className="mt-3 border-t border-[#172126]/8 pt-2 text-xs text-[#536168]">{quality.warnings.map(item => <p key={item}>• {item}</p>)}</div> : null}{quality.links.length ? <p className="mt-3 text-[10px] font-bold uppercase tracking-[.1em] text-[#006D77]">{quality.links.length} link{quality.links.length === 1 ? "" : "s"} analisado{quality.links.length === 1 ? "" : "s"}</p> : null}</section>{status === "scheduled" && <label className="mt-5 block text-sm font-bold">{t("Publicar em")}<input required type="datetime-local" value={toLocal(scheduledFor)} onChange={event => setScheduledFor(event.target.value ? new Date(event.target.value).toISOString() : null)} className="mt-1 w-full rounded-xl border p-2" /></label>}<Input value={slug} change={value => setSlug(slugify(value))} placeholder="Slug" /><Input value={category} change={setCategory} placeholder="Categoria" /><label className="mt-5 block text-sm font-bold">{t("Acesso do conteúdo")}<select aria-label={t("Acesso do conteúdo")} value={accessLevel} onChange={event => setAccessLevel(event.target.value as ContentAccessLevel)} className="mt-1 w-full rounded-xl border p-2 text-sm font-normal"><option value="public">{t("Público")}</option><option value="member" disabled={Boolean(planAccess.data && !planAccess.data.capabilities.proAccess)}>{t("Leitores com conta")}{planAccess.data && !planAccess.data.capabilities.proAccess ? ` · ${t("Bloqueado no Grátis")}` : ""}</option><option value="pro" disabled={Boolean(planAccess.data && !planAccess.data.capabilities.proAccess)}>{t("Leitores Pro")}{planAccess.data && !planAccess.data.capabilities.proAccess ? ` · ${t("Bloqueado no Grátis")}` : ""}</option></select></label><ToolPicker value={tools} onChange={setTools} /><ContentTagPicker value={tags} options={(catalog.data ?? []) as TagOption[]} onChange={setTags} /><Input value={level} change={setLevel} placeholder={t("Nível")} /><Input value={duration} change={setDuration} placeholder={t("Duração")} /><Input value={artifact} change={setArtifact} placeholder={t("Artefato final")} /><label className="mt-5 block"><input type="checkbox" checked={featured} onChange={event => setFeatured(event.target.checked)} /> {t("Destacar na listagem")}</label></>);

  if (!publication.data) return <div className="grid min-h-screen place-items-center bg-[#FFF9ED]">{t("Abrindo publicação…")}</div>;
  return <div className="min-h-screen bg-[#FFF9ED] text-[#172126]">
    <header className="flex min-h-[76px] items-center justify-between gap-3 border-b bg-white px-5 sm:px-8"><div className="min-w-0"><div className="font-mono-brand text-[10px] uppercase tracking-[.13em] text-[#006D77]">{t("Editor contextual")}</div><h1 className="font-display truncate text-xl font-bold">{publication.data.name}</h1></div><div className="flex items-center gap-2"><button type="button" aria-label="Detalhes" onClick={() => setDetailsOpen(true)} className="inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-bold lg:hidden"><Settings2 size={15} /><span className="hidden sm:inline">Detalhes</span><span className="sr-only sm:hidden">Detalhes</span></button><button data-testid="editor-header-submit" type="submit" form="publication-editor" disabled={create.isPending || update.isPending} className="rounded-full bg-[#C64C31] px-4 py-2 text-xs font-bold text-white disabled:opacity-50">{status === "scheduled" ? "Agendar" : "Salvar"}</button><button type="button" onClick={() => setLocation(`/${accountSlug}/${publicationSlug}/admin`)} className="rounded-full border px-4 py-2 text-sm font-semibold"><ArrowLeft size={15} className="sm:mr-2" /><span className="hidden sm:inline">Workspace</span><span className="sr-only sm:hidden">Workspace</span></button></div></header>
    <form id="publication-editor" onSubmit={submit} className="mx-auto grid max-w-7xl gap-8 p-5 lg:grid-cols-[1fr_330px] lg:p-8">
      <main className="rounded-[28px] border bg-white p-5 sm:p-8">
        <div className="flex flex-wrap justify-between gap-3"><div className="flex flex-wrap gap-2"><select value={type} onChange={event => setType(event.target.value as ContentType)} className="rounded-full border px-3 py-2 text-sm"><option value="news">News</option><option value="guide">Guia</option><option value="workflow">Workflow</option></select><div role="group" aria-label={t("Status editorial")} className="flex flex-wrap gap-1 rounded-full border border-[#172126]/12 bg-[#F8F3E8] p-1">{statusOptions.map(option => { const locked = option.value === "scheduled" && planAccess.data && !planAccess.data.capabilities.scheduling; const unverified = (option.value === "published" || option.value === "scheduled") && planAccess.data && !planAccess.data.emailVerified; return <button key={option.value} type="button" disabled={Boolean(locked || unverified)} title={locked ? t("Bloqueado no Grátis") : unverified ? t("Confirme seu e-mail para publicar") : undefined} aria-pressed={status === option.value} onClick={() => setStatus(option.value)} className={`rounded-full px-3 py-1.5 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-45 ${status === option.value ? "bg-[#006D77] text-white" : "text-[#536168] hover:bg-white"}`}>{option.label}{locked ? <LockKeyhole className="ml-1 inline" size={11} /> : null}</button>; })}</div></div><div className="flex gap-2"><button type="button" onClick={openPreview} className="inline-flex items-center gap-2 rounded-full border border-[#006D77]/30 px-3 py-2 text-xs font-bold text-[#006D77]"><Eye size={15} />{t("Ver preview")}</button>{editingId && <button type="button" onClick={reset} className="rounded-full border px-3 py-2 text-xs font-bold">Novo</button>}</div></div>
        <input required value={title} onChange={event => { setTitle(event.target.value); if (!editingId) setSlug(slugify(event.target.value)); }} placeholder={t("Título do conteúdo")} className="font-display mt-6 w-full border-b pb-3 text-4xl font-bold outline-none" />
        <textarea required value={summary} onChange={event => setSummary(event.target.value)} placeholder="Resumo" className="mt-4 min-h-24 w-full rounded-2xl border p-4" />
        <div className="mt-6"><RichContentEditor value={richContent} fallback={body || summary} publicationSlug={publicationSlug} onChange={(rich, plain) => { setRichContent(rich); setBody(plain); }} /></div>
        {type === "workflow" && <section className="mt-7 space-y-4 border-t pt-6"><h2 className="font-display text-2xl font-bold">{t("Pacote operacional")}</h2><Area label={t("Prompt copiável")} value={promptContent} change={setPromptContent} /><Area label={t("Skill em Markdown")} value={skillContent} change={setSkillContent} /><Area label={t("Ferramentas alternativas")} value={toolOptions} change={setToolOptions} /><Area label={t("Checklist editorial")} value={qaChecklist} change={setQaChecklist} /></section>}
        <details className="mt-7 rounded-2xl border p-4"><summary className="cursor-pointer font-bold">{t("Descoberta e SEO")}</summary><div className="mt-4 grid gap-3"><Input value={seoTitle} change={setSeoTitle} placeholder={t("Título SEO")} /><Area label={t("Descrição SEO")} value={seoDescription} change={setSeoDescription} /><Input value={canonicalUrl} change={setCanonicalUrl} placeholder={t("URL canônica")} /><Input value={socialTitle} change={setSocialTitle} placeholder={t("Título social")} /><Area label={t("Descrição social")} value={socialDescription} change={setSocialDescription} /><Input value={socialImageUrl} change={setSocialImageUrl} placeholder={t("Imagem social")} /><label><input type="checkbox" checked={noIndex} onChange={event => setNoIndex(event.target.checked)} /> {t("Não indexar")}</label></div><section aria-label={t("Prévia social")} data-testid="social-preview" className="mt-5 overflow-hidden rounded-2xl border border-[#172126]/12 bg-white"><div className="grid min-h-28 place-items-center bg-[#172126] text-center text-white">{socialImageUrl ? <img src={socialImageUrl} alt={t("Imagem social da publicação")} className="h-44 w-full object-cover" /> : <div><div className="font-mono-brand text-[9px] uppercase tracking-[.16em] text-[#D7F052]">{t("Prévia de compartilhamento")}</div><div className="font-display mt-1 text-xl font-bold">{publication.data.name}</div></div>}</div><div className="p-4"><div className="font-mono-brand text-[9px] uppercase tracking-[.12em] text-[#006D77]">{canonicalUrl || `example.com/content/${slug || "seu-conteudo"}`}</div><h3 className="font-display mt-2 text-xl font-bold leading-tight">{socialTitle || seoTitle || title || "Título para compartilhamento"}</h3><p className="mt-2 line-clamp-2 text-sm leading-5 text-[#536168]">{socialDescription || seoDescription || summary || "A descrição do conteúdo será exibida aqui."}</p></div></section></details>
        {planAccess.data?.capabilities.templates ? <details className="mt-5 rounded-2xl border border-[#006D77]/20 bg-[#F6FBFA] p-4"><summary className="cursor-pointer font-bold text-[#006D77]">{t("Salvar como template deste blog")}</summary><p className="mt-2 text-sm text-[#536168]">{t("Reutilize a estrutura, os metadados e os artefatos deste rascunho somente nesta publicação.")}</p><div className="mt-3 grid gap-3"><input value={templateTitle} onChange={event => setTemplateTitle(event.target.value)} placeholder={t("Nome do template")} className="rounded-xl border bg-white px-3 py-2 text-sm" /><textarea value={templateDescription} onChange={event => setTemplateDescription(event.target.value)} placeholder={t("Quando usar este template")} className="min-h-20 rounded-xl border bg-white p-3 text-sm" /><button type="button" disabled={createTemplate.isPending} onClick={saveTemplate} className="w-fit rounded-full bg-[#006D77] px-4 py-2 text-xs font-bold text-white disabled:opacity-50">{t("Salvar template")}</button></div></details> : <LockedEditorFeature label="Templates" />}
        {editingId && (planAccess.data?.capabilities.editorialGovernance ? <PublicationEditorialGovernance publicationSlug={publicationSlug} contentId={editingId} onRestored={() => { utils.publications.contentForAdmin.invalidate({ publicationSlug, contentId: editingId }); utils.publications.adminContent.invalidate({ publicationSlug }); }} /> : <LockedEditorFeature label={t("Revisões, aprovação e notas editoriais")} />)}
        <button disabled={create.isPending || update.isPending} className="mt-6 rounded-full bg-[#C64C31] px-5 py-3 font-bold text-white">{status === "published" ? <Send size={16} className="mr-2 inline" /> : <Save size={16} className="mr-2 inline" />}{status === "scheduled" ? "Agendar publicação" : "Salvar conteúdo"}</button>
      </main>
      <aside className="hidden rounded-[28px] border bg-[#F2E9D8] p-5 lg:block"><h2 className="font-display text-2xl font-bold">Detalhes</h2>{detailsFields}</aside>
      {detailsOpen ? <div className="fixed inset-0 z-50 lg:hidden"><button type="button" aria-label="Fechar detalhes" onClick={() => setDetailsOpen(false)} className="absolute inset-0 h-full w-full cursor-default bg-[#172126]/55" /><div role="dialog" aria-modal="true" aria-label="Detalhes" className="absolute inset-y-0 right-0 flex w-[320px] max-w-[88vw] flex-col overflow-y-auto bg-[#F2E9D8] p-5 shadow-2xl"><div className="mb-1 flex items-center justify-between gap-3"><h2 className="font-display text-2xl font-bold">Detalhes</h2><button type="button" aria-label="Fechar detalhes" onClick={() => setDetailsOpen(false)} className="grid size-10 shrink-0 place-items-center rounded-xl border border-[#172126]/15 bg-white"><X size={17} /></button></div>{detailsFields}</div></div> : null}
    </form>
  </div>;
}

function Input({ value, change, placeholder }: { value: string; change: (value: string) => void; placeholder: string }) { return <input value={value} onChange={event => change(event.target.value)} placeholder={placeholder} className="mt-5 w-full rounded-xl border bg-white px-3 py-2 text-sm" />; }
function Area({ label, value, change }: { label: string; value: string; change: (value: string) => void }) { return <label className="block text-sm font-bold">{label}<textarea value={value} onChange={event => change(event.target.value)} className="mt-1 min-h-28 w-full rounded-xl border p-3 font-normal" /></label>; }
function LockedEditorFeature({ label }: { label: string }) { return <section className="mt-5 flex items-center gap-3 rounded-2xl border border-[#F2A93B]/35 bg-[#FFF1D7] p-4 text-[#6F5527]"><LockKeyhole size={17} /><div><div className="text-sm font-bold">{label}</div><div className="mt-1 text-xs">{t("Disponível em um plano futuro")}</div></div></section>; }
