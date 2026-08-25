import RichContentRenderer from "@/components/RichContentRenderer";
import { startLogin } from "@/const";
import { useDocumentMeta } from "@/lib/documentMeta";
import { trpc } from "@/lib/trpc";
import { ArrowLeft, Clock3, LockKeyhole } from "lucide-react";
import { useEffect } from "react";
import { useLocation, useRoute } from "wouter";

function analyticsSessionKey() {
  try {
    const key = "trama-editorial-session";
    const current = sessionStorage.getItem(key);
    if (current) return current;
    const generated = typeof crypto?.randomUUID === "function" ? crypto.randomUUID().replace(/-/g, "") : `${Date.now()}${Math.random().toString(36).slice(2)}`;
    sessionStorage.setItem(key, generated);
    return generated;
  } catch { return undefined; }
}

export default function PublicationContentDetail() {
  const [, params] = useRoute("/p/:publicationSlug/conteudo/:slug");
  const [, setLocation] = useLocation();
  const publicationSlug = params?.publicationSlug ?? "";
  const slug = params?.slug ?? "";
  const publication = trpc.publications.getBySlug.useQuery({ slug: publicationSlug }, { enabled: Boolean(publicationSlug) });
  const content = trpc.publications.contentBySlug.useQuery({ publicationSlug, slug }, { enabled: Boolean(publicationSlug && slug) });
  const item = content.data;
  const accessPreview = trpc.publications.contentAccessPreview.useQuery({ publicationSlug, slug }, { enabled: Boolean(publicationSlug && slug && content.isSuccess && !item) });
  const related = trpc.publications.relatedContent.useQuery({ publicationSlug, contentId: item?.id ?? 0 }, { enabled: Boolean(item?.id) });
  const trackEvent = trpc.publications.trackContentEvent.useMutation();
  useEffect(() => {
    if (!item?.id || !publicationSlug) return;
    trackEvent.mutate({ publicationSlug, contentId: item.id, eventType: "view", sessionKey: analyticsSessionKey() });
  }, [item?.id, publicationSlug]);
  useDocumentMeta({ title: item?.seoTitle || item?.title || publication.data?.name || "Trama CMS", description: item?.seoDescription || item?.summary || publication.data?.description || "", canonicalPath: item ? `/p/${publicationSlug}/conteudo/${item.slug}` : `/p/${publicationSlug}`, canonicalUrl: item?.canonicalUrl, imageUrl: item?.socialImageUrl || publication.data?.coverImageUrl, noIndex: item?.noIndex, siteName: publication.data?.name || "Trama CMS" });
  if (publication.isLoading || content.isLoading || (content.isSuccess && !item && accessPreview.isLoading)) return <div className="min-h-screen bg-[#FFF9ED]" />;
  const restricted = !item && accessPreview.data && accessPreview.data.accessLevel !== "public" ? accessPreview.data : undefined;
  if (publication.data && restricted) return <div className="grid min-h-screen place-items-center bg-[#FFF9ED] p-6"><section className="max-w-lg rounded-[30px] border border-[#172126]/10 bg-white p-8 text-center shadow-sm"><div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#172126] text-[#D7F052]"><LockKeyhole size={21} /></div><div className="font-mono-brand mt-5 text-[10px] font-bold uppercase tracking-[.14em] text-[#006D77]">{restricted.accessLevel === "pro" ? "Conteúdo Pro" : "Conteúdo para membros"}</div><h1 className="font-display mt-3 text-4xl font-bold tracking-[-.06em]">{restricted.title}</h1><p className="mt-4 leading-7 text-[#536168]">{restricted.summary}</p><p className="mt-4 text-sm leading-6 text-[#68767B]">Este material pertence a {publication.data.name} e exige {restricted.accessLevel === "pro" ? "acesso Pro ativo nesta publicação" : "uma sessão de leitor nesta publicação"}.</p><div className="mt-7 flex flex-wrap justify-center gap-3"><button onClick={() => startLogin(`/p/${publicationSlug}/conteudo/${slug}`)} className="rounded-full bg-[#C64C31] px-5 py-3 text-sm font-bold text-white">Entrar para acessar</button><button onClick={() => setLocation(`/p/${publicationSlug}/pro`)} className="rounded-full border border-[#006D77] px-5 py-3 text-sm font-bold text-[#006D77]">Ver benefícios</button><button onClick={() => setLocation(`/p/${publicationSlug}`)} className="rounded-full border border-[#172126]/15 px-5 py-3 text-sm font-bold text-[#172126]">Voltar ao blog</button></div></section></div>;
  if (!publication.data || !item) return <div className="grid min-h-screen place-items-center bg-[#FFF9ED] p-6"><div className="max-w-md rounded-[28px] bg-white p-8 text-center"><h1 className="font-display text-3xl font-bold">Conteúdo não encontrado</h1><p className="mt-3 text-sm leading-6 text-[#536168]">Este conteúdo não pertence a esta publicação ou não está público.</p><button onClick={() => setLocation(`/p/${publicationSlug}`)} className="mt-6 rounded-full bg-[#006D77] px-5 py-3 text-sm font-semibold text-white">Voltar ao blog</button></div></div>;
  return <div className="min-h-screen bg-[#FFF9ED] text-[#172126]"><header className="flex min-h-[76px] items-center justify-between border-b border-[#172126]/10 bg-white px-5 sm:px-8"><button onClick={() => setLocation(`/p/${publicationSlug}`)} className="font-display text-xl font-bold tracking-[-0.04em]">{publication.data.name}</button><div className="flex items-center gap-5"><button onClick={() => setLocation(`/p/${publicationSlug}/busca`)} className="text-sm font-semibold text-[#006D77]">Buscar</button><button onClick={() => setLocation(`/p/${publicationSlug}`)} className="inline-flex items-center gap-2 text-sm font-semibold text-[#006D77]"><ArrowLeft size={15} /> Acervo</button></div></header><main className="mx-auto max-w-3xl px-5 py-14 lg:py-20"><div className="font-mono-brand text-[10px] font-bold uppercase tracking-[0.14em] text-[#006D77]">{item.category} · {item.type}</div><h1 className="font-display mt-4 text-5xl font-bold leading-[0.94] tracking-[-0.07em] sm:text-6xl">{item.title}</h1><p className="mt-6 text-lg leading-8 text-[#536168]">{item.summary}</p><div className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#68767B]"><Clock3 size={15} /> {item.duration}</div>{item.author ? <button aria-label={`Ver arquivo de ${item.author.name || "autora"}`} onClick={() => setLocation(`/p/${publicationSlug}/autora/${item.author!.id}`)} className="mt-7 flex w-full items-center gap-3 rounded-2xl border border-[#172126]/10 bg-white p-4 text-left hover:border-[#006D77]/40"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#CBE7E4] font-display text-lg font-bold text-[#006D77]">{(item.author.name || "A").slice(0, 1).toUpperCase()}</span><span><span className="font-mono-brand block text-[9px] font-bold uppercase tracking-[.13em] text-[#006D77]">{item.author.role === "owner" ? "Fundadora e editora" : item.author.role === "editor" ? "Editora" : "Autora"}</span><span className="font-display block text-lg font-bold">Por {item.author.name || "Autoria editorial"}</span></span></button> : null}<article className="mt-10 border-t border-[#172126]/10 pt-8">{item.richContent ? <RichContentRenderer value={item.richContent} /> : <div className="whitespace-pre-wrap text-[17px] leading-8 text-[#35464C]">{item.body}</div>}</article>{related.data?.length ? <section className="mt-14 border-t border-[#172126]/10 pt-9"><div className="font-mono-brand text-[10px] font-bold uppercase tracking-[.14em] text-[#006D77]">Próximas leituras</div><h2 className="font-display mt-2 text-3xl font-bold">Continue por aqui</h2><div className="mt-5 grid gap-3">{related.data.map(next => <button key={next.id} onClick={() => { trackEvent.mutate({ publicationSlug, contentId: next.id, eventType: "related_open", sessionKey: analyticsSessionKey() }); setLocation(`/p/${publicationSlug}/conteudo/${next.slug}`); }} className="rounded-2xl bg-white p-5 text-left ring-1 ring-[#172126]/10 hover:ring-[#006D77]/40"><div className="font-mono-brand text-[9px] font-bold uppercase tracking-[.12em] text-[#006D77]">{next.type} · {next.category}</div><h3 className="font-display mt-2 text-xl font-bold">{next.title}</h3><p className="mt-2 line-clamp-2 text-sm leading-6 text-[#536168]">{next.summary}</p></button>)}</div></section> : null}</main></div>;
}
