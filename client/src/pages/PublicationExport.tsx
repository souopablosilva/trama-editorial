import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import { AlertTriangle, ArrowLeft, Download, FileJson, ShieldCheck, Upload } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useLocation, useRoute } from "wouter";

export default function PublicationExport() {
  const [, params] = useRoute("/p/:publicationSlug/admin/exportar");
  const [, setLocation] = useLocation();
  const publicationSlug = params?.publicationSlug ?? "";
  const { user, loading, isAuthenticated } = useAuth();
  const canManage = Boolean(isAuthenticated && user?.role === "admin");
  const publication = trpc.publications.getBySlug.useQuery({ slug: publicationSlug }, { enabled: Boolean(publicationSlug) });
  const exportQuery = trpc.publications.exportEditorialData.useQuery({ publicationSlug }, { enabled: false });
  const [packageJson, setPackageJson] = useState("");
  const preview = trpc.publications.previewEditorialImport.useMutation({ onError: (error) => toast.error(error.message) });
  const apply = trpc.publications.applyEditorialImport.useMutation({
    onSuccess: (data) => {
      toast.success(`${data.importedCount} conteúdo(s) em rascunho, ${data.importedTemplateCount} template(s), ${data.importedTagCount} tag(s) e ${data.importedPathCount ?? 0} trilha(s) importados.`);
      setPackageJson("");
      preview.reset();
    },
    onError: (error) => toast.error(error.message),
  });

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

  const readFile = async (file?: File) => {
    if (!file) return;
    if (file.size > 3_000_000) return toast.error("Use um pacote JSON de até 3 MB.");
    setPackageJson(await file.text());
    preview.reset();
  };

  if (loading) return <div className="min-h-screen bg-[#FFF9ED]" />;
  if (!isAuthenticated) return <Gate title="Entre para exportar ou importar o acervo." description="O pacote pertence à publicação atual e requer permissão de proprietária." loginPath={`/p/${publicationSlug}/admin/exportar`} />;
  if (!canManage) return <Gate title="Acesso restrito" description="Esta operação exige uma conta administradora do Trama." />;

  const conflicts = preview.data?.conflicts.length ?? 0;
  const templateConflicts = preview.data?.templateConflicts.length ?? 0;
  const tagConflicts = preview.data?.tagConflicts.length ?? 0;
  const pathConflicts = preview.data?.pathConflicts.length ?? 0;
  const pathMissingContent = preview.data?.pathMissingContent.length ?? 0;
  const hasConflicts = Boolean(conflicts || templateConflicts || tagConflicts || pathConflicts || pathMissingContent);

  return (
    <div className="min-h-screen bg-[#FFF9ED] text-[#172126]">
      <header className="flex min-h-[76px] items-center justify-between border-b border-[#172126]/10 bg-white px-5 sm:px-8">
        <div><div className="font-mono-brand text-[10px] uppercase tracking-[.13em] text-[#006D77]">Portabilidade editorial</div><h1 className="font-display text-xl font-bold">{publication.data?.name ?? "Publicação"}</h1></div>
        <button onClick={() => setLocation(`/p/${publicationSlug}/admin`)} className="inline-flex items-center gap-2 rounded-full border border-[#172126]/15 px-4 py-2 text-sm font-semibold"><ArrowLeft size={15} /> Painel</button>
      </header>
      <main className="mx-auto max-w-4xl p-5 sm:p-8">
        <section className="rounded-[30px] bg-[#172126] p-7 text-white sm:p-9">
          <div className="flex items-start gap-4"><span className="grid size-11 place-items-center rounded-2xl bg-[#D7F052] text-[#172126]"><FileJson size={21} /></span><div><div className="font-mono-brand text-[10px] uppercase tracking-[.14em] text-[#D7F052]">Portabilidade</div><h2 className="font-display mt-2 text-4xl font-bold tracking-[-.06em]">Seu acervo, no formato certo.</h2><p className="mt-4 max-w-2xl leading-7 text-[#C9DDDA]">Exporte o acervo completo. Ao importar, o Trama cria conteúdos como rascunho, templates e tags inéditos, sem publicar ou sobrescrever itens locais.</p></div></div>
        </section>

        <section className="mt-6 rounded-[28px] border border-[#172126]/10 bg-white p-6">
          <div className="flex items-start gap-3"><ShieldCheck className="mt-1 text-[#006D77]" size={20} /><div><h3 className="font-display text-2xl font-bold">Exportação segura</h3><p className="mt-2 text-sm leading-6 text-[#536168]">O pacote inclui conteúdo, templates, tags e configurações editoriais, mas exclui leitores, assinantes, entitlements, auditoria, sessões e segredos.</p></div></div>
          {exportQuery.error && <p className="mt-4 text-sm font-semibold text-[#C64C31]">{exportQuery.error.message}</p>}
          <button onClick={download} disabled={exportQuery.isFetching} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#006D77] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"><Download size={17} />{exportQuery.isFetching ? "Preparando…" : exportQuery.data ? "Baixar JSON editorial" : "Preparar exportação"}</button>
          {exportQuery.data && <p className="mt-4 text-sm text-[#536168]">Pacote preparado em {new Date(exportQuery.data.exportedAt).toLocaleString("pt-BR")}.</p>}
        </section>

        <section className="mt-6 rounded-[28px] border border-[#172126]/10 bg-white p-6">
          <div className="flex items-start gap-3"><Upload className="mt-1 text-[#C64C31]" size={20} /><div><h3 className="font-display text-2xl font-bold">Importar acervo editorial</h3><p className="mt-2 text-sm leading-6 text-[#536168]">Escolha um pacote `trama-editorial-export/v1`. A prévia bloqueia conteúdos, templates, tags e trilhas que já existem neste blog. Cada módulo de trilha deve existir no destino; nenhum item local é substituído.</p></div></div>
          <label className="mt-5 block rounded-2xl border border-dashed border-[#172126]/20 bg-[#FFF9ED] p-4 text-sm font-semibold">Selecionar arquivo JSON<input aria-label="Selecionar pacote editorial JSON" type="file" accept="application/json,.json" onChange={(event) => void readFile(event.target.files?.[0])} className="mt-2 block w-full text-sm font-normal" /></label>
          {packageJson && <button onClick={() => preview.mutate({ publicationSlug, packageJson })} disabled={preview.isPending} className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[#006D77] px-4 py-2.5 text-sm font-semibold text-[#006D77] disabled:opacity-50"><FileJson size={16} />{preview.isPending ? "Validando…" : "Ver prévia"}</button>}
          {preview.data && <div className="mt-5 rounded-2xl bg-[#E8F2F0] p-4 text-sm"><strong>{preview.data.newCount} conteúdo(s)</strong> podem entrar como rascunho de um total de {preview.data.incomingCount}. <strong>{preview.data.newTemplates} template(s)</strong> podem ser criados de um total de {preview.data.incomingTemplates}. <strong>{preview.data.newTags ?? 0} tag(s)</strong> podem ser criadas de um total de {preview.data.incomingTags ?? 0}. <strong>{preview.data.newPaths ?? 0} trilha(s)</strong> podem entrar como rascunho de um total de {preview.data.incomingPaths ?? 0}.{hasConflicts ? <div className="mt-3 space-y-2 text-[#A03C27]">{conflicts ? <Conflict detail={`${conflicts} slug(s) já existe(m): ${preview.data.conflicts.map((item) => item.slug).join(", ")}.`} /> : null}{templateConflicts ? <Conflict detail={`${templateConflicts} template(s) já existe(m): ${preview.data.templateConflicts.map((item) => item.title).join(", ")}.`} /> : null}{tagConflicts ? <Conflict detail={`${tagConflicts} tag(s) já existe(m): ${(preview.data.tagConflicts ?? []).map((item) => item.name).join(", ")}.`} /> : null}{pathConflicts ? <Conflict detail={`${pathConflicts} trilha(s) já existe(m): ${(preview.data.pathConflicts ?? []).map((item) => item.slug).join(", ")}.`} /> : null}{pathMissingContent ? <Conflict detail={`${pathMissingContent} módulo(s) de trilha não existe(m) neste blog: ${(preview.data.pathMissingContent ?? []).join(", ")}.`} /> : null}<p>Corrija o pacote ou importe em outro blog.</p></div> : <button onClick={() => apply.mutate({ publicationSlug, packageJson })} disabled={apply.isPending} className="mt-4 rounded-xl bg-[#C64C31] px-4 py-2.5 font-semibold text-white disabled:opacity-50">{apply.isPending ? "Importando…" : "Importar pacote"}</button>}</div>}
        </section>
      </main>
    </div>
  );
}

function Conflict({ detail }: { detail: string }) { return <div className="flex gap-2"><AlertTriangle size={16} /><span>{detail}</span></div>; }

function Gate({ title, description, loginPath }: { title: string; description: string; loginPath?: string }) { return <div className="grid min-h-screen place-items-center bg-[#172126] p-5 text-white"><div className="max-w-md rounded-[28px] border border-white/15 bg-white/[0.06] p-8"><h1 className="font-display text-4xl font-bold tracking-[-.06em]">{title}</h1><p className="mt-3 leading-7 text-[#C9DDDA]">{description}</p>{loginPath && <button onClick={() => startLogin(loginPath)} className="mt-6 rounded-full bg-[#C64C31] px-5 py-3 font-semibold">Entrar</button>}</div></div>; }
