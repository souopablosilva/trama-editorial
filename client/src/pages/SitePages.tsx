import { t } from "@/lib/i18n";
import { ArrowRight, BookOpen, Building2, CircleCheck, Sparkles } from "lucide-react";
import PublicHeader from "@/components/PublicHeader";
import { UnavailablePage, usePageAvailability } from "@/components/PageAvailability";
import { trpc } from "@/lib/trpc";
import { useLocation } from "wouter";

function PageLoading() {
  return <div className="min-h-screen bg-[#FFF9ED]"><PublicHeader /><main className="mx-auto max-w-[1180px] px-5 py-20 lg:px-8"><div className="h-12 max-w-xl animate-pulse rounded-xl bg-[#F2E9D8]" /><div className="mt-5 h-24 max-w-2xl animate-pulse rounded-xl bg-[#F2E9D8]" /></main></div>;
}

export function GuidesPage() {
  const access = usePageAvailability("guides");
  const [, setLocation] = useLocation();
  const guides = trpc.publications.content.useQuery({ publicationSlug: "tutoriais-de-ia", type: "guide" }, { enabled: access.isPublished });
  if (access.isLoading) return <PageLoading />;
  if (!access.isPublished) return <UnavailablePage pageKey="guides" />;
  return <div className="min-h-screen bg-[#FFF9ED] text-[#172126]"><PublicHeader /><main className="mx-auto max-w-[1180px] px-5 py-14 lg:px-8 lg:py-20"><div className="max-w-3xl"><div className="font-mono-brand text-[11px] uppercase tracking-[0.14em] text-[#006D77]">{t("Biblioteca de guias")}</div><h1 className="font-display mt-3 text-5xl font-bold leading-[0.92] tracking-[-0.07em] sm:text-6xl">{t("Aprenda IA pelo trabalho que precisa entregar.")}</h1><p className="mt-6 text-lg leading-8 text-[#536168]">{t("Posts editoriais para transformar uma tarefa específica em um resultado utilizável — com passos, ferramentas e revisão humana.")}</p></div>{guides.isLoading ? <div className="mt-12 grid gap-4 md:grid-cols-2"><div className="h-64 animate-pulse rounded-[24px] bg-[#E7F1EF]" /><div className="h-64 animate-pulse rounded-[24px] bg-[#E7F1EF]" /></div> : guides.data?.length ? <div className="mt-12 grid gap-5 md:grid-cols-2">{guides.data.map((guide) => <article key={guide.id} className="flex min-h-[250px] flex-col rounded-[24px] border border-[#172126]/10 bg-white p-6"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#CBE7E4] text-[#006D77]"><BookOpen size={19} /></span><div className="mt-6 font-mono-brand text-[10px] uppercase tracking-[0.12em] text-[#006D77]">{guide.category}</div><h2 className="font-display mt-2 text-2xl font-bold tracking-[-0.045em]">{guide.title}</h2><p className="mt-3 text-sm leading-6 text-[#536168]">{guide.summary}</p><button onClick={() => setLocation(`/tutoriaisdeia/conteudo/${guide.slug}`)} className="mt-auto inline-flex items-center gap-2 pt-6 text-sm font-bold text-[#006D77]">{t("Abrir guia")}<ArrowRight size={16} /></button></article>)}</div> : <section className="mt-12 rounded-[28px] border border-dashed border-[#006D77]/35 bg-[#E8F2F0] p-8 sm:p-12"><BookOpen size={28} className="text-[#006D77]" /><h2 className="font-display mt-5 text-3xl font-bold tracking-[-0.05em]">{t("Os primeiros guias estão em preparação.")}</h2><p className="mt-3 max-w-xl leading-7 text-[#536168]">{t("A página está publicada, mas ainda não há posts de guia publicados para exibir. Você pode criá-los no editor editorial.")}</p></section>}</main></div>;
}

export function ProPage() {
  const access = usePageAvailability("pro");
  if (access.isLoading) return <PageLoading />;
  if (!access.isPublished) return <UnavailablePage pageKey="pro" />;
  return <div className="min-h-screen bg-[#FFF9ED] text-[#172126]"><PublicHeader /><main className="mx-auto max-w-[1180px] px-5 py-14 lg:px-8 lg:py-20"><section className="rounded-[32px] bg-[#D7F052] p-7 sm:p-12"><div className="max-w-3xl"><div className="inline-flex items-center gap-2 rounded-full border border-[#172126]/15 bg-[#EFF9B8] px-3 py-1.5 font-mono-brand text-[11px] uppercase tracking-[0.12em]"><Sparkles size={13} /> {t("Tutoriais de IA Pro")}</div><h1 className="font-display mt-6 text-5xl font-bold leading-[0.92] tracking-[-0.07em] sm:text-6xl">{t("Sistemas para aplicar sem começar do zero.")}</h1><p className="mt-6 text-lg leading-8 text-[#314349]">{t("O Pro reunirá packs de workflows, templates e trilhas por função. Esta página permanece separada dos posts e pode ser publicada ou despublicada pelo backoffice.")}</p><div className="mt-9 grid gap-3 sm:grid-cols-2">{["Packs de workflow adaptáveis", "Templates e checklists", "Trilhas por função", "Atualizações de ferramentas"].map((item) => <div key={item} className="flex items-center gap-2 rounded-xl bg-white/45 p-3 text-sm font-semibold"><CircleCheck size={17} /> {item}</div>)}</div></div></section></main></div>;
}

export function TeamsPage() {
  const access = usePageAvailability("teams");
  if (access.isLoading) return <PageLoading />;
  if (!access.isPublished) return <UnavailablePage pageKey="teams" />;
  return <div className="min-h-screen bg-[#FFF9ED] text-[#172126]"><PublicHeader /><main className="mx-auto max-w-[1180px] px-5 py-14 lg:px-8 lg:py-20"><section className="grid gap-10 rounded-[32px] border border-[#172126]/10 bg-white p-7 lg:grid-cols-[1.1fr_.9fr] lg:p-12"><div><div className="font-mono-brand text-[11px] uppercase tracking-[0.14em] text-[#006D77]">{t("Para equipes")}</div><h1 className="font-display mt-3 text-5xl font-bold leading-[0.92] tracking-[-0.07em] sm:text-6xl">{t("Adoção de IA que termina em trabalho aplicado.")}</h1><p className="mt-6 text-lg leading-8 text-[#536168]">{t("Estamos preparando uma oferta para times: biblioteca por função, processos revisáveis e trilhas que conectam aprendizado à operação.")}</p></div><div className="rounded-[24px] bg-[#172126] p-7 text-white"><Building2 size={24} className="text-[#D7F052]" /><h2 className="font-display mt-6 text-3xl font-bold tracking-[-0.05em]">{t("Em construção com os primeiros times.")}</h2><p className="mt-4 leading-7 text-[#C9DDDA]">{t("A página pode ser retirada do ar a qualquer momento no backoffice, sem afetar News, guias ou workflows já publicados.")}</p></div></section></main></div>;
}
