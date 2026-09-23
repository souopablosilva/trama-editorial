import { t } from "@/lib/i18n";
import type { ContentType } from "@/lib/contentPreview";
import { ArrowLeft, Check, Clock3, Copy, Download, FileText, Wrench } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { useLocation } from "wouter";
import RichContentRenderer from "@/components/RichContentRenderer";
import { createRichDocumentFromText, parseRichContent } from "@/lib/richContent";

export type ContentViewItem = {
  id?: number;
  type: ContentType;
  title: string;
  slug: string;
  summary: string;
  body: string;
  richContent?: string | null;
  category: string;
  tools: string;
  duration: string;
  artifact: string;
  promptContent?: string | null;
  skillContent?: string | null;
  toolOptions?: string | null;
  qaChecklist?: string | null;
  author?: { id: number; name: string | null; role: "owner" | "editor" | "author" } | null;
};

export type NextReadingItem = Pick<ContentViewItem, "slug" | "title" | "summary" | "type" | "category">;

export default function ContentPresentation({ item, preview = false, basePath = "", nextReading, utilityAction }: { item: ContentViewItem; preview?: boolean; basePath?: string; nextReading?: NextReadingItem | null; utilityAction?: ReactNode }) {
  const [, setLocation] = useLocation();
  const [copied, setCopied] = useState(false);
  const isWorkflow = item.type === "workflow";
  const renderedRichContent = parseRichContent(item.richContent) ? item.richContent : JSON.stringify(createRichDocumentFromText(item.body));
  const backTo = isWorkflow ? `${basePath}/workflows` : `${basePath}/news`;
  const backLabel = isWorkflow ? "Voltar para Workflows" : "Voltar para News";
  const copyPrompt = async () => {
    if (!item.promptContent) return;
    await navigator.clipboard.writeText(item.promptContent);
    setCopied(true);
    toast.success(t("Prompt copiado. Adapte os campos entre colchetes antes de usar."));
    window.setTimeout(() => setCopied(false), 2400);
  };
  const downloadSkill = () => {
    if (!item.skillContent) return;
    const blob = new Blob([item.skillContent], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${item.slug}-skill.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#FFF9ED] text-[#172126]">
      {preview && <div className="border-b border-[#006D77]/15 bg-[#E8F2F0] px-5 py-2 text-center font-mono-brand text-[10px] font-bold uppercase tracking-[0.13em] text-[#006D77]">{t("Pré-visualização — alterações ainda não foram publicadas")}</div>}
      <header className="border-b border-[#172126]/10"><div className="mx-auto flex h-[74px] max-w-[1060px] items-center justify-between px-5"><button onClick={() => setLocation(backTo)} className="inline-flex items-center gap-2 text-sm font-semibold"><ArrowLeft size={16} /> {backLabel}</button><span className="font-mono-brand text-[11px] uppercase tracking-[0.13em] text-[#006D77]">{item.type}</span></div></header>
      <main className="mx-auto max-w-[1060px] px-5 py-14 lg:py-20">
        <div className="max-w-3xl"><span className="font-mono-brand text-[11px] uppercase tracking-[0.13em] text-[#006D77]">{item.category}</span><h1 className="font-display mt-4 text-5xl font-bold leading-[0.94] tracking-[-0.07em] sm:text-6xl">{item.title}</h1><p className="mt-6 text-xl leading-8 text-[#536168]">{item.summary}</p></div>
        <div className="mt-10 flex flex-wrap items-center gap-3 border-y border-[#172126]/10 py-4 text-sm text-[#536168]"><span className="inline-flex items-center gap-1.5"><Clock3 size={15} /> {item.duration}</span><span className="inline-flex items-center gap-1.5"><Wrench size={15} /> {item.tools || "Sem ferramenta específica"}</span><span className="inline-flex items-center gap-1.5"><FileText size={15} /> {item.artifact}</span>{item.author ? <span aria-label="Autoria" className="inline-flex items-center gap-1.5 border-l border-[#172126]/10 pl-3"><span className="grid h-6 w-6 place-items-center rounded-full bg-[#CBE7E4] text-[10px] font-bold text-[#006D77]">{(item.author.name || "A").slice(0, 1).toUpperCase()}</span>Por {item.author.name || "Autoria editorial"}</span> : null}{utilityAction ? <span className="ml-auto">{utilityAction}</span> : null}</div>
        {item.author ? <aside aria-label={t("Perfil da autora")} className="mt-8 flex max-w-3xl items-center gap-4 rounded-[22px] border border-[#172126]/10 bg-white p-4 sm:p-5"><div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#CBE7E4] font-display text-xl font-bold text-[#006D77]">{(item.author.name || "A").slice(0, 1).toUpperCase()}</div><div><div className="font-mono-brand text-[9px] font-bold uppercase tracking-[.13em] text-[#006D77]">{item.author.role === "owner" ? "Fundadora e editora" : item.author.role === "editor" ? "Editora" : "Autora"}</div><h2 className="font-display mt-1 text-xl font-bold">{item.author.name || "Autoria editorial"}</h2><p className="mt-1 text-sm leading-5 text-[#536168]">{t("Assina este conteúdo no contexto editorial desta publicação.")}</p></div></aside> : null}
        <article className="mt-12 max-w-3xl text-[1.06rem] leading-8 text-[#23363B]"><RichContentRenderer value={renderedRichContent} /></article>
        {isWorkflow && <section className="mt-12 grid gap-5 lg:grid-cols-[1.1fr_.9fr]"><div className="rounded-[24px] bg-[#172126] p-5 text-white sm:p-7"><div className="flex items-center justify-between gap-4"><div><div className="font-mono-brand text-[10px] uppercase tracking-[0.13em] text-[#D7F052]">{t("Prompt copiável")}</div><h2 className="font-display mt-2 text-2xl font-bold tracking-[-0.05em]">{t("Leve o workflow para a sua ferramenta.")}</h2></div><button disabled={!item.promptContent} onClick={copyPrompt} className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#D7F052] px-4 py-2.5 text-sm font-bold text-[#172126] disabled:opacity-50">{copied ? <Check size={16} /> : <Copy size={16} />}{copied ? "Copiado" : "Copiar"}</button></div><pre className="mt-5 max-h-[380px] overflow-auto whitespace-pre-wrap rounded-2xl border border-white/10 bg-black/15 p-4 font-mono-brand text-xs leading-6 text-[#D5E5E2]">{item.promptContent || "O prompt será disponibilizado nesta versão do workflow."}</pre></div><div className="space-y-5"><div className="rounded-[24px] border border-[#172126]/10 bg-white p-5 sm:p-6"><div className="font-mono-brand text-[10px] uppercase tracking-[0.13em] text-[#006D77]">{t("Ferramentas e caminhos")}</div><p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[#536168]">{item.toolOptions || item.tools || "Escolha uma ferramenta de IA, uma fonte de contexto e um documento para revisão."}</p></div><div className="rounded-[24px] border border-[#172126]/10 bg-[#E8F2F0] p-5 sm:p-6"><div className="flex items-center justify-between gap-3"><div><div className="font-mono-brand text-[10px] uppercase tracking-[0.13em] text-[#006D77]">{t("Skill de implementação")}</div><p className="mt-2 text-sm leading-6 text-[#536168]">{t("Baixe a especificação operacional para adaptar, compartilhar ou versionar no seu time.")}</p></div><button disabled={!item.skillContent} onClick={downloadSkill} className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#C64C31] text-white disabled:opacity-50" aria-label={t("Baixar skill")}><Download size={17} /></button></div></div>{item.qaChecklist && <div className="rounded-[24px] border border-[#172126]/10 bg-white p-5 sm:p-6"><div className="font-mono-brand text-[10px] uppercase tracking-[0.13em] text-[#006D77]">{t("Antes de executar")}</div><div className="mt-3 space-y-2 text-sm leading-6 text-[#536168]">{item.qaChecklist.split("\n").filter(Boolean).slice(0, 6).map((check, index) => <div key={index} className="flex gap-2"><Check size={15} className="mt-1 shrink-0 text-[#006D77]" />{check.replace(/^- \[ \] /, "").replace(/^- /, "")}</div>)}</div></div>}</div></section>}
        {item.slug === "como-vamos-usar-as-news-do-tutoriais-de-ia" && <aside className="mt-12 max-w-3xl rounded-[22px] border border-[#172126]/10 bg-[#E8F2F0] p-5 sm:p-6"><span className="font-mono-brand text-[10px] uppercase tracking-[0.13em] text-[#006D77]">{t("Coloque em prática")}</span><h2 className="font-display mt-2 text-2xl font-bold tracking-[-0.05em]">{t("Experimente um guia e um workflow para transformar reunião em execução.")}</h2><p className="mt-2 leading-6 text-[#536168]">{t("Os dois recursos publicados abaixo mostram como sair de uma conversa com decisões, responsáveis e próximos passos claros.")}</p><div className="mt-5 flex flex-wrap gap-3"><a href={`${basePath}/conteudo/transforme-reunioes-em-decisoes-responsaveis-e-follow-up`} className="rounded-full bg-[#C64C31] px-4 py-2.5 text-sm font-semibold text-white">{t("Abrir o guia")}</a><a href={`${basePath}/conteudo/operacoes-e-projetos-02-transformar-reuniao-em-plano-de-projeto`} className="rounded-full border border-[#172126]/15 bg-white px-4 py-2.5 text-sm font-semibold">{t("Abrir o workflow")}</a></div></aside>}
        {nextReading && <aside aria-label={t("Próxima leitura")} className="mt-12 max-w-3xl rounded-[22px] border border-[#172126]/10 bg-white p-5 sm:p-6"><span className="font-mono-brand text-[10px] uppercase tracking-[0.13em] text-[#006D77]">{t("Continue a leitura")}</span><h2 className="font-display mt-2 text-2xl font-bold tracking-[-0.05em]">{t("Próxima leitura recomendada")}</h2><button type="button" onClick={() => setLocation(`${basePath}/conteudo/${nextReading.slug}`)} className="mt-4 w-full rounded-2xl bg-[#F2E9D8] p-4 text-left transition hover:bg-[#E8F2F0]"><div className="font-mono-brand text-[9px] font-bold uppercase tracking-[.12em] text-[#006D77]">{nextReading.type} · {nextReading.category}</div><h3 className="font-display mt-2 text-xl font-bold">{nextReading.title}</h3><p className="mt-2 line-clamp-2 text-sm leading-6 text-[#536168]">{nextReading.summary}</p></button></aside>}
      </main>
    </div>
  );
}
