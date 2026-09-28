import { t } from "@/lib/i18n";
import { ArrowLeft, CalendarClock, CheckCircle2, CircleAlert, FileText, Newspaper, PenLine, Workflow } from "lucide-react";
import { useLocation, useRoute } from "wouter";
import { trpc } from "@/lib/trpc";
import { WorkspaceMobileNav } from "@/components/WorkspaceMobileNav";
import { WorkspaceSidebar } from "@/pages/PublicationManager";

function TypeIcon({ type }: { type: string }) {
  return type === "news" ? <Newspaper size={18} /> : type === "workflow" ? <Workflow size={18} /> : <FileText size={18} />;
}

function formatSchedule(value: string | Date | null) {
  if (!value) return "Data de publicação não definida";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Data de publicação não definida" : new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeStyle: "short" }).format(date);
}

type TaskDiagnostic = {
  contentId: number;
  taskUid: string | null;
  taskState: "active" | "paused" | "missing" | "not_found" | "unavailable";
  nextExecutionAt: string | Date | null;
};

function TaskStatus({ task, loading }: { task?: TaskDiagnostic; loading: boolean }) {
  if (loading) return <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[.1em] text-[#68767B]">{t("Verificando tarefa…")}</span>;
  if (!task || task.taskState === "missing") return <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[.1em] text-[#A33F2B]"><CircleAlert size={12} /> {t("Sem tarefa vinculada")}</span>;
  if (task.taskState === "active") return <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[.1em] text-[#006D77]"><CheckCircle2 size={12} /> {t("Tarefa ativa")}{task.nextExecutionAt ? ` · ${formatSchedule(task.nextExecutionAt)}` : ""}</span>;
  if (task.taskState === "paused") return <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[.1em] text-[#A33F2B]"><CircleAlert size={12} /> {t("Tarefa pausada")}</span>;
  return <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[.1em] text-[#A33F2B]"><CircleAlert size={12} /> {t("Tarefa não confirmada")}</span>;
}

export default function PublicationSchedule() {
  const [, params] = useRoute("/:accountSlug/:publicationSlug/admin/schedule");
  const [, setLocation] = useLocation();
  const accountSlug = params?.accountSlug ?? "";
  const publicationSlug = params?.publicationSlug ?? "";
  const publication = trpc.publications.getBySlug.useQuery({ slug: publicationSlug }, { enabled: Boolean(publicationSlug) });
  const content = trpc.publications.adminContent.useQuery({ publicationSlug }, { enabled: Boolean(publicationSlug) });
  const tasks = trpc.publications.scheduleTasks.useQuery({ publicationSlug }, { enabled: Boolean(publicationSlug) });
  const scheduled = (content.data ?? []).filter((item) => item.status === "scheduled").sort((a, b) => new Date(a.scheduledFor ?? 0).getTime() - new Date(b.scheduledFor ?? 0).getTime());

  if (publication.isLoading) return <div className="min-h-screen bg-[#FFF9ED]" />;
  if (!publication.data) return <div className="grid min-h-screen place-items-center bg-[#FFF9ED] p-6"><div className="rounded-[28px] bg-white p-8 text-center"><h1 className="font-display text-3xl font-bold">{t("Publicação não encontrada")}</h1><button onClick={() => setLocation("/admin")} className="mt-5 rounded-full bg-[#006D77] px-5 py-3 text-white">{t("Voltar aos blogs")}</button></div></div>;

  return <div className="min-h-screen bg-[#F3F5F7] text-[#152133]"><div className="flex">
    <WorkspaceSidebar publication={publication.data} active="Agenda" />
    <div className="min-w-0 flex-1"><header className="flex min-h-[76px] items-center justify-between border-b border-[#152133]/10 bg-white px-5 sm:px-8"><div><div className="font-mono-brand text-[10px] uppercase tracking-[.13em] text-[#277E76]">{t("Agenda editorial")}</div><h1 className="font-display text-xl font-bold">{publication.data.name}</h1></div><div className="flex items-center gap-2"><WorkspaceMobileNav publication={publication.data} accountSlug={accountSlug} active="Agenda" /><button onClick={() => setLocation(`/${accountSlug}/${publicationSlug}/admin`)} className="inline-flex items-center gap-2 rounded-xl border border-[#152133]/15 px-4 py-2 text-sm font-semibold"><ArrowLeft size={15} /> {t("Visão geral")}</button></div></header>
    <main className="mx-auto max-w-5xl p-5 sm:p-8">
      <section className="rounded-[28px] bg-[#172126] p-7 text-white sm:p-9"><div className="inline-flex items-center gap-2 rounded-full bg-[#D7F052] px-3 py-1.5 font-mono-brand text-[10px] font-bold uppercase tracking-[.13em] text-[#172126]"><CalendarClock size={14} /> {t("Programação desta publicação")}</div><h2 className="font-display mt-5 text-4xl font-bold tracking-[-.06em]">{scheduled.length} {scheduled.length === 1 ? "conteúdo agendado" : "conteúdos agendados"}</h2><p className="mt-3 max-w-2xl text-sm leading-6 text-[#C9DDDA]">{t("A agenda mostra somente conteúdos e tarefas deste blog. Edite um item para ajustar, publicar ou cancelar o agendamento.")}</p><button onClick={() => setLocation(`/${accountSlug}/${publicationSlug}/admin/editor`)} className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-bold text-[#172126]"><PenLine size={16} /> {t("Novo conteúdo")}</button></section>
      <section className="mt-7 overflow-hidden rounded-[28px] border border-[#172126]/10 bg-white"><div className="border-b border-[#172126]/8 px-6 py-5"><h2 className="font-display text-2xl font-bold tracking-[-.04em]">{t("Próximas publicações")}</h2></div>{content.isLoading ? <div className="p-8 text-sm text-[#536168]">{t("Carregando agenda…")}</div> : scheduled.length === 0 ? <div className="p-10 text-center"><CalendarClock className="mx-auto text-[#006D77]" size={30} /><p className="mt-4 text-sm text-[#536168]">{t("Nenhuma publicação está programada neste blog.")}</p></div> : <div className="divide-y divide-[#172126]/8">{scheduled.map((item) => { const task = tasks.data?.find((candidate) => candidate.contentId === item.id) as TaskDiagnostic | undefined; return <article key={item.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center"><div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#CBE7E4] text-[#006D77]"><TypeIcon type={item.type} /></div><button onClick={() => setLocation(`/${accountSlug}/${publicationSlug}/admin/editor?contentId=${item.id}`)} className="min-w-0 flex-1 text-left"><div className="font-mono-brand text-[10px] font-bold uppercase tracking-[.12em] text-[#C64C31]">{formatSchedule(item.scheduledFor)}</div><h3 className="mt-1 truncate font-display text-xl font-bold tracking-[-.03em]">{item.title}</h3><p className="mt-1 truncate text-sm text-[#68767B]">{item.summary}</p><div className="mt-2"><TaskStatus task={task} loading={tasks.isLoading} /></div></button><button onClick={() => setLocation(`/${accountSlug}/${publicationSlug}/admin/editor?contentId=${item.id}`)} className="rounded-lg border border-[#172126]/12 px-3 py-2 text-xs font-bold hover:bg-[#F2E9D8]">{t("Editar agenda")}</button></article>; })}</div>}</section>
    </main></div>
  </div></div>;
}
