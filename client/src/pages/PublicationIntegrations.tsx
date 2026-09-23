import { t } from "@/lib/i18n";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import { WorkspaceSidebar } from "@/pages/PublicationManager";
import { AlertTriangle, ArrowLeft, Copy, KeyRound, ShieldCheck, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useLocation, useRoute } from "wouter";

export default function PublicationIntegrations() {
  const [, params] = useRoute("/p/:publicationSlug/admin/integracoes");
  const [, setLocation] = useLocation();
  const publicationSlug = params?.publicationSlug ?? "";
  const { user, loading, isAuthenticated } = useAuth();
  const canManage = Boolean(isAuthenticated && user?.role === "admin");
  const utils = trpc.useUtils();
  const publication = trpc.publications.getBySlug.useQuery({ slug: publicationSlug }, { enabled: Boolean(publicationSlug) });
  const keys = trpc.publications.apiKeys.useQuery({ publicationSlug }, { enabled: canManage && Boolean(publicationSlug) });
  const [label, setLabel] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [createdSecret, setCreatedSecret] = useState<string | null>(null);
  const create = trpc.publications.createApiKey.useMutation({
    onSuccess: data => {
      setCreatedSecret(data.secret);
      setLabel("");
      setExpiresAt("");
      void utils.publications.apiKeys.invalidate({ publicationSlug });
      toast.success(t("Chave criada. Copie o segredo agora."));
    },
    onError: error => toast.error(error.message),
  });
  const revoke = trpc.publications.revokeApiKey.useMutation({
    onSuccess: () => {
      void utils.publications.apiKeys.invalidate({ publicationSlug });
      toast.success(t("Chave revogada."));
    },
    onError: error => toast.error(error.message),
  });
  const copySecret = async () => {
    if (!createdSecret) return;
    await navigator.clipboard.writeText(createdSecret);
    toast.success(t("Chave copiada."));
  };

  if (loading) return <div className="min-h-screen bg-[#F3F5F7]" />;
  if (!isAuthenticated) return <Gate title={t("Entre para gerir integrações.")} description={t("As chaves pertencem à publicação atual e exigem permissão administrativa.")} onLogin={() => startLogin(`/p/${publicationSlug}/admin/integracoes`)} />;
  if (!canManage) return <Gate title={t("Acesso restrito")} description={t("Esta área exige uma conta administradora do Trama.")} />;
  if (publication.isLoading) return <div className="min-h-screen bg-[#F3F5F7]" />;
  if (!publication.data) return <div className="grid min-h-screen place-items-center bg-[#F3F5F7] p-6"><div className="rounded-[28px] bg-white p-8 text-center"><h1 className="font-display text-3xl font-bold text-[#152133]">{t("Publicação não encontrada")}</h1><button onClick={() => setLocation("/admin")} className="mt-5 rounded-xl bg-[#277E76] px-5 py-3 text-sm font-semibold text-white">{t("Voltar ao portfólio")}</button></div></div>;

  return <div className="min-h-screen bg-[#F3F5F7] text-[#152133]"><div className="flex"><WorkspaceSidebar publication={publication.data} active="Integrações" /><div className="min-w-0 flex-1"><header className="flex min-h-[76px] items-center justify-between border-b border-[#152133]/10 bg-white px-5 sm:px-8"><div><div className="font-mono-brand text-[10px] uppercase tracking-[.13em] text-[#277E76]">{t("Integrações contextuais")}</div><h1 className="font-display text-xl font-bold">{t("Chaves da publicação")}</h1></div><button onClick={() => setLocation(`/p/${publicationSlug}/admin`)} className="inline-flex items-center gap-2 rounded-xl border border-[#152133]/15 px-4 py-2 text-sm font-semibold"><ArrowLeft size={15} /> {t("Visão geral")}</button></header><main className="mx-auto max-w-6xl p-5 sm:p-8"><section className="rounded-[30px] bg-[#152133] p-7 text-white sm:p-9"><div className="flex flex-col justify-between gap-5 md:flex-row md:items-end"><div><div className="font-mono-brand text-[10px] uppercase tracking-[.14em] text-[#9FE7D7]">{t("Credenciais por publicação")}</div><h2 className="font-display mt-3 text-4xl font-bold tracking-[-.065em]">{t("Integre sem atravessar")}<br />{t("o limite do blog.")}</h2><p className="mt-4 max-w-2xl leading-7 text-[#B9C5CF]">{t("Cada chave pertence somente à publicação selecionada. O segredo é exibido uma única vez; o banco guarda apenas hash, prefixo e estado.")}</p></div><div className="rounded-2xl border border-white/10 bg-white/[.04] p-4"><div className="font-mono-brand text-[9px] uppercase tracking-[.14em] text-[#9FE7D7]">{t("Chaves ativas")}</div><div className="mt-2 font-display text-3xl font-bold">{keys.data?.filter(key => key.status === "active").length ?? 0}</div><p className="mt-1 text-sm text-[#B9C5CF]">{t("neste blog")}</p></div></div></section>{createdSecret ? <section className="mt-6 rounded-[28px] border border-[#D99A2B]/35 bg-[#FFF5DF] p-6"><div className="flex gap-3"><AlertTriangle className="mt-1 text-[#A56812]" size={20} /><div><h3 className="font-display text-2xl font-bold">{t("Copie sua nova chave agora")}</h3><p className="mt-2 text-sm leading-6 text-[#617084]">{t("Por segurança, ela não poderá ser exibida novamente.")}</p></div></div><code className="mt-4 block overflow-x-auto rounded-xl bg-[#152133] p-3 text-sm text-[#9FE7D7]">{createdSecret}</code><div className="mt-4 flex flex-wrap gap-2"><button onClick={() => void copySecret()} className="inline-flex items-center gap-2 rounded-xl bg-[#277E76] px-4 py-2.5 text-sm font-semibold text-white"><Copy size={16} /> {t("Copiar chave")}</button><button onClick={() => setCreatedSecret(null)} className="rounded-xl border border-[#152133]/15 px-4 py-2.5 text-sm font-semibold">{t("Fechar aviso")}</button></div></section> : null}<section className="mt-7 grid gap-6 xl:grid-cols-[.85fr_1.4fr]"><article className="rounded-[28px] border border-[#152133]/10 bg-white p-6"><div className="flex items-start gap-3"><ShieldCheck className="mt-1 text-[#277E76]" size={20} /><div><div className="font-mono-brand text-[10px] font-bold uppercase tracking-[.13em] text-[#277E76]">{t("Criar credencial")}</div><h3 className="font-display mt-2 text-3xl font-bold tracking-[-.05em]">{t("Nova chave de acesso.")}</h3><p className="mt-2 text-sm leading-6 text-[#617084]">{t("Use um rótulo reconhecível e uma expiração quando a integração for temporária.")}</p></div></div><div className="mt-6 grid gap-3"><label className="text-sm font-semibold">{t("Rótulo")}<input aria-label={t("Rótulo da chave")} value={label} onChange={event => setLabel(event.target.value)} placeholder={t("Automação de relatórios")} className="mt-2 block w-full rounded-xl border border-[#152133]/12 bg-[#F3F5F7] px-3 py-3 text-sm font-normal outline-none focus:border-[#277E76]" /></label><label className="text-sm font-semibold">{t("Expira em (opcional)")}<input aria-label={t("Expiração da chave")} type="datetime-local" value={expiresAt} onChange={event => setExpiresAt(event.target.value)} className="mt-2 block w-full rounded-xl border border-[#152133]/12 bg-[#F3F5F7] px-3 py-3 text-sm font-normal outline-none focus:border-[#277E76]" /></label></div><button onClick={() => create.mutate({ publicationSlug, label: label.trim(), expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null })} disabled={label.trim().length < 2 || create.isPending} className="mt-5 rounded-xl bg-[#277E76] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{create.isPending ? "Criando…" : "Criar chave"}</button></article><section className="overflow-hidden rounded-[28px] border border-[#152133]/10 bg-white"><div className="border-b border-[#152133]/10 p-6"><div className="flex items-center gap-2 font-mono-brand text-[10px] font-bold uppercase tracking-[.13em] text-[#277E76]"><KeyRound size={15} /> {t("Chaves desta publicação")}</div><h3 className="font-display mt-3 text-3xl font-bold tracking-[-.05em]">{t("Acesso de integrações")}</h3><p className="mt-2 text-sm text-[#617084]">{t("Revogar uma chave não afeta nenhuma outra publicação.")}</p></div>{keys.isLoading ? <div className="m-6 h-24 animate-pulse rounded-xl bg-[#F3F5F7]" /> : keys.data?.length ? <div className="divide-y divide-[#152133]/8">{keys.data.map(key => <article key={key.id} className="flex flex-wrap items-center justify-between gap-4 p-5"><div><div className="font-semibold text-[#152133]">{key.label}</div><div className="mt-1 font-mono-brand text-[11px] text-[#617084]">{key.keyPrefix}… · {key.status === "active" ? "Ativa" : "Revogada"}{key.expiresAt ? ` · expira ${new Date(key.expiresAt).toLocaleDateString("pt-BR")}` : ""}</div></div>{key.status === "active" ? <button onClick={() => revoke.mutate({ publicationSlug, keyId: key.id })} disabled={revoke.isPending} className="inline-flex items-center gap-2 rounded-xl border border-[#A83A32]/35 px-3 py-2 text-sm font-semibold text-[#A83A32] disabled:opacity-50"><Trash2 size={15} /> Revogar</button> : <span className="rounded-full bg-[#F0F3F5] px-3 py-1 text-xs font-semibold text-[#617084]">Revogada</span>}</article>)}</div> : <p className="p-6 text-sm leading-6 text-[#617084]">{t("Nenhuma chave foi criada para esta publicação.")}</p>}</section></section></main></div></div></div>;
}

function Gate({ title, description, onLogin }: { title: string; description: string; onLogin?: () => void }) { return <div className="grid min-h-screen place-items-center bg-[#101827] p-5 text-white"><div className="max-w-md rounded-[28px] border border-white/10 bg-white/[.04] p-8"><h1 className="font-display text-4xl font-bold tracking-[-.06em]">{title}</h1><p className="mt-3 leading-7 text-[#B9C5CF]">{description}</p>{onLogin ? <button onClick={onLogin} className="mt-6 rounded-xl bg-[#5EE0C2] px-5 py-3 font-semibold text-[#101827]">{t("Entrar no Trama")}</button> : null}</div></div>; }
