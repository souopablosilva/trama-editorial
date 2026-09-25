import { t } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { ArrowLeft, ArrowRight, Route } from "lucide-react";
import { useLocation, useRoute } from "wouter";

export default function PublicationLearningPaths() {
  const [, params] = useRoute("/:accountSlug/:publicationSlug/paths");
  const [, setLocation] = useLocation();
  const accountSlug = params?.accountSlug ?? "";
  const publicationSlug = params?.publicationSlug ?? "";
  const { isAuthenticated } = useAuth();
  const publication = trpc.publications.getBySlug.useQuery({ slug: publicationSlug }, { enabled: Boolean(publicationSlug) });
  const paths = trpc.publications.learningPaths.useQuery({ publicationSlug }, { enabled: Boolean(publicationSlug) });
  if (publication.isLoading || paths.isLoading) return <div className="grid min-h-screen place-items-center bg-[#FFF9ED]"><span className="font-mono-brand text-xs uppercase tracking-[.14em] text-[#006D77]">{t("Carregando trilhas…")}</span></div>;
  if (!publication.data) return <div className="grid min-h-screen place-items-center bg-[#FFF9ED] p-5"><div className="rounded-[28px] bg-white p-8 text-center"><h1 className="font-display text-3xl font-bold">{t("Blog não encontrado")}</h1></div></div>;
  return <div className="min-h-screen bg-[#FFF9ED] text-[#172126]"><header className="flex min-h-[76px] items-center justify-between border-b border-[#172126]/10 bg-white px-5 sm:px-8"><div><div className="font-mono-brand text-[10px] uppercase tracking-[.13em] text-[#006D77]">{publication.data.name}</div><h1 className="font-display text-xl font-bold">Trilhas</h1></div><button onClick={() => setLocation(`/${accountSlug}/${publicationSlug}`)} className="inline-flex items-center gap-2 rounded-full border border-[#172126]/15 px-4 py-2 text-sm font-semibold"><ArrowLeft size={15} /> {t("Início")}</button></header><main className="mx-auto max-w-6xl p-5 sm:p-10"><div className="max-w-3xl"><div className="font-mono-brand text-[10px] uppercase tracking-[.14em] text-[#006D77]">{t("Jornadas editoriais")}</div><h2 className="font-display mt-3 text-5xl font-bold tracking-[-.07em]">{t("Aprenda por um caminho completo.")}</h2><p className="mt-5 text-lg leading-8 text-[#536168]">{t("Cada trilha reúne conteúdos deste blog em uma sequência prática e independente.")}</p></div><div className="mt-10 grid gap-5 md:grid-cols-2">{paths.data?.length ? paths.data.map(path => <article key={path.id} className="rounded-[28px] border border-[#172126]/10 bg-white p-6"><div className="flex items-center justify-between"><span className="font-mono-brand text-[10px] uppercase tracking-[.13em] text-[#006D77]">{path.level}</span><Route size={18} className="text-[#006D77]" /></div><h3 className="font-display mt-6 text-3xl font-bold tracking-[-.06em]">{path.title}</h3><p className="mt-3 text-sm leading-6 text-[#536168]">{path.summary}</p><LearningPathProgress publicationSlug={publicationSlug} slug={path.slug} isAuthenticated={isAuthenticated} /><div className="mt-6 flex items-center justify-between text-sm"><span className="font-semibold">{path.items.length} {t("etapas ·")}{path.estimatedDuration}</span><button onClick={() => setLocation(`/${accountSlug}/${publicationSlug}/paths/${path.slug}`)} className="inline-flex items-center gap-2 font-bold text-[#006D77]">Abrir <ArrowRight size={15} /></button></div></article>) : <div className="rounded-[28px] bg-[#F2E9D8] p-7 text-sm leading-6 text-[#536168]">{t("Este blog ainda não publicou trilhas. Crie a primeira jornada no backoffice contextual.")}</div>}</div></main></div>;
}

function LearningPathProgress({ publicationSlug, slug, isAuthenticated }: { publicationSlug: string; slug: string; isAuthenticated: boolean }) {
  const progress = trpc.publications.readerLearningPathProgress.useQuery({ publicationSlug, slug }, { enabled: Boolean(isAuthenticated && publicationSlug && slug) });
  if (!isAuthenticated) return <p className="mt-5 text-xs font-semibold text-[#68767B]">{t("Entre para acompanhar seu progresso.")}</p>;
  if (progress.isLoading) return <div className="mt-5 h-8 animate-pulse rounded-full bg-[#E8F2F0]" />;
  if (!progress.data?.totalItems) return null;
  return <div className="mt-5 rounded-2xl bg-[#E8F2F0] px-4 py-3"><div className="flex items-center justify-between gap-3 text-xs font-bold text-[#006D77]"><span>{t("Seu progresso")}</span><span>{progress.data.completed}/{progress.data.totalItems} {t("concluídas")}</span></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white"><div className="h-full rounded-full bg-[#006D77]" style={{ width: `${progress.data.completionRate * 100}%` }} /></div></div>;
}
