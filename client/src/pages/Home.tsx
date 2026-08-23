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
    accent: "bg-[#E7D7FF]",
  },
  {
    title: "Encontre 30 ângulos de conteúdo no feedback dos seus clientes",
    description: "Organize comentários, objeções e elogios para construir uma pauta que parece ouvir o mercado.",
    category: "Marketing",
    tool: "Claude",
    time: "18 min",
    level: "Aplicando",
    artifact: "Matriz de pautas",
    accent: "bg-[#D7F6DF]",
  },
  {
    title: "Prepare uma reunião comercial com pesquisa que realmente ajuda",
    description: "Monte um briefing enxuto de cliente, hipótese e perguntas para entrar na conversa com contexto.",
    category: "Vendas",
    tool: "Perplexity",
    time: "15 min",
    level: "Começando",
    artifact: "Briefing comercial",
    accent: "bg-[#FFE1BD]",
  },
  {
    title: "Converta notas soltas em uma atualização semanal objetiva",
    description: "Dê estrutura ao que aconteceu, ao que importa e ao que precisa de decisão da liderança.",
    category: "Produtividade",
    tool: "Gemini",
    time: "9 min",
    level: "Começando",
    artifact: "Modelo de update",
    accent: "bg-[#CFE8FF]",
  },
  {
    title: "Pesquise concorrentes sem perder a trilha das fontes",
    description: "Crie uma tabela de evidências para diferenciar fatos, hipóteses e pontos ainda não confirmados.",
    category: "Pesquisa",
    tool: "NotebookLM",
    time: "22 min",
    level: "Aplicando",
    artifact: "Tabela de evidências",
    accent: "bg-[#FCE0E9]",
  },
  {
    title: "Transforme um processo informal em checklist de equipe",
    description: "Documente a sequência de trabalho, os pontos de revisão e os materiais que não podem faltar.",
    category: "Operações",
    tool: "Notion AI",
    time: "20 min",
    level: "Aplicando",
    artifact: "Checklist operacional",
    accent: "bg-[#E5E2D8]",
  },
];

const workflows = [
  {
    title: "A proposta que nasce da conversa de descoberta",
    context: "Vendas & consultoria",
    tools: ["ChatGPT", "Google Docs"],
    outcome: "Briefing → escopo → proposta revisada",
    color: "#A991EA",
  },
  {
    title: "O ritual de conteúdo que começa no feedback do cliente",
    context: "Marketing & crescimento",
    tools: ["Claude", "Planilhas"],
    outcome: "Feedback → temas → calendário",
    color: "#70CFA3",
  },
  {
    title: "A reunião que se transforma em execução compartilhada",
    context: "Operações & liderança",
    tools: ["ChatGPT", "Notion"],
    outcome: "Transcrição → decisões → donos",
    color: "#F1A563",
  },
];

const proBenefits = [
  "Packs de workflow para duplicar e adaptar",
  "Templates, checklists e exemplos preenchidos",
  "Trilhas práticas por função e resultado",
  "Atualizações quando ferramentas mudam",
];

