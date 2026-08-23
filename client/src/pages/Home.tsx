import { trpc } from "@/lib/trpc";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  BookOpen,
  Bot,
  Check,
  ChevronRight,
  CircleDot,
  Clock3,
  Copy,
  FileText,
  Layers3,
  Menu,
  Send,
  Sparkles,
  WandSparkles,
  X,
} from "lucide-react";
import { FormEvent, useMemo, useState } from "react";
import { toast } from "sonner";
import { useLocation } from "wouter";

const guideCategories = ["Todos", "Operações", "Marketing", "Vendas", "Pesquisa", "Produtividade"];

const guides = [
  {
    title: "Transforme reuniões em decisões, responsáveis e follow-up",
    description: "Use uma transcrição para sair da conversa com um plano claro — sem escrever tudo do zero.",
    category: "Operações",
    tool: "ChatGPT",
    time: "12 min",
    level: "Começando",
    artifact: "Template de ata",
    accent: "bg-[#F8D5C8]",
  },
  {
    title: "Encontre 30 ângulos de conteúdo no feedback dos seus clientes",
    description: "Organize comentários, objeções e elogios para construir uma pauta que parece ouvir o mercado.",
    category: "Marketing",
    tool: "Claude",
    time: "18 min",
    level: "Aplicando",
    artifact: "Matriz de pautas",
    accent: "bg-[#CBE7E4]",
  },
  {
    title: "Prepare uma reunião comercial com pesquisa que realmente ajuda",
    description: "Monte um briefing enxuto de cliente, hipótese e perguntas para entrar na conversa com contexto.",
    category: "Vendas",
    tool: "Perplexity",
    time: "15 min",
    level: "Começando",
    artifact: "Briefing comercial",
    accent: "bg-[#FCE0C7]",
  },
  {
    title: "Converta notas soltas em uma atualização semanal objetiva",
    description: "Dê estrutura ao que aconteceu, ao que importa e ao que precisa de decisão da liderança.",
    category: "Produtividade",
    tool: "Gemini",
    time: "9 min",
    level: "Começando",
    artifact: "Modelo de update",
    accent: "bg-[#D9ECEC]",
  },
  {
    title: "Pesquise concorrentes sem perder a trilha das fontes",
    description: "Crie uma tabela de evidências para diferenciar fatos, hipóteses e pontos ainda não confirmados.",
    category: "Pesquisa",
    tool: "NotebookLM",
    time: "22 min",
    level: "Aplicando",
    artifact: "Tabela de evidências",
    accent: "bg-[#F7DDE1]",
  },
  {
    title: "Transforme um processo informal em checklist de equipe",
    description: "Documente a sequência de trabalho, os pontos de revisão e os materiais que não podem faltar.",
    category: "Operações",
    tool: "Notion AI",
    time: "20 min",
    level: "Aplicando",
    artifact: "Checklist operacional",
    accent: "bg-[#F2E9D8]",
  },
];

const workflows = [
  {
    title: "A proposta que nasce da conversa de descoberta",
    context: "Vendas & consultoria",
    tools: ["ChatGPT", "Google Docs"],
    outcome: "Briefing → escopo → proposta revisada",
    color: "#F4C95D",
  },
  {
    title: "O ritual de conteúdo que começa no feedback do cliente",
    context: "Marketing & crescimento",
    tools: ["Claude", "Planilhas"],
    outcome: "Feedback → temas → calendário",
    color: "#CBE7E4",
  },
  {
    title: "A reunião que se transforma em execução compartilhada",
    context: "Operações & liderança",
    tools: ["ChatGPT", "Notion"],
    outcome: "Transcrição → decisões → donos",
    color: "#F8D5C8",
  },
];

const proBenefits = [
  "Packs de workflow para duplicar e adaptar",
  "Templates, checklists e exemplos preenchidos",
  "Trilhas práticas por função e resultado",
  "Atualizações quando ferramentas mudam",
];

