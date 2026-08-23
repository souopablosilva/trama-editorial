import { trpc } from "@/lib/trpc";
import { ArrowLeft, ArrowUpRight, Clock3, FileText, Search, SlidersHorizontal, Sparkles, Wrench } from "lucide-react";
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
  const { data: workflows, isLoading } = trpc.content.workflows.useQuery({
    category: category === "Todos" ? undefined : category,
    query: query.trim() || undefined,
  });
  const categoryCount = useMemo(() => new Set(workflows?.map((workflow) => workflow.category) ?? []).size, [workflows]);

  return (
    <div className="min-h-screen bg-[#FBF8F0] text-[#22183B]">
      <header className="border-b border-[#22183B]/10 bg-[#FBF8F0]/90 backdrop-blur">
        <div className="mx-auto flex h-[74px] max-w-[1280px] items-center justify-between px-5 lg:px-8">
          <button onClick={() => setLocation("/")} className="flex items-center gap-3 font-display text-lg font-bold tracking-[-0.055em]"><span className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-[#22183B] text-sm font-bold text-white">IA</span>Tutoriais de IA</button>
          <button onClick={() => setLocation("/")} className="inline-flex items-center gap-2 text-sm font-semibold text-[#5D526B] hover:text-[#6D26C5]"><ArrowLeft size={16} /> Início</button>
        </div>
      </header>
      <main className="mx-auto max-w-[1280px] px-5 py-14 lg:px-8 lg:py-20">
        <div className="grid gap-8 lg:grid-cols-[1fr_.8fr] lg:items-end">
          <div className="max-w-3xl"><div className="font-mono-brand text-[11px] uppercase tracking-[0.14em] text-[#7F3DDB]">Workflow Hub</div><h1 className="font-display mt-3 text-5xl font-bold leading-[0.92] tracking-[-0.07em] sm:text-6xl">Trabalho repetível.<br /><span className="text-[#7F3DDB]">Resultado melhor.</span></h1><p className="mt-5 max-w-2xl text-lg leading-8 text-[#62596E]">Escolha a área em que você trabalha e encontre processos completos, com caminhos alternativos de ferramentas, prompt copiável, skill e revisão humana explícita.</p></div>
          <aside className="rounded-[24px] bg-[#22183B] p-5 text-white"><div className="flex items-center gap-2 font-mono-brand text-[10px] uppercase tracking-[0.13em] text-[#D9FF71]"><Sparkles size={13} /> Como usar</div><p className="mt-3 text-sm leading-6 text-[#D5CDDF]">Comece pelo resultado final. Leia as entradas, escolha o caminho mínimo ou integrado e adapte o prompt ao seu contexto antes de executar.</p></aside>
        </div>
        <div className="mt-12 rounded-[24px] border border-[#22183B]/10 bg-white p-4 sm:p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"><div className="relative max-w-xl flex-1"><Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#756A81]" size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar por tarefa, resultado ou tag" className="w-full rounded-xl border border-[#22183B]/12 bg-[#FBF9FD] py-3 pl-11 pr-4 text-sm outline-none transition focus:border-[#7F3DDB] focus:ring-2 focus:ring-[#7F3DDB]/15" /></div><div className="inline-flex items-center gap-2 text-sm text-[#685F72]"><SlidersHorizontal size={16} /> {workflows?.length ?? 0} workflows em {categoryCount || 10} áreas</div></div>
          <div className="mt-4 flex gap-2 overflow-x-auto pb-1">{categories.map((item) => <button key={item} onClick={() => setCategory(item)} className={`whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-semibold transition ${category === item ? "bg-[#22183B] text-white" : "bg-[#F4F0F8] text-[#5A5067] hover:bg-[#EAE1F6]"}`}>{item}</button>)}</div>
        </div>
        {isLoading ? <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }).map((_, index) => <div key={index} className="h-72 animate-pulse rounded-[24px] bg-[#EDE7F5]" />)}</div> : workflows?.length === 0 ? <div className="mt-8 rounded-[24px] border border-dashed border-[#7F3DDB]/35 bg-[#F6F2FC] p-10 text-center"><FileText className="mx-auto text-[#7F3DDB]" size={28} /><h2 className="font-display mt-4 text-2xl font-bold tracking-[-0.045em]">A curadoria desta área está chegando.</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#655B70]">Use outra categoria ou volte em breve. A biblioteca será publicada em lotes, com revisão editorial e recursos realmente aplicáveis.</p></div> : <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{workflows?.map((workflow) => <article key={workflow.id} className="group flex min-h-[300px] flex-col rounded-[24px] border border-[#22183B]/10 bg-white p-5 transition-all hover:-translate-y-1 hover:shadow-[0_16px_30px_rgba(48,33,74,0.09)]"><div className="flex items-start justify-between gap-3"><span className="rounded-full bg-[#EEE7F8] px-2.5 py-1 font-mono-brand text-[10px] uppercase tracking-[0.1em] text-[#6D26C5]">{workflow.category}</span><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#D9FF71] text-[#22183B]"><Wrench size={17} /></span></div><h2 className="font-display mt-5 text-2xl font-bold leading-[1.04] tracking-[-0.05em]">{workflow.title}</h2><p className="mt-3 text-sm leading-6 text-[#665D72]">{workflow.summary}</p><div className="mt-auto pt-5"><div className="flex flex-wrap gap-2 border-t border-[#22183B]/10 pt-4">{tags(workflow.tags).map((tag) => <span key={tag} className="rounded-full bg-[#F5F1F9] px-2 py-1 text-[10px] font-medium text-[#655B70]">{tag}</span>)}</div><div className="mt-4 flex items-center justify-between gap-3 text-xs text-[#6D6378]"><span className="inline-flex items-center gap-1.5"><Clock3 size={13} /> {workflow.duration}</span><span className="inline-flex min-w-0 items-center gap-1.5 truncate"><FileText size={13} /> {workflow.artifact}</span></div><button onClick={() => setLocation(`/conteudo/${workflow.slug}`)} className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-[#6D26C5] group-hover:text-[#22183B]">Abrir workflow <ArrowUpRight size={16} /></button></div></article>)}</div>}
      </main>
    </div>
  );
}
