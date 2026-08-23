import ContentPresentation from "@/components/ContentPresentation";
import { trpc } from "@/lib/trpc";
import { useRoute, useLocation } from "wouter";

export default function ContentDetail() {
  const [, params] = useRoute("/conteudo/:slug");
  const [, setLocation] = useLocation();
  const { data: item, isLoading } = trpc.content.getBySlug.useQuery({ slug: params?.slug ?? "" });

  if (isLoading) return <div className="min-h-screen bg-[#FBF8F0] p-10"><div className="mx-auto h-80 max-w-3xl animate-pulse rounded-3xl bg-[#EAE4F2]" /></div>;
  if (!item) return <div className="min-h-screen bg-[#FBF8F0] p-10"><div className="mx-auto max-w-xl rounded-3xl bg-white p-8"><h1 className="font-display text-3xl font-bold">Conteúdo não encontrado</h1><button onClick={() => setLocation("/news")} className="mt-5 font-semibold text-[#6D26C5]">Voltar para News</button></div></div>;

  return <ContentPresentation item={item} />;
}