export default function Home() {
  const [, setLocation] = useLocation();
  const [activeCategory, setActiveCategory] = useState("Todos");
  const [menuOpen, setMenuOpen] = useState(false);
  const [teamForm, setTeamForm] = useState({ name: "", email: "", company: "", teamSize: "", challenge: "" });
  const requestTeamContact = trpc.teams.requestContact.useMutation({
    onSuccess: () => {
      setTeamForm({ name: "", email: "", company: "", teamSize: "", challenge: "" });
      toast.success("Recebemos seu interesse. Vamos usar isso para desenhar a oferta para equipes.");
    },
    onError: (error) => toast.error(error.message),
  });

  const filteredGuides = useMemo(
    () => (activeCategory === "Todos" ? guides : guides.filter((guide) => guide.category === activeCategory)),
    [activeCategory]
  );

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    setMenuOpen(false);
  };

  const handleTeamLead = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    requestTeamContact.mutate(teamForm);
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#FFF9ED] text-[#172126]">
      <header className="sticky top-0 z-50 border-b border-[#172126]/10 bg-[#FFF9ED]/90 backdrop-blur-lg">
        <div className="mx-auto flex h-[72px] max-w-[1280px] items-center justify-between px-5 lg:px-8">
          <button onClick={() => scrollTo("inicio")} className="group flex items-center gap-3 text-left" aria-label="Ir para o início">
            <span className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-[#172126] text-sm font-bold text-white transition-transform duration-200 group-hover:-rotate-6">
              IA
            </span>
            <span className="font-display text-lg font-bold tracking-[-0.055em]">Tutoriais de IA</span>
          </button>
          <nav className="hidden items-center gap-7 text-sm font-medium text-[#425057] lg:flex">
            <button onClick={() => scrollTo("guias")} className="transition-colors hover:text-[#006D77]">Guias</button>
            <button onClick={() => setLocation("/workflows")} className="transition-colors hover:text-[#006D77]">Workflows</button>
            <button onClick={() => setLocation("/news")} className="transition-colors hover:text-[#006D77]">News</button>
            <button onClick={() => scrollTo("pro")} className="transition-colors hover:text-[#006D77]">Trilhas Pro</button>
            <button onClick={() => scrollTo("equipes")} className="transition-colors hover:text-[#006D77]">Para equipes</button>
          </nav>
          <div className="hidden items-center gap-3 lg:flex">
            <button onClick={() => setLocation("/news")} className="rounded-full px-4 py-2 text-sm font-semibold text-[#23363B] transition-colors hover:bg-[#F2E9D8]">Ler News</button>
            <button onClick={() => scrollTo("pro")} className="rounded-full bg-[#C64C31] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_5px_0_#9E311F] transition-transform duration-200 hover:-translate-y-0.5 active:translate-y-0">Conhecer o Pro</button>
          </div>
          <button onClick={() => setMenuOpen(!menuOpen)} className="rounded-lg border border-[#172126]/10 p-2 lg:hidden" aria-label="Abrir menu">
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
        {menuOpen && (
          <div className="border-t border-[#172126]/10 bg-[#FFF9ED] px-5 py-5 lg:hidden">
            <div className="flex flex-col gap-4 text-base font-medium">
              <button onClick={() => scrollTo("guias")} className="text-left">Guias</button>
              <button onClick={() => setLocation("/workflows")} className="text-left">Workflows</button>
              <button onClick={() => setLocation("/news")} className="text-left">News</button>
              <button onClick={() => scrollTo("pro")} className="text-left">Trilhas Pro</button>
              <button onClick={() => scrollTo("equipes")} className="text-left">Para equipes</button>
              <button onClick={() => setLocation("/news")} className="rounded-xl bg-[#172126] px-4 py-3 text-left text-white">Ler News</button>
            </div>
          </div>
        )}
      </header>

      <main>
        <section id="inicio" className="relative overflow-hidden bg-[#172126] pb-16 pt-16 text-white sm:pb-22 sm:pt-24">
          <div className="grid-noise absolute inset-0 opacity-70" />
          <div className="absolute -right-28 top-6 h-80 w-80 rounded-full bg-[#C64C31]/25 blur-3xl" />
          <div className="absolute -left-16 bottom-0 h-72 w-72 rounded-full bg-[#006D77]/20 blur-3xl" />
          <div className="relative mx-auto grid max-w-[1280px] gap-12 px-5 lg:grid-cols-[1.05fr_.95fr] lg:px-8">
            <div className="max-w-3xl pt-4">
              <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/7 px-3 py-1.5 font-mono-brand text-[11px] uppercase tracking-[0.12em] text-[#F8D5C8]">
                <Sparkles size={13} /> Guias para o trabalho real
              </div>
              <h1 className="font-display text-[clamp(3.05rem,7vw,6.5rem)] font-bold leading-[0.91] tracking-[-0.07em]">
                IA que vira <span className="text-[#F8D5C8]">trabalho feito.</span>
              </h1>
              <p className="mt-7 max-w-xl text-lg leading-8 text-[#D6E6E4] sm:text-xl">
                Tutoriais testados, workflows prontos e trilhas práticas para você entregar melhor — sem começar do zero toda vez.
              </p>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <button onClick={() => scrollTo("guias")} className="group inline-flex items-center justify-center gap-2 rounded-full bg-[#D7F052] px-6 py-3.5 font-semibold text-[#172126] transition-transform duration-200 hover:-translate-y-0.5 active:translate-y-0">
                  Explorar guias gratuitos <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
                </button>
                <button onClick={() => setLocation("/workflows")} className="inline-flex items-center justify-center gap-2 rounded-full border border-white/20 bg-white/5 px-6 py-3.5 font-semibold text-white transition-colors hover:bg-white/10">
                  Ver workflows <Layers3 size={18} />
                </button>
              </div>
              <div className="mt-11 flex flex-wrap gap-x-6 gap-y-3 text-sm text-[#BBD1D0]">
                <span className="inline-flex items-center gap-2"><BadgeCheck size={16} className="text-[#D7F052]" /> Em português e sem enrolação</span>
                <span className="inline-flex items-center gap-2"><BadgeCheck size={16} className="text-[#D7F052]" /> Feito para quem trabalha</span>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-[530px] self-center">
              <div className="rounded-[28px] border border-white/15 bg-[#203337]/90 p-4 shadow-2xl shadow-black/30 backdrop-blur">
                <div className="rounded-[20px] border border-white/10 bg-[#28484A] p-5 sm:p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.13em] text-[#CBE7E4]"><CircleDot size={14} /> Workflow em ação</div>
                    <span className="rounded-full bg-[#D7F052]/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-[#D7F052]">14 min</span>
                  </div>
                  <h2 className="mt-5 font-display text-2xl font-bold tracking-[-0.05em]">Da reunião à execução compartilhada</h2>
                  <div className="mt-7 space-y-3">
                    {[
                      ["1", "Transcrição", "O que realmente foi decidido?"],
                      ["2", "Estrutura", "Organize decisões, donos e prazos."],
                      ["3", "Revisão", "Cheque o que precisa de contexto humano."],
                    ].map(([number, title, text], index) => (
                      <div key={title} className="group flex items-center gap-4 rounded-2xl border border-white/8 bg-white/[0.035] p-3.5 transition-colors hover:bg-white/[0.07]">
                        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-mono-brand text-xs ${index === 2 ? "bg-[#D7F052] text-[#172126]" : "bg-white/10 text-[#E3F0EE]"}`}>{number}</span>
                        <span className="min-w-0"><span className="block text-sm font-semibold">{title}</span><span className="block truncate text-xs text-[#BED3D2]">{text}</span></span>
                        {index < 2 && <ChevronRight size={16} className="ml-auto text-[#F8D5C8]" />}
                        {index === 2 && <Check size={16} className="ml-auto text-[#D7F052]" />}
                      </div>
                    ))}
                  </div>
                  <div className="mt-5 flex items-center justify-between rounded-xl bg-[#172126] px-4 py-3 text-sm">
                    <span className="text-[#B8D0CE]">Artefato final</span><span className="font-semibold text-white">Ata + plano de ação</span>
                  </div>
                </div>
              </div>
              <div className="absolute -bottom-8 -left-5 hidden rounded-2xl border border-[#172126]/10 bg-[#FFF9ED] p-3.5 text-[#172126] shadow-xl sm:flex sm:items-center sm:gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#CBE7E4]"><WandSparkles size={17} /></span>
                <span><span className="block text-xs text-[#536168]">Você leva</span><span className="block text-sm font-bold">Template duplicável</span></span>
              </div>
            </div>
          </div>
        </section>

        <section className="border-b border-[#172126]/10 bg-[#F2E9D8] py-5">
          <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4 px-5 lg:px-8">
            <span className="font-mono-brand text-[11px] uppercase tracking-[0.13em] text-[#536168]">Comece pelo resultado que você quer criar</span>
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-[#23363B]">
              <span>Reuniões → ação</span><span className="text-[#C64C31]">/</span><span>Conteúdo → pauta</span><span className="text-[#C64C31]">/</span><span>Pesquisa → decisão</span>
            </div>
          </div>
        </section>

        <section id="guias" className="mx-auto max-w-[1280px] px-5 py-20 lg:px-8 lg:py-28">
          <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <div className="font-mono-brand text-[11px] uppercase tracking-[0.14em] text-[#006D77]">Biblioteca aberta</div>
              <h2 className="font-display mt-3 text-4xl font-bold tracking-[-0.065em] sm:text-5xl">Guias para parar de improvisar.</h2>
              <p className="mt-4 text-lg leading-7 text-[#536168]">Cada guia existe para resolver uma tarefa específica — e terminar com algo que você pode usar hoje.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {guideCategories.map((category) => (
                <button key={category} onClick={() => setActiveCategory(category)} className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${activeCategory === category ? "bg-[#172126] text-white" : "border border-[#172126]/10 bg-white text-[#425057] hover:border-[#006D77]/50"}`}>{category}</button>
              ))}
            </div>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredGuides.map((guide) => (
              <article key={guide.title} className="group flex min-h-[315px] flex-col rounded-[24px] border border-[#172126]/10 bg-white p-5 transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_16px_30px_rgba(23,33,38,0.09)]">
                <div className="flex items-start justify-between gap-4">
                  <span className={`flex h-12 w-12 items-center justify-center rounded-[15px] ${guide.accent}`}><BookOpen size={21} /></span>
                  <span className="font-mono-brand rounded-full border border-[#172126]/10 px-2.5 py-1 text-[10px] uppercase tracking-wide text-[#536168]">{guide.category}</span>
                </div>
                <h3 className="font-display mt-6 text-2xl font-bold leading-[1.05] tracking-[-0.045em]">{guide.title}</h3>
                <p className="mt-3 text-sm leading-6 text-[#536168]">{guide.description}</p>
                <div className="mt-auto pt-5">
                  <div className="flex flex-wrap gap-x-3 gap-y-2 border-t border-[#172126]/10 pt-4 text-xs font-medium text-[#536168]">
                    <span className="inline-flex items-center gap-1.5"><Bot size={13} /> {guide.tool}</span><span className="inline-flex items-center gap-1.5"><Clock3 size={13} /> {guide.time}</span><span>{guide.level}</span>
                  </div>
                  <button onClick={() => toast.info("Este guia faz parte do catálogo de validação. A página detalhada entra no próximo ciclo.")} className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-[#006D77] transition-colors hover:text-[#172126]">Ver guia <ArrowUpRight size={16} /></button>
                </div>
              </article>
            ))}
          </div>
          <div className="mt-7 flex items-center justify-between rounded-2xl border border-dashed border-[#006D77]/35 bg-[#E8F2F0] px-5 py-4 text-sm text-[#425057]">
            <span className="flex items-center gap-2"><FileText size={16} className="text-[#006D77]" /> Em cada guia: passos, ferramentas, tempo, artefato e revisão humana.</span>
            <button onClick={() => setLocation("/news")} className="hidden font-semibold text-[#006D77] hover:underline sm:block">Ler News</button>
          </div>
        </section>

        <section id="workflows" className="bg-[#E7F1EF] py-20 lg:py-28">
          <div className="mx-auto max-w-[1280px] px-5 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-[.82fr_1.18fr] lg:items-end">
              <div>
                <div className="font-mono-brand text-[11px] uppercase tracking-[0.14em] text-[#006D77]">Workflow Hub</div>
                <h2 className="font-display mt-3 text-4xl font-bold tracking-[-0.065em] sm:text-5xl">Não é um prompt. É um jeito melhor de trabalhar.</h2>
                <p className="mt-5 max-w-xl text-lg leading-7 text-[#536168]">Workflows conectam o contexto, a ferramenta, a revisão e o resultado. Nós começamos com casos editoriais para você adaptar ao seu fluxo.</p>
                <button onClick={() => toast.info("A submissão de workflows será aberta depois da curadoria editorial inicial.")} className="mt-7 inline-flex items-center gap-2 rounded-full border border-[#172126]/15 bg-white px-5 py-3 text-sm font-bold text-[#23363B] transition-transform hover:-translate-y-0.5">Quero compartilhar um workflow <Send size={16} /></button>
              </div>
              <div className="grid gap-3">
                {workflows.map((workflow, index) => (
                  <article key={workflow.title} className="group relative overflow-hidden rounded-[20px] bg-[#172126] p-5 text-white shadow-lg transition-transform duration-200 hover:-translate-y-1" style={{ marginLeft: `${index * 2}%` }}>
                    <span className="absolute right-0 top-0 h-20 w-20 rounded-full blur-2xl" style={{ backgroundColor: workflow.color, opacity: 0.45 }} />
                    <div className="relative flex gap-4">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold" style={{ backgroundColor: workflow.color, color: "#172126" }}>0{index + 1}</span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-col justify-between gap-2 sm:flex-row"><span className="font-mono-brand text-[10px] uppercase tracking-[0.12em] text-[#CBE7E4]">{workflow.context}</span><span className="text-xs text-[#D7F052]">Workflow editorial</span></div>
                        <h3 className="font-display mt-2 text-xl font-bold tracking-[-0.04em]">{workflow.title}</h3>
                        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-[#D5E5E2]">{workflow.tools.map((tool) => <span key={tool} className="rounded-full border border-white/15 px-2.5 py-1">{tool}</span>)}<span className="ml-1 text-white/55">→</span><span className="font-medium text-white">{workflow.outcome}</span></div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="pro" className="mx-auto max-w-[1280px] px-5 py-20 lg:px-8 lg:py-28">
          <div className="rounded-[32px] bg-[#D7F052] p-6 sm:p-9 lg:p-12">
            <div className="grid gap-10 lg:grid-cols-[1.05fr_.95fr] lg:items-center">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-[#172126]/15 bg-[#EFF9B8] px-3 py-1.5 font-mono-brand text-[11px] uppercase tracking-[0.12em]"><Sparkles size={13} /> Tutoriais de IA Pro</div>
                <h2 className="font-display mt-5 max-w-xl text-4xl font-bold leading-[0.95] tracking-[-0.065em] sm:text-5xl">Pare de adaptar tudo do zero.</h2>
                <p className="mt-5 max-w-xl text-lg leading-7 text-[#314349]">O Pro transforma bons guias em sistemas que você pode duplicar, revisar e colocar para rodar no trabalho.</p>
                <div className="mt-7 grid gap-3 sm:grid-cols-2">
                  {proBenefits.map((benefit) => <div key={benefit} className="flex items-start gap-2 text-sm font-semibold leading-5"><Check size={17} className="mt-0.5 shrink-0" /> {benefit}</div>)}
                </div>
              </div>
              <div className="rounded-[24px] bg-[#172126] p-6 text-white shadow-xl">
                <div className="font-mono-brand text-[10px] uppercase tracking-[0.13em] text-[#D7F052]">Primeiro pack</div>
                <h3 className="font-display mt-3 text-3xl font-bold leading-[0.98] tracking-[-0.055em]">Sistema de reuniões que viram execução.</h3>
                <p className="mt-4 text-sm leading-6 text-[#C9DDDA]">Pauta, decisões, follow-up, responsáveis e ritual semanal — para você nunca mais sair de uma reunião com “depois a gente vê”.</p>
                <div className="mt-6 flex items-center gap-2 border-t border-white/15 pt-5 text-sm text-[#E2F0ED]"><Copy size={16} className="text-[#D7F052]" /> 6 templates duplicáveis incluídos</div>
                <button onClick={() => setLocation("/news")} className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-bold text-[#172126] transition-transform hover:-translate-y-0.5">Acompanhar as News <ArrowRight size={16} /></button>
              </div>
            </div>
          </div>
        </section>

        <section id="equipes" className="border-y border-[#172126]/10 bg-white py-20 lg:py-28">
          <div className="mx-auto grid max-w-[1280px] gap-10 px-5 lg:grid-cols-[.85fr_1.15fr] lg:px-8">
            <div>
              <div className="font-mono-brand text-[11px] uppercase tracking-[0.14em] text-[#006D77]">Para equipes</div>
              <h2 className="font-display mt-3 text-4xl font-bold tracking-[-0.065em] sm:text-5xl">A IA só vira valor quando o time consegue usar.</h2>
              <p className="mt-5 text-lg leading-7 text-[#536168]">Estamos desenhando uma oferta para equipes que combina casos de uso por função, práticas seguras e trilhas de aplicação no dia a dia.</p>
              <div className="mt-7 space-y-3 text-sm font-medium text-[#314349]">
                <div className="flex gap-3"><span className="mt-0.5 text-[#006D77]"><Check size={17} /></span> Biblioteca por função, não por ferramenta.</div>
                <div className="flex gap-3"><span className="mt-0.5 text-[#006D77]"><Check size={17} /></span> Workflows com ponto explícito de revisão humana.</div>
                <div className="flex gap-3"><span className="mt-0.5 text-[#006D77]"><Check size={17} /></span> Treinamento que termina em processo aplicado.</div>
              </div>
            </div>
            <form onSubmit={handleTeamLead} className="rounded-[26px] border border-[#172126]/10 bg-[#FFF9ED] p-5 sm:p-7">
              <div className="mb-5"><h3 className="font-display text-2xl font-bold tracking-[-0.045em]">Quero testar isso com meu time</h3><p className="mt-1 text-sm text-[#536168]">Deixe seu contexto. Usaremos essas respostas para construir o piloto certo.</p></div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-semibold">Seu nome<input value={teamForm.name} onChange={(event) => setTeamForm({ ...teamForm, name: event.target.value })} required className="mt-1.5 w-full rounded-xl border border-[#172126]/15 bg-white px-3.5 py-3 font-normal outline-none transition focus:border-[#005FCC] focus:ring-2 focus:ring-[#005FCC]/20" placeholder="Como podemos chamar você?" /></label>
                <label className="text-sm font-semibold">E-mail de trabalho<input value={teamForm.email} onChange={(event) => setTeamForm({ ...teamForm, email: event.target.value })} required type="email" className="mt-1.5 w-full rounded-xl border border-[#172126]/15 bg-white px-3.5 py-3 font-normal outline-none transition focus:border-[#005FCC] focus:ring-2 focus:ring-[#005FCC]/20" placeholder="voce@empresa.com" /></label>
                <label className="text-sm font-semibold">Empresa<input value={teamForm.company} onChange={(event) => setTeamForm({ ...teamForm, company: event.target.value })} required className="mt-1.5 w-full rounded-xl border border-[#172126]/15 bg-white px-3.5 py-3 font-normal outline-none transition focus:border-[#005FCC] focus:ring-2 focus:ring-[#005FCC]/20" placeholder="Nome da empresa" /></label>
                <label className="text-sm font-semibold">Tamanho do time<select value={teamForm.teamSize} onChange={(event) => setTeamForm({ ...teamForm, teamSize: event.target.value })} required className="mt-1.5 w-full rounded-xl border border-[#172126]/15 bg-white px-3.5 py-3 font-normal outline-none transition focus:border-[#005FCC] focus:ring-2 focus:ring-[#005FCC]/20"><option value="">Selecione</option><option value="1-10">1–10 pessoas</option><option value="11-50">11–50 pessoas</option><option value="51-200">51–200 pessoas</option><option value="200+">200+ pessoas</option></select></label>
              </div>
              <label className="mt-4 block text-sm font-semibold">Qual tarefa seu time quer acelerar? <span className="font-normal text-[#68767B]">(opcional)</span><textarea value={teamForm.challenge} onChange={(event) => setTeamForm({ ...teamForm, challenge: event.target.value })} className="mt-1.5 min-h-24 w-full resize-y rounded-xl border border-[#172126]/15 bg-white px-3.5 py-3 font-normal outline-none transition focus:border-[#005FCC] focus:ring-2 focus:ring-[#005FCC]/20" placeholder="Ex.: melhorar follow-ups comerciais e padronizar resumos de reunião" /></label>
              <button disabled={requestTeamContact.isPending} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#C64C31] px-5 py-3.5 text-sm font-bold text-white transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60">{requestTeamContact.isPending ? "Enviando..." : "Quero participar do piloto"} <ArrowRight size={16} /></button>
            </form>
          </div>
        </section>

        <section className="bg-[#172126] py-20 text-white lg:py-24">
          <div className="mx-auto grid max-w-[1280px] gap-8 px-5 lg:grid-cols-[1fr_.82fr] lg:items-center lg:px-8">
            <div><div className="font-mono-brand text-[11px] uppercase tracking-[0.14em] text-[#D7F052]">News do Tutoriais de IA</div><h2 className="font-display mt-3 max-w-2xl text-4xl font-bold leading-[0.98] tracking-[-0.065em] sm:text-5xl">O que muda, para você aplicar melhor.</h2><p className="mt-5 max-w-xl text-lg leading-7 text-[#C9DDDA]">Atualizações curtas e úteis sobre IA, sempre conectadas a uma decisão, guia ou workflow que faça sentido no trabalho.</p></div>
            <div className="rounded-[24px] border border-white/15 bg-white/[0.06] p-5 sm:p-6"><span className="font-display text-xl font-bold tracking-[-0.04em]">Acompanhe a publicação diretamente no portal</span><p className="mt-2 text-sm leading-6 text-[#C9DDDA]">A News é o ponto de partida editorial. Sem uma newsletter obrigatória neste primeiro momento.</p><button onClick={() => setLocation("/news")} className="mt-5 inline-flex items-center justify-center gap-2 rounded-full bg-[#D7F052] px-5 py-3.5 text-sm font-bold text-[#172126] transition-transform hover:-translate-y-0.5">Abrir News <ArrowRight size={16} /></button></div>
          </div>
        </section>
      </main>

      <footer className="bg-[#101A1D] py-8 text-[#B7CCCA]">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-5 px-5 text-sm sm:flex-row sm:items-center sm:justify-between lg:px-8">
          <div className="flex items-center gap-2"><span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#D7F052] text-[10px] font-bold text-[#172126]">IA</span><span className="font-display font-bold text-white">Tutoriais de IA</span></div>
          <p>Construído para validar o que torna IA útil no trabalho.</p>
          <div className="flex items-center gap-5"><button onClick={() => setLocation("/admin")} className="font-semibold text-[#B7CCCA] hover:text-[#D7F052]">Backoffice</button><button onClick={() => scrollTo("inicio")} className="font-semibold text-white hover:text-[#D7F052]">Voltar ao topo ↑</button></div>
        </div>
      </footer>
    </div>
  );
}
