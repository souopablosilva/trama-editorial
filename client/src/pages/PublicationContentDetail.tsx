import RichContentRenderer from "@/components/RichContentRenderer";
import { trpc } from "@/lib/trpc";
import { ArrowLeft, Clock3 } from "lucide-react";
import { useLocation, useRoute } from "wouter";

export default function PublicationContentDetail() {
  const [, params] = useRoute("/p/:publicationSlug/conteudo/:slug");
  const [, setLocation] = useLocation();
  const publicationSlug = params?.publicationSlug ?? "";
  const slug = params?.slug ?? "";
  const publication = trpc.publications.getBySlug.useQuery({ slug: publicationSlug }, { enabled: Boolean(publicationSlug) });
  const content = trpc.publications.contentBySlug.useQuery({ publicationSlug, slug }, { enabled: Boolean(publicationSlug && slug) });
  if (publication.isLoading || content.isLoading) return <div className="min-h-screen bg-[#FFF9ED]" />;
  if (!publication.data || !content.data) return <div className="grid min-h-screen place-items-center bg-[#FFF9ED] p-6"><div className="max-w-md rounded-[28px] bg-white p-8 text-center"><h1 className="font-display text-3xl font-bold">Conteúdo não encontrado</h1><p className="mt-3 text-sm leading-6 text-[#536168]">Este conteúdo não pertence a esta publicação ou não está público.</p><button onClick={() => setLocation(`/p/${publicationSlug}`)} className="mt-6 rounded-full bg-[#006D77] px-5 py-3 text-sm font-semibold text-white">Voltar ao blog</button></div></div>;
  const item = content.data;
  return <div className="min-h-screen bg-[#FFF9ED] text-[#172126]"><header className="flex min-h-[76px] items-center justify-between border-b border-[#172126]/10 bg-white px-5 sm:px-8"><button onClick={() => setLocation(`/p/${publicationSlug}`)} className="font-display text-xl font-bold tracking-[-0.04em]">{publication.data.name}</button><button onClick={() => setLocation(`/p/${publicationSlug}`)} className="inline-flex items-center gap-2 text-sm font-semibold text-[#006D77]"><ArrowLeft size={15} /> Acervo</button></header><main className="mx-auto max-w-3xl px-5 py-14 lg:py-20"><div className="font-mono-brand text-[10px] font-bold uppercase tracking-[0.14em] text-[#006D77]">{item.category} · {item.type}</div><h1 className="font-display mt-4 text-5xl font-bold leading-[0.94] tracking-[-0.07em] sm:text-6xl">{item.title}</h1><p className="mt-6 text-lg leading-8 text-[#536168]">{item.summary}</p><div className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#68767B]"><Clock3 size={15} /> {item.duration}</div><article className="mt-10 border-t border-[#172126]/10 pt-8">{item.richContent ? <RichContentRenderer value={item.richContent} /> : <div className="whitespace-pre-wrap text-[17px] leading-8 text-[#35464C]">{item.body}</div>}</article></main></div>;
}
