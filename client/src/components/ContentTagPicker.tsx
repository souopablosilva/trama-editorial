import { Check, ChevronDown, Search, Tags, X } from "lucide-react";
import { useMemo, useState } from "react";
import { normalizeTags, serializeTags } from "@/lib/contentTags";

const tagGroups = [
  { label: "Formato", tags: ["Guia prático", "Passo a passo", "Workflow", "Template", "Checklist", "Estudo de caso"] },
  { label: "Contexto de trabalho", tags: ["Reuniões", "Planejamento", "Projetos", "Operações", "Escrita", "Pesquisa"] },
  { label: "Capacidades", tags: ["Automação", "Produtividade", "IA generativa", "Análise de dados", "Criação de conteúdo", "Atendimento"] },
  { label: "Público", tags: ["Iniciantes", "Times", "Gestores", "Freelancers", "Liderança"] },
];

export default function ContentTagPicker({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [custom, setCustom] = useState("");
  const selected = useMemo(() => normalizeTags(value), [value]);
  const normalizedQuery = query.trim().toLocaleLowerCase("pt-BR");
  const visibleGroups = tagGroups
    .map((group) => ({ ...group, tags: group.tags.filter((tag) => tag.toLocaleLowerCase("pt-BR").includes(normalizedQuery)) }))
    .filter((group) => group.tags.length > 0);

  const update = (next: string[]) => onChange(serializeTags(next));
  const toggle = (tag: string) => update(selected.some((item) => item.toLocaleLowerCase("pt-BR") === tag.toLocaleLowerCase("pt-BR")) ? selected.filter((item) => item.toLocaleLowerCase("pt-BR") !== tag.toLocaleLowerCase("pt-BR")) : [...selected, tag]);
  const addCustom = () => {
    const tag = custom.trim();
    if (!tag) return;
    if (!selected.some((item) => item.toLocaleLowerCase("pt-BR") === tag.toLocaleLowerCase("pt-BR"))) update([...selected, tag]);
    setCustom("");
  };
  const toggleOpen = () => setOpen((current) => !current);

  return (
    <div className="relative mt-5">
      <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#425057]"><Tags size={13} /> Tags</div>
      <div role="button" tabIndex={0} aria-expanded={open} onClick={toggleOpen} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); toggleOpen(); } }} className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-[#172126]/15 bg-white px-3 py-2 text-left text-sm transition hover:border-[#006D77]/50 focus:outline-none focus:ring-2 focus:ring-[#005FCC]/20">
        <span className="flex min-w-0 flex-1 flex-wrap gap-1.5">
          {selected.length ? selected.map((tag) => <span key={tag} className="inline-flex max-w-full items-center gap-1 rounded-full bg-[#F8D5C8] px-2 py-1 text-xs font-semibold text-[#9E311F]">{tag}<button type="button" onClick={(event) => { event.stopPropagation(); toggle(tag); }} className="rounded-full p-0.5 hover:bg-[#F2BFAE]" aria-label={`Remover ${tag}`}><X size={11} /></button></span>) : <span className="py-0.5 text-[#68767B]">Selecione ou crie tags</span>}
        </span>
        <ChevronDown size={16} className={`shrink-0 text-[#68767B] transition-transform ${open ? "rotate-180" : ""}`} />
      </div>
      {open && <div className="absolute z-30 mt-2 w-full overflow-hidden rounded-2xl border border-[#172126]/12 bg-white shadow-[0_16px_32px_rgba(23,33,38,0.16)]">
        <div className="border-b border-[#172126]/10 p-3"><div className="relative"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#68767B]" /><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} className="w-full rounded-xl bg-[#FFF9ED] py-2.5 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-[#005FCC]/20" placeholder="Buscar tag" aria-label="Buscar tag" /></div></div>
        <div className="max-h-64 overflow-y-auto p-2">{visibleGroups.length ? visibleGroups.map((group) => <div key={group.label} className="mb-3 last:mb-0"><div className="px-2 pb-1 pt-1 font-mono-brand text-[9px] uppercase tracking-[0.13em] text-[#68767B]">{group.label}</div><div className="grid gap-1">{group.tags.map((tag) => { const isSelected = selected.some((item) => item.toLocaleLowerCase("pt-BR") === tag.toLocaleLowerCase("pt-BR")); return <button key={tag} type="button" onClick={() => toggle(tag)} className={`flex items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition ${isSelected ? "bg-[#F8D5C8] font-semibold text-[#9E311F]" : "hover:bg-[#FFF9ED]"}`}><span>{tag}</span>{isSelected && <Check size={15} />}</button>; })}</div></div>) : <div className="p-4 text-center text-sm text-[#68767B]">Nenhuma tag sugerida encontrada.</div>}</div>
        <div className="flex gap-2 border-t border-[#172126]/10 bg-[#F2E9D8] p-3"><input value={custom} onChange={(event) => setCustom(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); addCustom(); } }} className="min-w-0 flex-1 rounded-xl border border-[#172126]/15 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#005FCC]/20" placeholder="Criar tag personalizada" aria-label="Criar tag personalizada" /><button type="button" onClick={addCustom} className="rounded-xl bg-[#C64C31] px-3 text-sm font-semibold text-white hover:bg-[#9E311F]">Adicionar</button></div>
      </div>}
    </div>
  );
}
