import { t } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { ArrowUpRight, Clock3, FileText, Search, SlidersHorizontal, Sparkles, Wrench } from "lucide-react";
import PublicHeader from "@/components/PublicHeader";
import { UnavailablePage, usePageAvailability } from "@/components/PageAvailability";
import { useMemo, useState } from "react";
import { useLocation } from "wouter";

const categories = [
  "Todos",
  "Marketing e Conteúdo",
  "Vendas e RevOps",
  "Produto e Pesquisa",
  "Atendimento e Sucesso do Cliente",
  "Operações e Projetos",
  "Finanças e Planejamento",
  "Jurídico, Compliance e Compras",
  "Pessoas, RH e Aprendizagem",
  "Dados, Tecnologia e Engenharia",
  "Liderança, Estratégia e Consultoria",
];

function tags(value: string) {
  return value.split(",").map((tag) => tag.trim()).filter(Boolean).slice(0, 3);
}

export default function WorkflowLibrary() {
  const [, setLocation] = useLocation();
  const [category, setCategory] = useState("Todos");
  const [query, setQuery] = useState("");
  const access = usePageAvailability("workflows");
  const { data: contextualWorkflows, isLoading } = trpc.publications.content.useQuery({ publicationSlug: "tutoriais-de-ia", type: "workflow", category: category === "Todos" ? undefined : category });
  const workflows = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("pt-BR");
    if (!normalizedQuery) return contextualWorkflows ?? [];
    return (contextualWorkflows ?? []).filter((workflow) => `${workflow.title} ${workflow.summary} ${workflow.tags}`.toLocaleLowerCase("pt-BR").includes(normalizedQuery));
  }, [contextualWorkflows, query]);
  const categoryCount = useMemo(() => new Set(workflows?.map((workflow) => workflow.category) ?? []).size, [workflows]);

  if (!access.isLoading && !access.isPublished) return <UnavailablePage pageKey="workflows" />;
  return (
    <div className="min-h-screen bg-[#FFF9ED] text-[#172126]">
      <PublicHeader />
      <main className="mx-auto max-w-[1280px] px-5 py-14 lg:px-8 lg:py-20">
        <div className="grid gap-8 lg:grid-cols-[1fr_.8fr] lg:items-end">
          <div className="max-w-3xl"><div className="font-mono-brand text-[11px] uppercase tracking-[0.14em] text-[#006D77]">{t("Workflow Hub")}</div><h1 className="font-display mt-3 text-5xl font-bold leading-[0.92] tracking-[-0.07em] sm:text-6xl">{t("Trabalho repetível.")}<br /><span className="text-[#C64C31]">{t("Resultado melhor.")}</span></h1><p className="mt-5 max-w-2xl text-lg leading-8 text-[#536168]">{t("Escolha a área em que você trabalha e encontre processos completos, com caminhos alternativos de ferramentas, prompt copiável, skill e revisão humana explícita.")}</p></div>
          <aside className="rounded-[24px] bg-[#172126] p-5 text-white"><div className="flex items-center gap-2 font-mono-brand text-[10px] uppercase tracking-[0.13em] text-[#D7F052]"><Sparkles size={13} /> {t("Como usar")}</div><p className="mt-3 text-sm leading-6 text-[#C9DDDA]">{t("Comece pelo resultado final. Leia as entradas, escolha o caminho mínimo ou integrado e adapte o prompt ao seu contexto antes de executar.")}</p></aside>
        </div>
        <div className="mt-12 rounded-[24px] border border-[#172126]/10 bg-white p-4 sm:p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"><div className="relative max-w-xl flex-1"><Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#68767B]" size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("Buscar por tarefa, resultado ou tag")} className="w-full rounded-xl border border-[#172126]/12 bg-[#FFFDF8] py-3 pl-11 pr-4 text-sm outline-none transition focus:border-[#005FCC] focus:ring-2 focus:ring-[#005FCC]/15" /></div><div className="inline-flex items-center gap-2 text-sm text-[#536168]"><SlidersHorizontal size={16} /> {workflows.length} {t("workflows em")}{categoryCount || 10} {t("áreas")}</div></div>
          <div className="mt-4 flex gap-2 overflow-x-auto pb-1">{categories.map((item) => <button key={item} onClick={() => setCategory(item)} className={`whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-semibold transition ${category === item ? "bg-[#172126] text-white" : "bg-[#F2E9D8] text-[#425057] hover:bg-[#E5DDD0]"}`}>{item}</button>)}</div>
        </div>
        {isLoading ? <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }).map((_, index) => <div key={index} className="h-72 animate-pulse rounded-[24px] bg-[#E7F1EF]" />)}</div> : workflows.length === 0 ? <div className="mt-8 rounded-[24px] border border-dashed border-[#006D77]/35 bg-[#E8F2F0] p-10 text-center"><FileText className="mx-auto text-[#006D77]" size={28} /><h2 className="font-display mt-4 text-2xl font-bold tracking-[-0.045em]">{t("A curadoria desta área está chegando.")}</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#536168]">{t("Use outra categoria ou volte em breve. A biblioteca será publicada em lotes, com revisão editorial e recursos realmente aplicáveis.")}</p></div> : <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{workflows.map((workflow) => <article key={workflow.id} className="group flex min-h-[300px] flex-col rounded-[24px] border border-[#172126]/10 bg-white p-5 transition-all hover:-translate-y-1 hover:shadow-[0_16px_30px_rgba(23,33,38,0.09)]"><div className="flex items-start justify-between gap-3"><span className="rounded-full bg-[#CBE7E4] px-2.5 py-1 font-mono-brand text-[10px] uppercase tracking-[0.1em] text-[#006D77]">{workflow.category}</span><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#D7F052] text-[#172126]"><Wrench size={17} /></span></div><h2 className="font-display mt-5 text-2xl font-bold leading-[1.04] tracking-[-0.05em]">{workflow.title}</h2><p className="mt-3 text-sm leading-6 text-[#536168]">{workflow.summary}</p><div className="mt-auto pt-5"><div className="flex flex-wrap gap-2 border-t border-[#172126]/10 pt-4">{tags(workflow.tags).map((tag) => <span key={tag} className="rounded-full bg-[#F2E9D8] px-2 py-1 text-[10px] font-medium text-[#536168]">{tag}</span>)}</div><div className="mt-4 flex items-center justify-between gap-3 text-xs text-[#536168]"><span className="inline-flex items-center gap-1.5"><Clock3 size={13} /> {workflow.duration}</span><span className="inline-flex min-w-0 items-center gap-1.5 truncate"><FileText size={13} /> {workflow.artifact}</span></div><button onClick={() => setLocation(`/tutoriaisdeia/conteudo/${workflow.slug}`)} className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-[#006D77] group-hover:text-[#172126]">{t("Abrir workflow")}<ArrowUpRight size={16} /></button></div></article>)}</div>}
      </main>
    </div>
  );
}