export default function Home() {
  const [activeCategory, setActiveCategory] = useState("Todos");
  const [email, setEmail] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [teamForm, setTeamForm] = useState({ name: "", email: "", company: "", teamSize: "", challenge: "" });
  const subscribe = trpc.newsletter.subscribe.useMutation({
    onSuccess: (result) => {
      setEmail("");
      const message = result.status === "existing" ? "Este e-mail já está na lista. Bom ter você por aqui." : "Pronto — você entrou na lista de lançamento.";
      toast.success(message);
    },
    onError: (error) => toast.error(error.message),
  });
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

  const handleNewsletter = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    subscribe.mutate({ email, source: "homepage" });
  };

  const handleTeamLead = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    requestTeamContact.mutate(teamForm);
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#FBF8F0] text-[#22183B]">
      <header className="sticky top-0 z-50 border-b border-[#22183B]/10 bg-[#FBF8F0]/90 backdrop-blur-lg">
        <div className="mx-auto flex h-[72px] max-w-[1280px] items-center justify-between px-5 lg:px-8">
          <button onClick={() => scrollTo("inicio")} className="group flex items-center gap-3 text-left" aria-label="Ir para o início">
            <span className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-[#22183B] text-sm font-bold text-white transition-transform duration-200 group-hover:-rotate-6">
              IA
            </span>
            <span className="font-display text-lg font-bold tracking-[-0.055em]">Tutoriais de IA</span>
          </button>
          <nav className="hidden items-center gap-7 text-sm font-medium text-[#534B69] lg:flex">
            <button onClick={() => scrollTo("guias")} className="transition-colors hover:text-[#7F3DDB]">Guias</button>
            <button onClick={() => scrollTo("workflows")} className="transition-colors hover:text-[#7F3DDB]">Workflows</button>
            <button onClick={() => scrollTo("pro")} className="transition-colors hover:text-[#7F3DDB]">Trilhas Pro</button>
            <button onClick={() => scrollTo("equipes")} className="transition-colors hover:text-[#7F3DDB]">Para equipes</button>
          </nav>
          <div className="hidden items-center gap-3 lg:flex">
            <button onClick={() => scrollTo("newsletter")} className="rounded-full px-4 py-2 text-sm font-semibold text-[#362A53] transition-colors hover:bg-[#EEE7F8]">Receber novidades</button>
            <button onClick={() => scrollTo("pro")} className="rounded-full bg-[#22183B] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_5px_0_#7F3DDB] transition-transform duration-200 hover:-translate-y-0.5 active:translate-y-0">Conhecer o Pro</button>
          </div>
          <button onClick={() => setMenuOpen(!menuOpen)} className="rounded-lg border border-[#22183B]/10 p-2 lg:hidden" aria-label="Abrir menu">
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
        {menuOpen && (
          <div className="border-t border-[#22183B]/10 bg-[#FBF8F0] px-5 py-5 lg:hidden">
            <div className="flex flex-col gap-4 text-base font-medium">
              <button onClick={() => scrollTo("guias")} className="text-left">Guias</button>
              <button onClick={() => scrollTo("workflows")} className="text-left">Workflows</button>
              <button onClick={() => scrollTo("pro")} className="text-left">Trilhas Pro</button>
              <button onClick={() => scrollTo("equipes")} className="text-left">Para equipes</button>
              <button onClick={() => scrollTo("newsletter")} className="rounded-xl bg-[#22183B] px-4 py-3 text-left text-white">Receber novidades</button>
            </div>
          </div>
        )}
      </header>

      <main>
        <section id="inicio" className="relative overflow-hidden bg-[#22183B] pb-16 pt-16 text-white sm:pb-22 sm:pt-24">
          <div className="grid-noise absolute inset-0 opacity-70" />
          <div className="absolute -right-28 top-6 h-80 w-80 rounded-full bg-[#A991EA]/25 blur-3xl" />
          <div className="absolute -left-16 bottom-0 h-72 w-72 rounded-full bg-[#70CFA3]/15 blur-3xl" />
          <div className="relative mx-auto grid max-w-[1280px] gap-12 px-5 lg:grid-cols-[1.05fr_.95fr] lg:px-8">
            <div className="max-w-3xl pt-4">
              <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/7 px-3 py-1.5 font-mono-brand text-[11px] uppercase tracking-[0.12em] text-[#DCCEFF]">
                <Sparkles size={13} /> Guias para o trabalho real
              </div>
              <h1 className="font-display text-[clamp(3.05rem,7vw,6.5rem)] font-bold leading-[0.91] tracking-[-0.07em]">
                IA que vira <span className="text-[#CDAEFF]">trabalho feito.</span>
              </h1>
              <p className="mt-7 max-w-xl text-lg leading-8 text-[#D7D0E6] sm:text-xl">
                Tutoriais testados, workflows prontos e trilhas práticas para você entregar melhor — sem começar do zero toda vez.
              </p>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <button onClick={() => scrollTo("guias")} className="group inline-flex items-center justify-center gap-2 rounded-full bg-[#D9FF71] px-6 py-3.5 font-semibold text-[#201733] transition-transform duration-200 hover:-translate-y-0.5 active:translate-y-0">
                  Explorar guias gratuitos <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
                </button>
                <button onClick={() => scrollTo("workflows")} className="inline-flex items-center justify-center gap-2 rounded-full border border-white/20 bg-white/5 px-6 py-3.5 font-semibold text-white transition-colors hover:bg-white/10">
                  Ver workflows <Layers3 size={18} />
                </button>
              </div>
              <div className="mt-11 flex flex-wrap gap-x-6 gap-y-3 text-sm text-[#BEB5D1]">
                <span className="inline-flex items-center gap-2"><BadgeCheck size={16} className="text-[#D9FF71]" /> Em português e sem enrolação</span>
                <span className="inline-flex items-center gap-2"><BadgeCheck size={16} className="text-[#D9FF71]" /> Feito para quem trabalha</span>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-[530px] self-center">
              <div className="rounded-[28px] border border-white/15 bg-[#2A2043]/90 p-4 shadow-2xl shadow-black/30 backdrop-blur">
                <div className="rounded-[20px] border border-white/10 bg-[#342852] p-5 sm:p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.13em] text-[#CDBFF2]"><CircleDot size={14} /> Workflow em ação</div>
                    <span className="rounded-full bg-[#D9FF71]/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-[#D9FF71]">14 min</span>
                  </div>
                  <h2 className="mt-5 font-display text-2xl font-bold tracking-[-0.05em]">Da reunião à execução compartilhada</h2>
                  <div className="mt-7 space-y-3">
                    {[
                      ["1", "Transcrição", "O que realmente foi decidido?"],
                      ["2", "Estrutura", "Organize decisões, donos e prazos."],
                      ["3", "Revisão", "Cheque o que precisa de contexto humano."],
                    ].map(([number, title, text], index) => (
                      <div key={title} className="group flex items-center gap-4 rounded-2xl border border-white/8 bg-white/[0.035] p-3.5 transition-colors hover:bg-white/[0.07]">
                        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-mono-brand text-xs ${index === 2 ? "bg-[#D9FF71] text-[#231A3A]" : "bg-white/10 text-[#E5DEEE]"}`}>{number}</span>
                        <span className="min-w-0"><span className="block text-sm font-semibold">{title}</span><span className="block truncate text-xs text-[#B9AFCA]">{text}</span></span>
                        {index < 2 && <ChevronRight size={16} className="ml-auto text-[#A991EA]" />}
                        {index === 2 && <Check size={16} className="ml-auto text-[#D9FF71]" />}
                      </div>
                    ))}
                  </div>
                  <div className="mt-5 flex items-center justify-between rounded-xl bg-[#201733] px-4 py-3 text-sm">
                    <span className="text-[#BFB5CF]">Artefato final</span><span className="font-semibold text-white">Ata + plano de ação</span>
                  </div>
                </div>
              </div>
              <div className="absolute -bottom-8 -left-5 hidden rounded-2xl border border-[#22183B]/10 bg-[#FBF8F0] p-3.5 text-[#22183B] shadow-xl sm:flex sm:items-center sm:gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#70CFA3]"><WandSparkles size={17} /></span>
                <span><span className="block text-xs text-[#655B75]">Você leva</span><span className="block text-sm font-bold">Template duplicável</span></span>
              </div>
            </div>
          </div>
        </section>

        <section className="border-b border-[#22183B]/10 bg-[#F1ECE2] py-5">
          <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4 px-5 lg:px-8">
            <span className="font-mono-brand text-[11px] uppercase tracking-[0.13em] text-[#6A6176]">Comece pelo resultado que você quer criar</span>
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-[#413556]">
              <span>Reuniões → ação</span><span className="text-[#A991EA]">/</span><span>Conteúdo → pauta</span><span className="text-[#A991EA]">/</span><span>Pesquisa → decisão</span>
            </div>
          </div>
        </section>

        <section id="guias" className="mx-auto max-w-[1280px] px-5 py-20 lg:px-8 lg:py-28">
          <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <div className="font-mono-brand text-[11px] uppercase tracking-[0.14em] text-[#7F3DDB]">Biblioteca aberta</div>
              <h2 className="font-display mt-3 text-4xl font-bold tracking-[-0.065em] sm:text-5xl">Guias para parar de improvisar.</h2>
              <p className="mt-4 text-lg leading-7 text-[#645B71]">Cada guia existe para resolver uma tarefa específica — e terminar com algo que você pode usar hoje.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {guideCategories.map((category) => (
                <button key={category} onClick={() => setActiveCategory(category)} className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${activeCategory === category ? "bg-[#22183B] text-white" : "border border-[#22183B]/10 bg-white text-[#514660] hover:border-[#7F3DDB]/50"}`}>{category}</button>
              ))}
            </div>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredGuides.map((guide) => (
              <article key={guide.title} className="group flex min-h-[315px] flex-col rounded-[24px] border border-[#22183B]/10 bg-white p-5 transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_16px_30px_rgba(48,33,74,0.09)]">
                <div className="flex items-start justify-between gap-4">
                  <span className={`flex h-12 w-12 items-center justify-center rounded-[15px] ${guide.accent}`}><BookOpen size={21} /></span>
                  <span className="font-mono-brand rounded-full border border-[#22183B]/10 px-2.5 py-1 text-[10px] uppercase tracking-wide text-[#62576F]">{guide.category}</span>
                </div>
                <h3 className="font-display mt-6 text-2xl font-bold leading-[1.05] tracking-[-0.045em]">{guide.title}</h3>
                <p className="mt-3 text-sm leading-6 text-[#665D72]">{guide.description}</p>
                <div className="mt-auto pt-5">
                  <div className="flex flex-wrap gap-x-3 gap-y-2 border-t border-[#22183B]/10 pt-4 text-xs font-medium text-[#655B70]">
                    <span className="inline-flex items-center gap-1.5"><Bot size={13} /> {guide.tool}</span><span className="inline-flex items-center gap-1.5"><Clock3 size={13} /> {guide.time}</span><span>{guide.level}</span>
                  </div>
                  <button onClick={() => toast.info("Este guia faz parte do catálogo de validação. A página detalhada entra no próximo ciclo.")} className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-[#6D26C5] transition-colors hover:text-[#22183B]">Ver guia <ArrowUpRight size={16} /></button>
                </div>
              </article>
            ))}
          </div>
          <div className="mt-7 flex items-center justify-between rounded-2xl border border-dashed border-[#7F3DDB]/35 bg-[#F5F0FE] px-5 py-4 text-sm text-[#554A66]">
            <span className="flex items-center gap-2"><FileText size={16} className="text-[#7F3DDB]" /> Em cada guia: passos, ferramentas, tempo, artefato e revisão humana.</span>
            <button onClick={() => scrollTo("newsletter")} className="hidden font-semibold text-[#6D26C5] hover:underline sm:block">Receber os próximos</button>
          </div>
        </section>

        <section id="workflows" className="bg-[#ECE7F6] py-20 lg:py-28">
          <div className="mx-auto max-w-[1280px] px-5 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-[.82fr_1.18fr] lg:items-end">
              <div>
                <div className="font-mono-brand text-[11px] uppercase tracking-[0.14em] text-[#7F3DDB]">Workflow Hub</div>
                <h2 className="font-display mt-3 text-4xl font-bold tracking-[-0.065em] sm:text-5xl">Não é um prompt. É um jeito melhor de trabalhar.</h2>
                <p className="mt-5 max-w-xl text-lg leading-7 text-[#5F5570]">Workflows conectam o contexto, a ferramenta, a revisão e o resultado. Nós começamos com casos editoriais para você adaptar ao seu fluxo.</p>
                <button onClick={() => toast.info("A submissão de workflows será aberta depois da curadoria editorial inicial.")} className="mt-7 inline-flex items-center gap-2 rounded-full border border-[#22183B]/15 bg-white px-5 py-3 text-sm font-bold text-[#3C2C58] transition-transform hover:-translate-y-0.5">Quero compartilhar um workflow <Send size={16} /></button>
              </div>
              <div className="grid gap-3">
                {workflows.map((workflow, index) => (
                  <article key={workflow.title} className="group relative overflow-hidden rounded-[20px] bg-[#22183B] p-5 text-white shadow-lg transition-transform duration-200 hover:-translate-y-1" style={{ marginLeft: `${index * 2}%` }}>
                    <span className="absolute right-0 top-0 h-20 w-20 rounded-full blur-2xl" style={{ backgroundColor: workflow.color, opacity: 0.45 }} />
                    <div className="relative flex gap-4">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold" style={{ backgroundColor: workflow.color, color: "#22183B" }}>0{index + 1}</span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-col justify-between gap-2 sm:flex-row"><span className="font-mono-brand text-[10px] uppercase tracking-[0.12em] text-[#CFC5DD]">{workflow.context}</span><span className="text-xs text-[#D9FF71]">Workflow editorial</span></div>
                        <h3 className="font-display mt-2 text-xl font-bold tracking-[-0.04em]">{workflow.title}</h3>
                        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-[#D2CADF]">{workflow.tools.map((tool) => <span key={tool} className="rounded-full border border-white/15 px-2.5 py-1">{tool}</span>)}<span className="ml-1 text-white/55">→</span><span className="font-medium text-white">{workflow.outcome}</span></div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="pro" className="mx-auto max-w-[1280px] px-5 py-20 lg:px-8 lg:py-28">
          <div className="rounded-[32px] bg-[#D9FF71] p-6 sm:p-9 lg:p-12">
            <div className="grid gap-10 lg:grid-cols-[1.05fr_.95fr] lg:items-center">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-[#22183B]/15 bg-[#F2FFC4] px-3 py-1.5 font-mono-brand text-[11px] uppercase tracking-[0.12em]"><Sparkles size={13} /> Tutoriais de IA Pro</div>
                <h2 className="font-display mt-5 max-w-xl text-4xl font-bold leading-[0.95] tracking-[-0.065em] sm:text-5xl">Pare de adaptar tudo do zero.</h2>
                <p className="mt-5 max-w-xl text-lg leading-7 text-[#3E4530]">O Pro transforma bons guias em sistemas que você pode duplicar, revisar e colocar para rodar no trabalho.</p>
                <div className="mt-7 grid gap-3 sm:grid-cols-2">
                  {proBenefits.map((benefit) => <div key={benefit} className="flex items-start gap-2 text-sm font-semibold leading-5"><Check size={17} className="mt-0.5 shrink-0" /> {benefit}</div>)}
                </div>
              </div>
              <div className="rounded-[24px] bg-[#22183B] p-6 text-white shadow-xl">
                <div className="font-mono-brand text-[10px] uppercase tracking-[0.13em] text-[#D9FF71]">Primeiro pack</div>
                <h3 className="font-display mt-3 text-3xl font-bold leading-[0.98] tracking-[-0.055em]">Sistema de reuniões que viram execução.</h3>
                <p className="mt-4 text-sm leading-6 text-[#C9C1D8]">Pauta, decisões, follow-up, responsáveis e ritual semanal — para você nunca mais sair de uma reunião com “depois a gente vê”.</p>
                <div className="mt-6 flex items-center gap-2 border-t border-white/15 pt-5 text-sm text-[#E4DDF0]"><Copy size={16} className="text-[#D9FF71]" /> 6 templates duplicáveis incluídos</div>
                <button onClick={() => scrollTo("newsletter")} className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-bold text-[#22183B] transition-transform hover:-translate-y-0.5">Entrar na lista Pro <ArrowRight size={16} /></button>
              </div>
            </div>
          </div>
        </section>

        <section id="equipes" className="border-y border-[#22183B]/10 bg-white py-20 lg:py-28">
          <div className="mx-auto grid max-w-[1280px] gap-10 px-5 lg:grid-cols-[.85fr_1.15fr] lg:px-8">
            <div>
              <div className="font-mono-brand text-[11px] uppercase tracking-[0.14em] text-[#7F3DDB]">Para equipes</div>
              <h2 className="font-display mt-3 text-4xl font-bold tracking-[-0.065em] sm:text-5xl">A IA só vira valor quando o time consegue usar.</h2>
              <p className="mt-5 text-lg leading-7 text-[#61586E]">Estamos desenhando uma oferta para equipes que combina casos de uso por função, práticas seguras e trilhas de aplicação no dia a dia.</p>
              <div className="mt-7 space-y-3 text-sm font-medium text-[#4D435B]">
                <div className="flex gap-3"><span className="mt-0.5 text-[#7F3DDB]"><Check size={17} /></span> Biblioteca por função, não por ferramenta.</div>
                <div className="flex gap-3"><span className="mt-0.5 text-[#7F3DDB]"><Check size={17} /></span> Workflows com ponto explícito de revisão humana.</div>
                <div className="flex gap-3"><span className="mt-0.5 text-[#7F3DDB]"><Check size={17} /></span> Treinamento que termina em processo aplicado.</div>
              </div>
            </div>
            <form onSubmit={handleTeamLead} className="rounded-[26px] border border-[#22183B]/10 bg-[#FBF8F0] p-5 sm:p-7">
              <div className="mb-5"><h3 className="font-display text-2xl font-bold tracking-[-0.045em]">Quero testar isso com meu time</h3><p className="mt-1 text-sm text-[#665B73]">Deixe seu contexto. Usaremos essas respostas para construir o piloto certo.</p></div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-semibold">Seu nome<input value={teamForm.name} onChange={(event) => setTeamForm({ ...teamForm, name: event.target.value })} required className="mt-1.5 w-full rounded-xl border border-[#22183B]/15 bg-white px-3.5 py-3 font-normal outline-none transition focus:border-[#7F3DDB] focus:ring-2 focus:ring-[#7F3DDB]/20" placeholder="Como podemos chamar você?" /></label>
                <label className="text-sm font-semibold">E-mail de trabalho<input value={teamForm.email} onChange={(event) => setTeamForm({ ...teamForm, email: event.target.value })} required type="email" className="mt-1.5 w-full rounded-xl border border-[#22183B]/15 bg-white px-3.5 py-3 font-normal outline-none transition focus:border-[#7F3DDB] focus:ring-2 focus:ring-[#7F3DDB]/20" placeholder="voce@empresa.com" /></label>
                <label className="text-sm font-semibold">Empresa<input value={teamForm.company} onChange={(event) => setTeamForm({ ...teamForm, company: event.target.value })} required className="mt-1.5 w-full rounded-xl border border-[#22183B]/15 bg-white px-3.5 py-3 font-normal outline-none transition focus:border-[#7F3DDB] focus:ring-2 focus:ring-[#7F3DDB]/20" placeholder="Nome da empresa" /></label>
                <label className="text-sm font-semibold">Tamanho do time<select value={teamForm.teamSize} onChange={(event) => setTeamForm({ ...teamForm, teamSize: event.target.value })} required className="mt-1.5 w-full rounded-xl border border-[#22183B]/15 bg-white px-3.5 py-3 font-normal outline-none transition focus:border-[#7F3DDB] focus:ring-2 focus:ring-[#7F3DDB]/20"><option value="">Selecione</option><option value="1-10">1–10 pessoas</option><option value="11-50">11–50 pessoas</option><option value="51-200">51–200 pessoas</option><option value="200+">200+ pessoas</option></select></label>
              </div>
              <label className="mt-4 block text-sm font-semibold">Qual tarefa seu time quer acelerar? <span className="font-normal text-[#756A80]">(opcional)</span><textarea value={teamForm.challenge} onChange={(event) => setTeamForm({ ...teamForm, challenge: event.target.value })} className="mt-1.5 min-h-24 w-full resize-y rounded-xl border border-[#22183B]/15 bg-white px-3.5 py-3 font-normal outline-none transition focus:border-[#7F3DDB] focus:ring-2 focus:ring-[#7F3DDB]/20" placeholder="Ex.: melhorar follow-ups comerciais e padronizar resumos de reunião" /></label>
              <button disabled={requestTeamContact.isPending} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#22183B] px-5 py-3.5 text-sm font-bold text-white transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60">{requestTeamContact.isPending ? "Enviando..." : "Quero participar do piloto"} <ArrowRight size={16} /></button>
            </form>
          </div>
        </section>

        <section id="newsletter" className="bg-[#22183B] py-20 text-white lg:py-24">
          <div className="mx-auto grid max-w-[1280px] gap-8 px-5 lg:grid-cols-[1fr_.82fr] lg:items-center lg:px-8">
            <div><div className="font-mono-brand text-[11px] uppercase tracking-[0.14em] text-[#D9FF71]">Newsletter de lançamento</div><h2 className="font-display mt-3 max-w-2xl text-4xl font-bold leading-[0.98] tracking-[-0.065em] sm:text-5xl">Um workflow útil para a sua semana.</h2><p className="mt-5 max-w-xl text-lg leading-7 text-[#C8C0D5]">Receba novos guias, ferramentas que valem atenção e os workflows que estamos testando para fazer o trabalho andar.</p></div>
            <form onSubmit={handleNewsletter} className="rounded-[24px] border border-white/15 bg-white/[0.06] p-5 sm:p-6"><label className="font-display text-xl font-bold tracking-[-0.04em]">Entre na lista de lançamento</label><p className="mt-2 text-sm leading-6 text-[#C8C0D5]">Sem spam. Apenas material que você consegue usar no trabalho.</p><div className="mt-5 flex flex-col gap-3 sm:flex-row"><input value={email} onChange={(event) => setEmail(event.target.value)} required type="email" placeholder="seuemail@empresa.com" className="min-w-0 flex-1 rounded-full border border-white/20 bg-white px-4 py-3.5 text-sm text-[#22183B] outline-none ring-[#D9FF71] placeholder:text-[#7E748A] focus:ring-2" /><button disabled={subscribe.isPending} className="inline-flex items-center justify-center gap-2 rounded-full bg-[#D9FF71] px-5 py-3.5 text-sm font-bold text-[#22183B] transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60">{subscribe.isPending ? "Entrando..." : "Quero receber"} <ArrowRight size={16} /></button></div></form>
          </div>
        </section>
      </main>

      <footer className="bg-[#181126] py-8 text-[#AAA0BA]">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-5 px-5 text-sm sm:flex-row sm:items-center sm:justify-between lg:px-8">
          <div className="flex items-center gap-2"><span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#D9FF71] text-[10px] font-bold text-[#22183B]">IA</span><span className="font-display font-bold text-white">Tutoriais de IA</span></div>
          <p>Construído para validar o que torna IA útil no trabalho.</p>
          <button onClick={() => scrollTo("inicio")} className="font-semibold text-white hover:text-[#D9FF71]">Voltar ao topo ↑</button>
        </div>
      </footer>
    </div>
  );
}
