import { t } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { ArrowLeft, Search } from "lucide-react";
import { useState } from "react";
import { useLocation, useRoute } from "wouter";

export default function PublicationSearch() {
  const [, params] = useRoute("/:accountSlug/:publicationSlug/search");
  const [, setLocation] = useLocation();
  const accountSlug = params?.accountSlug ?? "";
  const publicationSlug = params?.publicationSlug ?? "";
  const [query, setQuery] = useState("");
  const publication = trpc.publications.getBySlug.useQuery({ slug: publicationSlug }, { enabled: Boolean(publicationSlug) });
  const results = trpc.publications.search.useQuery({ publicationSlug, query }, { enabled: Boolean(publicationSlug) });
  return <div className="min-h-screen bg-[#FFF9ED] text-[#172126]"><header className="flex min-h-[76px] items-center justify-between border-b border-[#172126]/10 bg-white px-5 sm:px-8"><button onClick={() => setLocation(`/${accountSlug}/${publicationSlug}`)} className="font-display text-xl font-bold">{publication.data?.name ?? "Publicação"}</button><button onClick={() => setLocation(`/${accountSlug}/${publicationSlug}`)} className="inline-flex items-center gap-2 text-sm font-semibold text-[#006D77]"><ArrowLeft size={15} /> Acervo</button></header><main className="mx-auto max-w-4xl px-5 py-14"><div className="font-mono-brand text-[10px] font-bold uppercase tracking-[.14em] text-[#006D77]">{t("Descoberta contextual")}</div><h1 className="font-display mt-3 text-5xl font-bold tracking-[-.06em]">{t("Buscar neste blog")}</h1><label className="mt-8 flex items-center gap-3 rounded-2xl border border-[#172126]/15 bg-white px-4 py-3"><Search size={18} className="text-[#006D77]" /><input value={query} onChange={event => setQuery(event.target.value)} placeholder={t("Título, tema, tag ou palavra do conteúdo")} aria-label={t("Buscar nesta publicação")} className="w-full bg-transparent text-base outline-none" /></label><div className="mt-8 space-y-3">{results.isLoading && <p className="text-sm text-[#536168]">{t("Buscando no acervo…")}</p>}{!results.isLoading && results.data?.length === 0 && <p className="rounded-2xl bg-white p-5 text-sm text-[#536168]">{t("Nenhum conteúdo público encontrado nesta publicação.")}</p>}{results.data?.map(item => <button key={item.id} onClick={() => setLocation(`/${accountSlug}/${publicationSlug}/content/${item.slug}`)} className="block w-full rounded-2xl border border-[#172126]/10 bg-white p-5 text-left hover:border-[#006D77]/40"><div className="font-mono-brand text-[10px] font-bold uppercase tracking-[.12em] text-[#006D77]">{item.type} · {item.category}</div><h2 className="font-display mt-2 text-2xl font-bold">{item.title}</h2><p className="mt-2 line-clamp-2 text-sm leading-6 text-[#536168]">{item.summary}</p></button>)}</div></main></div>;
}
