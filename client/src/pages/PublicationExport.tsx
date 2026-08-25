import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import { ArrowLeft, Download, FileJson, ShieldCheck } from "lucide-react";
import { useLocation, useRoute } from "wouter";

export default function PublicationExport() {
  const [, params] = useRoute("/p/:publicationSlug/admin/exportar");
  const [, setLocation] = useLocation();
  const publicationSlug = params?.publicationSlug ?? "";
  const { user, loading, isAuthenticated } = useAuth();
  const canManage = Boolean(isAuthenticated && user?.role === "admin");
  const publication = trpc.publications.getBySlug.useQuery({ slug: publicationSlug }, { enabled: Boolean(publicationSlug) });
  const exportQuery = trpc.publications.exportEditorialData.useQuery({ publicationSlug }, { enabled: false });
  const download = () => {
    if (!exportQuery.data) return void exportQuery.refetch();
    const blob = new Blob([JSON.stringify(exportQuery.data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${publicationSlug || "publicacao"}-editorial-export.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };
  if (loading) return <div className="min-h-screen bg-[#FFF9ED]" />;
  if (!isAuthenticated) return <div className="grid min-h-screen place-items-center bg-[#172126] p-5 text-white"><div className="max-w-md rounded-[28px] border border-white/15 bg-white/[0.06] p-8"><div className="font-mono-brand text-[10px] uppercase tracking-[.14em] text-[#D7F052]">Exportação editorial</div><h1 className="font-display mt-3 text-4xl font-bold tracking-[-.06em]">Entre para exportar o acervo.</h1><p className="mt-3 leading-7 text-[#C9DDDA]">O arquivo pertence à publicação atual e requer permissão de proprietária.</p><button onClick={() => startLogin(`/p/${publicationSlug}/admin/exportar`)} className="mt-6 rounded-full bg-[#C64C31] px-5 py-3 font-semibold">Entrar</button></div></div>;
  if (!canManage) return <div className="grid min-h-screen place-items-center bg-[#172126] p-5 text-white"><div className="max-w-md rounded-[28px] border border-white/15 bg-white/[0.06] p-8"><h1 className="font-display text-4xl font-bold tracking-[-.06em]">Acesso restrito</h1><p className="mt-3 leading-7 text-[#C9DDDA]">Esta operação exige uma conta administradora do Trama.</p></div></div>;
  return <div className="min-h-screen bg-[#FFF9ED] text-[#172126]"><header className="flex min-h-[76px] items-center justify-between border-b border-[#172126]/10 bg-white px-5 sm:px-8"><div><div className="font-mono-brand text-[10px] uppercase tracking-[.13em] text-[#006D77]">Exportação editorial</div><h1 className="font-display text-xl font-bold">{publication.data?.name ?? "Publicação"}</h1></div><button onClick={() => setLocation(`/p/${publicationSlug}/admin`)} className="inline-flex items-center gap-2 rounded-full border border-[#172126]/15 px-4 py-2 text-sm font-semibold"><ArrowLeft size={15} /> Painel</button></header><main className="mx-auto max-w-4xl p-5 sm:p-8"><section className="rounded-[30px] bg-[#172126] p-7 text-white sm:p-9"><div className="flex items-start gap-4"><span className="grid size-11 place-items-center rounded-2xl bg-[#D7F052] text-[#172126]"><FileJson size={21} /></span><div><div className="font-mono-brand text-[10px] uppercase tracking-[.14em] text-[#D7F052]">Portabilidade</div><h2 className="font-display mt-2 text-4xl font-bold tracking-[-.06em]">Seu acervo, no formato certo.</h2><p className="mt-4 max-w-2xl leading-7 text-[#C9DDDA]">Gere um JSON com conteúdo, templates, tags, navegação, trilhas e relações da publicação atual. Leitores, assinantes, histórico de auditoria, sessões e dados de autenticação não fazem parte do arquivo.</p></div></div></section><section className="mt-6 rounded-[28px] border border-[#172126]/10 bg-white p-6"><div className="flex items-start gap-3"><ShieldCheck className="mt-1 text-[#006D77]" size={20} /><div><h3 className="font-display text-2xl font-bold">Escopo seguro e portátil</h3><p className="mt-2 text-sm leading-6 text-[#536168]">A exportação remove identificadores internos de publicação e autoria, e não inclui chaves, consentimentos ou dados de audiência.</p></div></div>{exportQuery.error && <p className="mt-4 text-sm font-semibold text-[#C64C31]">{exportQuery.error.message}</p>}<button onClick={download} disabled={exportQuery.isFetching} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#006D77] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"><Download size={17} />{exportQuery.isFetching ? "Preparando…" : exportQuery.data ? "Baixar JSON editorial" : "Preparar exportação"}</button>{exportQuery.data && <p className="mt-4 text-sm text-[#536168]">Pacote preparado em {new Date(exportQuery.data.exportedAt).toLocaleString("pt-BR")}.</p>}</section></main></div>;
}
