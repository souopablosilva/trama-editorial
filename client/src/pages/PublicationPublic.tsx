import { t } from "@/lib/i18n";
/** Design: Roteador de homes públicas — mantém o padrão do CMS como fallback e libera experiências autorais por publicação. */
import { resolvePublicationHome } from "@/components/PublicationHomeRegistry";
import { publicationRouteKey } from "@/lib/publicationRoutes";
import { trpc } from "@/lib/trpc";
import { ArrowRight, BookOpenCheck, Sparkles } from "lucide-react";
import { useLocation, useRoute } from "wouter";

export default function PublicationPublic({ publicationSlug, accountSlug, rootRoute = false }: { publicationSlug?: string; accountSlug?: string; rootRoute?: boolean }) {
  const [, params] = useRoute("/:accountSlug/:publicationSlug");
  const [, setLocation] = useLocation();
  const resolvedAccountSlug = accountSlug ?? params?.accountSlug ?? "";
  const slug = publicationSlug ?? params?.publicationSlug ?? "";
  const scopedSlug = resolvedAccountSlug ? publicationRouteKey(resolvedAccountSlug, slug) : slug;
  const publicBase = rootRoute ? "" : `/${resolvedAccountSlug}/${slug}`;
  const adminBase = rootRoute ? "/admin" : `/${resolvedAccountSlug}/${slug}/admin`;
  const publication = trpc.publications.getBySlug.useQuery({ slug: scopedSlug }, { enabled: Boolean(scopedSlug) });
  const content = trpc.publications.content.useQuery({ publicationSlug: scopedSlug }, { enabled: Boolean(scopedSlug && publication.data) });
  const navigation = trpc.publications.navigation.useQuery({ publicationSlug: scopedSlug }, { enabled: Boolean(scopedSlug && publication.data) });
  if (publication.isLoading) return <div className="min-h-screen bg-[#FFF9ED]" />;
  if (!publication.data) return <div className="grid min-h-screen place-items-center bg-[#FFF9ED] p-6"><div className="rounded-[28px] bg-white p-8 text-center"><h1 className="font-display text-3xl font-bold">{t("Blog não encontrado")}</h1></div></div>;
  const blog = publication.data;
  const CustomHome = resolvePublicationHome(slug, blog.theme);
  if (CustomHome) return <CustomHome publication={blog} content={content.data ?? []} navigation={navigation.data ?? []} isContentLoading={content.isLoading} publicBase={publicBase} publicationQuerySlug={scopedSlug} onOpenContent={(contentSlug) => setLocation(`${publicBase}/content/${contentSlug}`)} onOpenAdmin={() => setLocation(adminBase)} />;
  return <div className="min-h-screen bg-[#FFF9ED] text-[#172126]"><header className="flex min-h-[76px] items-center justify-between gap-5 border-b border-[#172126]/10 bg-white px-5 sm:px-8"><button onClick={() => setLocation(publicBase)} className="font-display text-xl font-bold tracking-[-0.04em]">{blog.name}</button><nav aria-label={t("Navegação da publicação")} className="hidden flex-1 justify-center gap-5 md:flex">{navigation.data?.map(item => <button key={item.key} onClick={() => setLocation(item.key === "paths" ? `${publicBase}/paths` : publicBase)} className="text-sm font-semibold text-[#425057] hover:text-[#006D77]">{item.label}</button>)}</nav><button onClick={() => setLocation(adminBase)} className="rounded-full border border-[#172126]/15 px-4 py-2 text-sm font-semibold">{t("Administração")}</button></header><main className="mx-auto max-w-[1180px] px-5 py-14 lg:px-8 lg:py-20"><section className="rounded-[32px] bg-[#172126] p-7 text-white sm:p-12"><div className="inline-flex items-center gap-2 rounded-full bg-[#D7F052] px-3 py-1.5 font-mono-brand text-[10px] font-bold uppercase tracking-[0.13em] text-[#172126]"><Sparkles size={13} /> {t("Publicação independente")}</div><h1 className="font-display mt-6 max-w-4xl text-5xl font-bold leading-[0.92] tracking-[-0.07em] sm:text-7xl">{blog.name}</h1><p className="mt-6 max-w-2xl text-lg leading-8 text-[#C9DDDA]">{blog.description}</p></section><section className="mt-12"><div className="flex items-end justify-between gap-4"><div><div className="font-mono-brand text-[10px] font-bold uppercase tracking-[0.13em] text-[#006D77]">{t("Acervo desta publicação")}</div><h2 className="font-display mt-2 text-4xl font-bold tracking-[-0.06em]">{t("Conteúdo recente")}</h2></div><BookOpenCheck className="text-[#006D77]" size={25} /></div><div className="mt-6 grid gap-4 md:grid-cols-2">{content.isLoading ? <><div className="h-56 animate-pulse rounded-[24px] bg-[#E8F2F0]" /><div className="h-56 animate-pulse rounded-[24px] bg-[#E8F2F0]" /></> : content.data?.length ? content.data.map(item => <article key={item.id} className="rounded-[24px] border border-[#172126]/10 bg-white p-5"><div className="font-mono-brand text-[10px] font-bold uppercase tracking-[0.12em] text-[#006D77]">{item.type}</div><h3 className="font-display mt-2 text-2xl font-bold tracking-[-0.045em]">{item.title}</h3><p className="mt-2 text-sm leading-6 text-[#536168]">{item.summary}</p><button onClick={() => setLocation(`${publicBase}/content/${item.slug}`)} className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-[#006D77]">Abrir <ArrowRight size={15} /></button></article>) : <div className="rounded-[24px] bg-[#F2E9D8] p-6 text-sm text-[#536168]">{t("Este blog ainda não publicou conteúdo.")}</div>}</div></section></main></div>;
}
