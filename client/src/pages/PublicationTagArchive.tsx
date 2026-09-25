import { t } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { ArrowLeft, Rss, Tag } from "lucide-react";
import { useLocation, useRoute } from "wouter";

export default function PublicationTagArchive() {
  const [, params] = useRoute("/:accountSlug/:publicationSlug/tags/:tagSlug");
  const [, setLocation] = useLocation();
  const accountSlug = params?.accountSlug ?? "";
  const publicationSlug = params?.publicationSlug ?? "";
  const tagSlug = params?.tagSlug ?? "";
  const archive = trpc.publications.tagArchive.useQuery({ publicationSlug, tagSlug }, { enabled: Boolean(publicationSlug && tagSlug) });
  if (archive.isLoading) return <div className="min-h-screen bg-[#FFF9ED]" />;
  if (!archive.data) return <main className="grid min-h-screen place-items-center bg-[#FFF9ED] p-6 text-[#172126]"><section className="max-w-md rounded-[28px] bg-white p-8 text-center"><h1 className="font-display text-3xl font-bold">{t("Tag não encontrada")}</h1><p className="mt-3 text-sm leading-6 text-[#536168]">{t("Esta taxonomia não pertence à publicação aberta.")}</p><button onClick={() => setLocation(`/${accountSlug}/${publicationSlug}/archive`)} className="mt-6 rounded-full bg-[#006D77] px-5 py-3 text-sm font-semibold text-white">{t("Ver arquivo")}</button></section></main>;
  const { tag, content } = archive.data;
  return <main className="min-h-screen bg-[#FFF9ED] px-5 py-8 text-[#172126] sm:px-8"><div className="mx-auto max-w-4xl"><button onClick={() => setLocation(`/${accountSlug}/${publicationSlug}/archive`)} className="inline-flex items-center gap-2 text-sm font-semibold text-[#006D77]"><ArrowLeft size={16} /> Arquivo</button><header className="mt-8 rounded-[32px] bg-[#172126] p-7 text-white sm:p-10"><div className="flex flex-wrap items-center justify-between gap-4"><div className="inline-flex items-center gap-2 rounded-full bg-[#D7F052] px-3 py-1 text-xs font-bold text-[#172126]"><Tag size={13} /> {tag.group}</div><a href={`/${accountSlug}/${publicationSlug}/tags/${tag.slug}/feed.xml`} className="inline-flex items-center gap-2 rounded-full border border-white/25 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/10"><Rss size={13} /> {t("RSS desta tag")}</a></div><h1 className="font-display mt-4 text-5xl font-bold tracking-[-.07em]">{tag.name}</h1><p className="mt-4 text-[#C9DDDA]">{content.length} {content.length === 1 ? "conteúdo publicado" : "conteúdos publicados"} {t("nesta publicação.")}</p></header><section className="mt-6 grid gap-4">{content.length ? content.map((item) => <button key={item.id} onClick={() => setLocation(`/${accountSlug}/${publicationSlug}/content/${item.slug}`)} className="rounded-[24px] border border-[#172126]/10 bg-white p-6 text-left transition hover:border-[#006D77]/40"><div className="font-mono-brand text-[10px] font-bold uppercase tracking-[.13em] text-[#006D77]">{item.type} · {item.category}</div><h2 className="font-display mt-2 text-2xl font-bold">{item.title}</h2><p className="mt-3 line-clamp-2 text-sm leading-6 text-[#536168]">{item.summary}</p></button>) : <div className="rounded-[24px] border border-dashed border-[#172126]/15 bg-white p-7 text-sm text-[#68767B]">{t("Ainda não há conteúdos públicos com esta tag.")}</div>}</section></div></main>;
}
