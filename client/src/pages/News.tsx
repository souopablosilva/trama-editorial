import { t } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { ArrowUpRight, Clock3, Newspaper, Sparkles } from "lucide-react";
import PublicHeader from "@/components/PublicHeader";
import { UnavailablePage, usePageAvailability } from "@/components/PageAvailability";
import { useLocation } from "wouter";

function formatDate(value: Date | string | null) {
  if (!value) return "Atualizado agora";
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(value));
}

export default function News() {
  const [, setLocation] = useLocation();
  const access = usePageAvailability("news");
  const { data: news, isLoading } = trpc.publications.content.useQuery({ publicationSlug: "tutoriais-de-ia", type: "news" });

  if (!access.isLoading && !access.isPublished) return <UnavailablePage pageKey="news" />;
  return (
    <div className="min-h-screen bg-[#FFF9ED] text-[#172126]">
      <PublicHeader />
      <main className="mx-auto max-w-[1180px] px-5 py-14 lg:px-8 lg:py-20">
        <div className="max-w-3xl">
          <div className="font-mono-brand text-[11px] uppercase tracking-[0.14em] text-[#006D77]">News</div>
          <h1 className="font-display mt-3 text-5xl font-bold leading-[0.92] tracking-[-0.07em] sm:text-6xl">{t("O que mudou — e o que vale aplicar.")}</h1>
          <p className="mt-6 text-lg leading-8 text-[#536168]">{t("Atualizações curtas sobre IA, explicadas pelo impacto no trabalho. Toda News pode apontar para um guia ou workflow quando há algo útil para testar.")}</p>
        </div>

        {isLoading && <div className="mt-12 grid gap-4 md:grid-cols-2"><div className="h-72 animate-pulse rounded-[24px] bg-[#E7F1EF]" /><div className="h-72 animate-pulse rounded-[24px] bg-[#E7F1EF]" /></div>}
        {!isLoading && news?.length === 0 && (
          <div className="mt-12 rounded-[28px] border border-dashed border-[#006D77]/35 bg-[#E8F2F0] p-8 sm:p-12">
            <Newspaper size={28} className="text-[#006D77]" />
            <h2 className="font-display mt-5 text-3xl font-bold tracking-[-0.05em]">{t("A primeira News está a caminho.")}</h2>
            <p className="mt-3 max-w-xl leading-7 text-[#536168]">{t("As atualizações serão publicadas diretamente pelo time editorial no backoffice. Sem depender de newsletter para manter o portal vivo e atualizado.")}</p>
          </div>
        )}
        {!isLoading && news && news.length > 0 && (
          <div className="mt-12 grid gap-5 md:grid-cols-2">
            {news.map((item, index) => (
              <article key={item.id} className={`group flex min-h-[280px] flex-col rounded-[26px] border border-[#172126]/10 p-6 ${index === 0 ? "bg-[#172126] text-white md:col-span-2 md:min-h-[340px]" : "bg-white"}`}>
                <div className="flex items-center justify-between text-xs font-semibold"><span className={`font-mono-brand uppercase tracking-[0.12em] ${index === 0 ? "text-[#D7F052]" : "text-[#006D77]"}`}>{item.category}</span><span className={index === 0 ? "text-[#C9DDDA]" : "text-[#68767B]"}>{formatDate(item.publishedAt)}</span></div>
                <h2 className={`font-display mt-8 max-w-3xl text-3xl font-bold leading-[1] tracking-[-0.06em] ${index === 0 ? "sm:text-5xl" : ""}`}>{item.title}</h2>
                <p className={`mt-4 max-w-2xl leading-7 ${index === 0 ? "text-[#C9DDDA]" : "text-[#536168]"}`}>{item.summary}</p>
                <button onClick={() => setLocation(`/tutoriaisdeia/conteudo/${item.slug}`)} className={`mt-auto inline-flex w-fit items-center gap-2 pt-7 text-sm font-bold ${index === 0 ? "text-[#D7F052]" : "text-[#006D77]"}`}>{t("Ler atualização")}<ArrowUpRight size={16} /></button>
              </article>
            ))}
          </div>
        )}
        <div className="mt-14 flex items-center gap-3 rounded-2xl border border-[#172126]/10 bg-white p-4 text-sm text-[#536168]"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#D7F052]"><Sparkles size={16} /></span><span>{t("News editorial, sem hype: publicamos apenas atualizações que ajudam a tomar uma decisão ou executar melhor uma tarefa.")}</span></div>
      </main>
    </div>
  );
}
