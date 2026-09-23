import { t } from "@/lib/i18n";
import ContentPresentation from "@/components/ContentPresentation";
import SaveToLibraryButton from "@/components/SaveToLibraryButton";
import { trpc } from "@/lib/trpc";
import { useRoute, useLocation } from "wouter";

export default function ContentDetail() {
  const [, params] = useRoute("/tutoriaisdeia/conteudo/:slug");
  const [, setLocation] = useLocation();
  const { data: item, isLoading } = trpc.publications.contentBySlug.useQuery({ publicationSlug: "tutoriais-de-ia", slug: params?.slug ?? "" });
  const related = trpc.publications.relatedContent.useQuery({ publicationSlug: "tutoriais-de-ia", contentId: item?.id ?? 1 }, { enabled: Boolean(item?.id) });

  if (isLoading) return <div className="min-h-screen bg-[#FFF9ED] p-10"><div className="mx-auto h-80 max-w-3xl animate-pulse rounded-3xl bg-[#E7F1EF]" /></div>;
  if (!item) return <div className="min-h-screen bg-[#FFF9ED] p-10"><div className="mx-auto max-w-xl rounded-3xl bg-white p-8"><h1 className="font-display text-3xl font-bold">{t("Conteúdo não encontrado")}</h1><button onClick={() => setLocation("/tutoriaisdeia/news")} className="mt-5 font-semibold text-[#006D77]">{t("Voltar para News")}</button></div></div>;

  return <ContentPresentation item={item} basePath="/tutoriaisdeia" nextReading={related.data?.[0] ?? null} utilityAction={<SaveToLibraryButton publicationSlug="tutoriais-de-ia" contentId={item.id} />} />;
}
