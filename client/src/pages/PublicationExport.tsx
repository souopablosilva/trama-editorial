import { t } from "@/lib/i18n";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import { WorkspaceMobileNav } from "@/components/WorkspaceMobileNav";
import { WorkspaceSidebar } from "@/pages/PublicationManager";
import { AlertTriangle, ArrowLeft, Download, FileJson, ShieldCheck, Upload } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useLocation, useRoute } from "wouter";

export default function PublicationExport() {
  const [, params] = useRoute("/:accountSlug/:publicationSlug/admin/export");
  const [, setLocation] = useLocation();
  const accountSlug = params?.accountSlug ?? "";
  const publicationSlug = params?.publicationSlug ?? "";
  const { loading, isAuthenticated } = useAuth();
  const canManage = Boolean(isAuthenticated);
  const publication = trpc.publications.getBySlug.useQuery({ slug: publicationSlug }, { enabled: Boolean(publicationSlug) });
  const exportQuery = trpc.publications.exportEditorialData.useQuery({ publicationSlug }, { enabled: false });
  const [packageJson, setPackageJson] = useState("");
  const preview = trpc.publications.previewEditorialImport.useMutation({ onError: error => toast.error(error.message) });
  const apply = trpc.publications.applyEditorialImport.useMutation({
    onSuccess: data => {
      toast.success(t("{{content}} conteúdo(s), {{templates}} template(s), {{tags}} tag(s), {{paths}} trilha(s), {{navigation}} item(ns) de menu e {{relations}} relação(ões) importados.", {
        content: data.importedCount,
        templates: data.importedTemplateCount,
        tags: data.importedTagCount,
        paths: data.importedPathCount ?? 0,
        navigation: data.importedNavigationCount ?? 0,
        relations: data.importedRelationCount ?? 0,
      }));
      setPackageJson("");
      preview.reset();
    },
    onError: error => toast.error(error.message),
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
    if (file.size > 3_000_000) return toast.error(t("Use um pacote JSON de até 3 MB."));
    setPackageJson(await file.text());
    preview.reset();
  };

  if (loading) return <div className="min-h-screen bg-[#F3F5F7]" />;
  if (!isAuthenticated) return <Gate title={t("Entre para mover o acervo editorial.")} description={t("O pacote pertence à publicação atual e requer permissão administrativa.")} loginPath={`/${accountSlug}/${publicationSlug}/admin/export`} />;
  if (publication.isLoading) return <div className="min-h-screen bg-[#F3F5F7]" />;
  if (!publication.data) return <div className="grid min-h-screen place-items-center bg-[#F3F5F7] p-6"><div className="rounded-[28px] bg-white p-8 text-center"><h1 className="font-display text-3xl font-bold text-[#152133]">{t("Publicação não encontrada")}</h1><button onClick={() => setLocation("/admin")} className="mt-5 rounded-xl bg-[#277E76] px-5 py-3 text-sm font-semibold text-white">{t("Voltar ao portfólio")}</button></div></div>;
  const conflicts = preview.data?.conflicts.length ?? 0;
  const templateConflicts = preview.data?.templateConflicts.length ?? 0;
  const tagConflicts = preview.data?.tagConflicts.length ?? 0;
  const pathConflicts = preview.data?.pathConflicts.length ?? 0;
  const pathMissingContent = preview.data?.pathMissingContent.length ?? 0;
  const navigationConflicts = preview.data?.navigationConflicts.length ?? 0;
  const relationConflicts = preview.data?.relationConflicts.length ?? 0;
  const relationMissingContent = preview.data?.relationMissingContent.length ?? 0;
  const hasConflicts = Boolean(conflicts || templateConflicts || tagConflicts || pathConflicts || pathMissingContent || relationMissingContent);

  return <div className="min-h-screen bg-[#F3F5F7] text-[#152133]"><div className="flex"><WorkspaceSidebar publication={publication.data} active="Portabilidade" /><div className="min-w-0 flex-1"><header className="flex min-h-[76px] items-center justify-between border-b border-[#152133]/10 bg-white px-5 sm:px-8"><div><div className="font-mono-brand text-[10px] uppercase tracking-[.13em] text-[#277E76]">{t("Portabilidade editorial")}</div><h1 className="font-display text-xl font-bold">{t("Exportar e importar")}</h1></div><div className="flex items-center gap-2"><WorkspaceMobileNav publication={publication.data} accountSlug={accountSlug} active="Portabilidade" /><button onClick={() => setLocation(`/${accountSlug}/${publicationSlug}/admin`)} className="inline-flex items-center gap-2 rounded-xl border border-[#152133]/15 px-4 py-2 text-sm font-semibold"><ArrowLeft size={15} /> {t("Visão geral")}</button></div></header><main className="mx-auto max-w-6xl p-5 sm:p-8"><section className="rounded-[30px] bg-[#152133] p-7 text-white sm:p-9"><div className="flex flex-col justify-between gap-5 md:flex-row md:items-end"><div><div className="font-mono-brand text-[10px] uppercase tracking-[.14em] text-[#9FE7D7]">{t("Acervo portátil")}</div><h2 className="font-display mt-3 text-4xl font-bold tracking-[-.065em]">{t("Seu acervo,")}<br />{t("no formato certo.")}</h2><p className="mt-4 max-w-2xl leading-7 text-[#B9C5CF]">{t("Exporte dados editoriais seguros. Ao importar, o Trama cria itens inéditos como rascunho e nunca substitui o acervo local.")}</p></div><div className="rounded-2xl border border-white/10 bg-white/[.04] p-4"><div className="font-mono-brand text-[9px] uppercase tracking-[.14em] text-[#9FE7D7]">{t("Política de importação")}</div><p className="mt-2 max-w-[14rem] text-sm leading-5 text-[#B9C5CF]">{t("Conflitos e módulos ausentes bloqueiam o pacote inteiro.")}</p></div></div></section><section className="mt-7 grid gap-6 xl:grid-cols-2"><article className="rounded-[28px] border border-[#152133]/10 bg-white p-6"><div className="flex items-start gap-3"><ShieldCheck className="mt-1 text-[#277E76]" size={20} /><div><div className="font-mono-brand text-[10px] font-bold uppercase tracking-[.13em] text-[#277E76]">{t("Exportação segura")}</div><h3 className="font-display mt-2 text-3xl font-bold tracking-[-.05em]">{t("Preparar pacote JSON.")}</h3><p className="mt-2 text-sm leading-6 text-[#617084]">{t("Inclui conteúdo, templates, tags e configurações editoriais. Exclui leitores, assinantes, entitlements, auditoria, sessões e segredos.")}</p></div></div>{exportQuery.error ? <p className="mt-4 text-sm font-semibold text-[#A83A32]">{exportQuery.error.message}</p> : null}<button onClick={download} disabled={exportQuery.isFetching} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#277E76] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"><Download size={17} />{exportQuery.isFetching ? "Preparando…" : exportQuery.data ? "Baixar JSON editorial" : "Preparar exportação"}</button>{exportQuery.data ? <p className="mt-4 text-sm text-[#617084]">{t("Pacote preparado em")}{new Date(exportQuery.data.exportedAt).toLocaleString("pt-BR")}.</p> : null}</article><article className="rounded-[28px] border border-[#152133]/10 bg-white p-6"><div className="flex items-start gap-3"><Upload className="mt-1 text-[#277E76]" size={20} /><div><div className="font-mono-brand text-[10px] font-bold uppercase tracking-[.13em] text-[#277E76]">{t("Importação transacional")}</div><h3 className="font-display mt-2 text-3xl font-bold tracking-[-.05em]">{t("Trazer acervo com segurança.")}</h3><p className="mt-2 text-sm leading-6 text-[#617084]">{t("Escolha um pacote `trama-editorial-export/v1`. A prévia bloqueia itens que já existem neste blog e itens de trilha sem conteúdo local correspondente.")}</p></div></div><label className="mt-6 block rounded-2xl border border-dashed border-[#152133]/20 bg-[#F3F5F7] p-4 text-sm font-semibold">{t("Selecionar arquivo JSON")}<input aria-label={t("Selecionar pacote editorial JSON")} type="file" accept="application/json,.json" onChange={event => void readFile(event.target.files?.[0])} className="mt-2 block w-full text-sm font-normal" /></label>{packageJson ? <button onClick={() => preview.mutate({ publicationSlug, packageJson })} disabled={preview.isPending} className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[#277E76] px-4 py-2.5 text-sm font-semibold text-[#277E76] disabled:opacity-50"><FileJson size={16} />{preview.isPending ? "Validando…" : "Ver prévia"}</button> : null}</article></section>{preview.data ? <section className="mt-6 rounded-[28px] border border-[#152133]/10 bg-white p-6"><div className="flex items-start gap-3"><FileJson className="mt-1 text-[#277E76]" size={20} /><div><div className="font-mono-brand text-[10px] font-bold uppercase tracking-[.13em] text-[#277E76]">{t("Prévia do pacote")}</div><h3 className="font-display mt-2 text-3xl font-bold tracking-[-.05em]">{t("Conferir antes de gravar.")}</h3></div></div><p className="mt-4 text-sm leading-7 text-[#617084]"><strong>{preview.data.newCount} {t("conteúdo(s)")}</strong> {t("podem entrar como rascunho de")}{preview.data.incomingCount}. <strong>{preview.data.newTemplates} {t("template(s)")}</strong> de {preview.data.incomingTemplates}. <strong>{preview.data.newTags ?? 0} {t("tag(s)")}</strong> de {preview.data.incomingTags ?? 0}. <strong>{preview.data.newPaths ?? 0} {t("trilha(s)")}</strong> de {preview.data.incomingPaths ?? 0}. <strong>{preview.data.newNavigation ?? 0} {t("item(ns) de menu")}</strong> de {preview.data.incomingNavigation ?? 0}. <strong>{preview.data.newRelations ?? 0} {t("relação(ões)")}</strong> de {preview.data.incomingRelations ?? 0}.</p>{navigationConflicts || relationConflicts ? <p className="mt-3 rounded-2xl border border-[#D89B35]/25 bg-[#FFF5DE] p-4 text-sm text-[#7B5416]">{t("Itens de menu e relações que já existem serão preservados e ignorados; somente os inéditos serão importados.")}</p> : null}{hasConflicts ? <div className="mt-5 rounded-2xl border border-[#A83A32]/25 bg-[#FCE8E7] p-4 text-sm text-[#8B312A]"><div className="flex items-center gap-2 font-semibold"><AlertTriangle size={16} /> {t("O pacote não pode ser aplicado.")}</div><div className="mt-3 space-y-2">{conflicts ? <Conflict detail={`${conflicts} slug(s) já existe(m): ${preview.data.conflicts.map(item => item.slug).join(", ")}.`} /> : null}{templateConflicts ? <Conflict detail={`${templateConflicts} template(s) já existe(m): ${preview.data.templateConflicts.map(item => item.title).join(", ")}.`} /> : null}{tagConflicts ? <Conflict detail={`${tagConflicts} tag(s) já existe(m): ${(preview.data.tagConflicts ?? []).map(item => item.name).join(", ")}.`} /> : null}{pathConflicts ? <Conflict detail={`${pathConflicts} trilha(s) já existe(m): ${(preview.data.pathConflicts ?? []).map(item => item.slug).join(", ")}.`} /> : null}{pathMissingContent ? <Conflict detail={`${pathMissingContent} módulo(s) de trilha não existe(m) neste blog: ${(preview.data.pathMissingContent ?? []).join(", ")}.`} /> : null}{relationMissingContent ? <Conflict detail={`${relationMissingContent} conteúdo(s) de relação editorial não existe(m) neste blog: ${(preview.data.relationMissingContent ?? []).join(", ")}.`} /> : null}<p>{t("Corrija o pacote ou importe em outro blog.")}</p></div></div> : <button onClick={() => apply.mutate({ publicationSlug, packageJson })} disabled={apply.isPending} className="mt-5 rounded-xl bg-[#277E76] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{apply.isPending ? "Importando…" : "Importar pacote"}</button>}</section> : null}</main></div></div></div>;
}

function Conflict({ detail }: { detail: string }) { return <div>{detail}</div>; }
function Gate({ title, description, loginPath }: { title: string; description: string; loginPath?: string }) { return <div className="grid min-h-screen place-items-center bg-[#101827] p-5 text-white"><div className="max-w-md rounded-[28px] border border-white/10 bg-white/[.04] p-8"><h1 className="font-display text-4xl font-bold tracking-[-.06em]">{title}</h1><p className="mt-3 leading-7 text-[#B9C5CF]">{description}</p>{loginPath ? <button onClick={() => startLogin(loginPath)} className="mt-6 rounded-xl bg-[#5EE0C2] px-5 py-3 font-semibold text-[#101827]">{t("Entrar no Trama")}</button> : null}</div></div>; }
