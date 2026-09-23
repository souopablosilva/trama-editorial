import { t } from "@/lib/i18n";
import { Check, ChevronDown, Search, Wrench, X } from "lucide-react";
import { useMemo, useState } from "react";
import { serializeTools } from "@/lib/workflowTools";

const toolGroups = [
  { label: t("Assistentes de IA"), tools: ["ChatGPT", "Claude", "Gemini", "Microsoft Copilot", "Perplexity", "NotebookLM", "Grok", "Meta AI"] },
  { label: t("Pesquisa e conhecimento"), tools: ["Elicit", "Consensus", "Google AI Studio", "Miro AI", "Gamma"] },
  { label: t("Produtividade e workspace"), tools: ["Notion AI", "Google Workspace", "Microsoft 365", "Slack", "Airtable", "ClickUp", "Asana", "Trello"] },
  { label: t("Automação"), tools: ["Zapier", "Make", "n8n", "Power Automate", "Workato", "Gumloop"] },
  { label: t("Criação e mídia"), tools: ["Canva", "Adobe Firefly", "Midjourney", "Runway", "HeyGen", "ElevenLabs", "Descript"] },
  { label: t("Dados e desenvolvimento"), tools: ["Cursor", "GitHub Copilot", "Replit", "Lovable", "v0", "Windsurf", "Jupyter"] },
];

export default function ContentToolPicker({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [custom, setCustom] = useState("");
  const selected = useMemo(() => value.split(",").map((tool) => tool.trim()).filter(Boolean), [value]);
  const normalizedQuery = query.trim().toLocaleLowerCase("pt-BR");
  const visibleGroups = toolGroups
    .map((group) => ({ ...group, tools: group.tools.filter((tool) => tool.toLocaleLowerCase("pt-BR").includes(normalizedQuery)) }))
    .filter((group) => group.tools.length > 0);

  const update = (next: string[]) => onChange(serializeTools(next));
  const toggle = (tool: string) => update(selected.includes(tool) ? selected.filter((item) => item !== tool) : [...selected, tool]);
  const addCustom = () => {
    const tool = custom.trim();
    if (!tool) return;
    if (!selected.some((item) => item.toLocaleLowerCase("pt-BR") === tool.toLocaleLowerCase("pt-BR"))) update([...selected, tool]);
    setCustom("");
  };
  const toggleOpen = () => setOpen((current) => !current);

  return (
    <div className="relative mt-5">
      <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#425057]"><Wrench size={13} /> Ferramentas</div>
      <div role="button" tabIndex={0} aria-expanded={open} onClick={toggleOpen} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); toggleOpen(); } }} className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-[#172126]/15 bg-white px-3 py-2 text-left text-sm transition hover:border-[#006D77]/50 focus:outline-none focus:ring-2 focus:ring-[#005FCC]/20">
        <span className="flex min-w-0 flex-1 flex-wrap gap-1.5">
          {selected.length ? selected.map((tool) => <span key={tool} className="inline-flex max-w-full items-center gap-1 rounded-full bg-[#CBE7E4] px-2 py-1 text-xs font-semibold text-[#006D77]">{tool}<button type="button" onClick={(event) => { event.stopPropagation(); toggle(tool); }} className="rounded-full p-0.5 hover:bg-[#A9D8D3]" aria-label={`Remover ${tool}`}><X size={11} /></button></span>) : <span className="py-0.5 text-[#68767B]">{t("Selecione as ferramentas usadas")}</span>}
        </span>
        <ChevronDown size={16} className={`shrink-0 text-[#68767B] transition-transform ${open ? "rotate-180" : ""}`} />
      </div>
      {open && <div className="absolute z-30 mt-2 w-full overflow-hidden rounded-2xl border border-[#172126]/12 bg-white shadow-[0_16px_32px_rgba(23,33,38,0.16)]">
        <div className="border-b border-[#172126]/10 p-3"><div className="relative"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#68767B]" /><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} className="w-full rounded-xl bg-[#FFF9ED] py-2.5 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-[#005FCC]/20" placeholder={t("Buscar ferramenta")} aria-label={t("Buscar ferramenta")} /></div></div>
        <div className="max-h-64 overflow-y-auto p-2">{visibleGroups.length ? visibleGroups.map((group) => <div key={group.label} className="mb-3 last:mb-0"><div className="px-2 pb-1 pt-1 font-mono-brand text-[9px] uppercase tracking-[0.13em] text-[#68767B]">{group.label}</div><div className="grid gap-1">{group.tools.map((tool) => <button key={tool} type="button" onClick={() => toggle(tool)} className={`flex items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition ${selected.includes(tool) ? "bg-[#CBE7E4] font-semibold text-[#006D77]" : "hover:bg-[#FFF9ED]"}`}><span>{tool}</span>{selected.includes(tool) && <Check size={15} />}</button>)}</div></div>) : <div className="p-4 text-center text-sm text-[#68767B]">{t("Nenhuma ferramenta curada encontrada.")}</div>}</div>
        <div className="flex gap-2 border-t border-[#172126]/10 bg-[#F2E9D8] p-3"><input value={custom} onChange={(event) => setCustom(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); addCustom(); } }} className="min-w-0 flex-1 rounded-xl border border-[#172126]/15 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#005FCC]/20" placeholder={t("Adicionar ferramenta personalizada")} aria-label={t("Adicionar ferramenta personalizada")} /><button type="button" onClick={addCustom} className="rounded-xl bg-[#C64C31] px-3 text-sm font-semibold text-white hover:bg-[#9E311F]">Adicionar</button></div>
      </div>}
    </div>
  );
}
