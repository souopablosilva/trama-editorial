import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { getActiveLanguage, t } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { WorkspaceMobileNav } from "@/components/WorkspaceMobileNav";
import { WorkspaceSidebar } from "@/pages/PublicationManager";
import { PUBLICATION_WEBHOOK_EVENT_LABELS, PUBLICATION_WEBHOOK_EVENT_TYPES, type PublicationWebhookEventType } from "@shared/webhooks";
import { AlertTriangle, ArrowLeft, Copy, KeyRound, Radio, RefreshCw, ShieldCheck, Trash2, Webhook } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useLocation, useRoute } from "wouter";

export default function PublicationIntegrations() {
  const [, params] = useRoute("/:accountSlug/:publicationSlug/admin/integrations");
  const [, setLocation] = useLocation();
  const accountSlug = params?.accountSlug ?? "";
  const publicationSlug = params?.publicationSlug ?? "";
  const { loading, isAuthenticated } = useAuth();
  const canManage = Boolean(isAuthenticated);
  const utils = trpc.useUtils();
  const publication = trpc.publications.getBySlug.useQuery({ slug: publicationSlug }, { enabled: Boolean(publicationSlug) });
  const keys = trpc.publications.apiKeys.useQuery({ publicationSlug }, { enabled: canManage && Boolean(publicationSlug) });
  const endpoints = trpc.publications.webhookEndpoints.useQuery({ publicationSlug }, { enabled: canManage && Boolean(publicationSlug) });
  const deliveries = trpc.publications.webhookDeliveries.useQuery({ publicationSlug, limit: 30 }, { enabled: canManage && Boolean(publicationSlug) });
  const [label, setLabel] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [createdSecret, setCreatedSecret] = useState<string | null>(null);
  const [webhookLabel, setWebhookLabel] = useState("");
  const [webhookUrl, setWebhookUrl] = useState("");
  const [subscribedEvents, setSubscribedEvents] = useState<PublicationWebhookEventType[]>(["content.created", "content.updated", "content.archived"]);
  const [createdWebhookSecret, setCreatedWebhookSecret] = useState<string | null>(null);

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
  const createWebhook = trpc.publications.createWebhookEndpoint.useMutation({
    onSuccess: data => {
      setCreatedWebhookSecret(data.secret);
      setWebhookLabel("");
      setWebhookUrl("");
      void utils.publications.webhookEndpoints.invalidate({ publicationSlug });
      toast.success(t("Endpoint criado. Copie o segredo de assinatura agora."));
    },
    onError: error => toast.error(error.message),
  });
  const rotateWebhook = trpc.publications.rotateWebhookSecret.useMutation({
    onSuccess: data => {
      setCreatedWebhookSecret(data.secret);
      toast.success(t("Segredo rotacionado. Atualize o destino antes do próximo evento."));
    },
    onError: error => toast.error(error.message),
  });
  const disableWebhook = trpc.publications.disableWebhookEndpoint.useMutation({
    onSuccess: () => {
      void utils.publications.webhookEndpoints.invalidate({ publicationSlug });
      void utils.publications.webhookDeliveries.invalidate({ publicationSlug, limit: 30 });
      toast.success(t("Endpoint desativado."));
    },
    onError: error => toast.error(error.message),
  });

  const copySecret = async (secret: string, successMessage: string) => {
    await navigator.clipboard.writeText(secret);
    toast.success(t(successMessage));
  };
  const toggleEvent = (eventType: PublicationWebhookEventType) => setSubscribedEvents(current => current.includes(eventType) ? current.filter(item => item !== eventType) : [...current, eventType]);

  if (loading) return <div className="min-h-screen bg-[#F3F5F7]" />;
  if (!isAuthenticated) return <Gate title={t("Entre para gerir integrações.")} description={t("As chaves pertencem à publicação atual e exigem permissão administrativa.")} onLogin={() => startLogin(`/${accountSlug}/${publicationSlug}/admin/integrations`)} />;
  if (publication.isLoading) return <div className="min-h-screen bg-[#F3F5F7]" />;
  if (!publication.data) return <div className="grid min-h-screen place-items-center bg-[#F3F5F7] p-6"><div className="rounded-[28px] bg-white p-8 text-center"><h1 className="font-display text-3xl font-bold text-[#152133]">{t("Publicação não encontrada")}</h1><button onClick={() => setLocation("/admin")} className="mt-5 rounded-xl bg-[#277E76] px-5 py-3 text-sm font-semibold text-white">{t("Voltar ao portfólio")}</button></div></div>;

  return <div className="min-h-screen bg-[#F3F5F7] text-[#152133]"><div className="flex"><WorkspaceSidebar publication={publication.data} active="Integrações" /><div className="min-w-0 flex-1"><header className="flex min-h-[76px] items-center justify-between border-b border-[#152133]/10 bg-white px-5 sm:px-8"><div><div className="font-mono-brand text-[10px] uppercase tracking-[.13em] text-[#277E76]">{t("Integrações contextuais")}</div><h1 className="font-display text-xl font-bold">{t("Integrações da publicação")}</h1></div><div className="flex items-center gap-2"><WorkspaceMobileNav publication={publication.data} accountSlug={accountSlug} active="Integrações" /><button onClick={() => setLocation(`/${accountSlug}/${publicationSlug}/admin`)} className="inline-flex items-center gap-2 rounded-xl border border-[#152133]/15 px-4 py-2 text-sm font-semibold"><ArrowLeft size={15} /> {t("Visão geral")}</button></div></header><main className="mx-auto max-w-6xl p-5 sm:p-8">
    <section className="rounded-[30px] bg-[#152133] p-7 text-white sm:p-9"><div className="flex flex-col justify-between gap-5 md:flex-row md:items-end"><div><div className="font-mono-brand text-[10px] uppercase tracking-[.14em] text-[#9FE7D7]">{t("Credenciais por publicação")}</div><h2 className="font-display mt-3 text-4xl font-bold tracking-[-.065em]">{t("Integre sem atravessar")}<br />{t("o limite do blog.")}</h2><p className="mt-4 max-w-2xl leading-7 text-[#B9C5CF]">{t("Chaves e webhooks pertencem somente à publicação selecionada. Segredos aparecem uma única vez e nunca são persistidos em texto puro.")}</p></div><div className="grid grid-cols-2 gap-3"><Metric label={t("Chaves ativas")} value={keys.data?.filter(key => key.status === "active").length ?? 0} /><Metric label={t("Webhooks ativos")} value={endpoints.data?.filter(endpoint => endpoint.status === "active").length ?? 0} /></div></div></section>
    {createdSecret ? <SecretNotice title={t("Copie sua nova chave agora")} description={t("Por segurança, ela não poderá ser exibida novamente.")} secret={createdSecret} onCopy={() => void copySecret(createdSecret, "Chave copiada.")} onClose={() => setCreatedSecret(null)} /> : null}
    {createdWebhookSecret ? <SecretNotice title={t("Copie o segredo de assinatura agora")} description={t("Use este segredo para verificar o cabeçalho trama-signature no destino.")} secret={createdWebhookSecret} onCopy={() => void copySecret(createdWebhookSecret, "Segredo copiado.")} onClose={() => setCreatedWebhookSecret(null)} /> : null}
    <section className="mt-7 grid gap-6 xl:grid-cols-[.85fr_1.4fr]"><article className="rounded-[28px] border border-[#152133]/10 bg-white p-6"><div className="flex items-start gap-3"><ShieldCheck className="mt-1 text-[#277E76]" size={20} /><div><div className="font-mono-brand text-[10px] font-bold uppercase tracking-[.13em] text-[#277E76]">{t("Criar credencial")}</div><h3 className="font-display mt-2 text-3xl font-bold tracking-[-.05em]">{t("Nova chave de acesso.")}</h3><p className="mt-2 text-sm leading-6 text-[#617084]">{t("Use um rótulo reconhecível e uma expiração quando a integração for temporária.")}</p></div></div><div className="mt-6 grid gap-3"><label className="text-sm font-semibold">{t("Rótulo")}<input aria-label={t("Rótulo da chave")} value={label} onChange={event => setLabel(event.target.value)} placeholder={t("Automação de relatórios")} className="mt-2 block w-full rounded-xl border border-[#152133]/12 bg-[#F3F5F7] px-3 py-3 text-sm font-normal outline-none focus:border-[#277E76]" /></label><label className="text-sm font-semibold">{t("Expira em (opcional)")}<input aria-label={t("Expiração da chave")} type="datetime-local" value={expiresAt} onChange={event => setExpiresAt(event.target.value)} className="mt-2 block w-full rounded-xl border border-[#152133]/12 bg-[#F3F5F7] px-3 py-3 text-sm font-normal outline-none focus:border-[#277E76]" /></label></div><button onClick={() => create.mutate({ publicationSlug, label: label.trim(), expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null })} disabled={label.trim().length < 2 || create.isPending} className="mt-5 rounded-xl bg-[#277E76] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{create.isPending ? t("Criando…") : t("Criar chave")}</button></article><KeyList keys={keys.data ?? []} onRevoke={keyId => revoke.mutate({ publicationSlug, keyId })} pending={revoke.isPending} /></section>
    <section className="mt-7 grid gap-6 xl:grid-cols-[.95fr_1.3fr]"><article className="rounded-[28px] border border-[#152133]/10 bg-white p-6"><div className="flex items-start gap-3"><Webhook className="mt-1 text-[#277E76]" size={20} /><div><div className="font-mono-brand text-[10px] font-bold uppercase tracking-[.13em] text-[#277E76]">{t("Eventos de saída")}</div><h3 className="font-display mt-2 text-3xl font-bold tracking-[-.05em]">{t("Novo webhook.")}</h3><p className="mt-2 text-sm leading-6 text-[#617084]">{t("O destino precisa usar HTTPS público. A entrega tem assinatura, timeout e novas tentativas automáticas.")}</p></div></div><div className="mt-6 grid gap-3"><label className="text-sm font-semibold">{t("Rótulo do webhook")}<input aria-label={t("Rótulo do webhook")} value={webhookLabel} onChange={event => setWebhookLabel(event.target.value)} placeholder={t("Automação editorial")} className="mt-2 block w-full rounded-xl border border-[#152133]/12 bg-[#F3F5F7] px-3 py-3 text-sm font-normal outline-none focus:border-[#277E76]" /></label><label className="text-sm font-semibold">{t("URL do endpoint")}<input aria-label={t("URL do endpoint")} value={webhookUrl} onChange={event => setWebhookUrl(event.target.value)} placeholder="https://example.com/trama-webhook" className="mt-2 block w-full rounded-xl border border-[#152133]/12 bg-[#F3F5F7] px-3 py-3 text-sm font-normal outline-none focus:border-[#277E76]" /></label><fieldset><legend className="text-sm font-semibold">{t("Eventos enviados")}</legend><div className="mt-2 grid gap-2 sm:grid-cols-2">{PUBLICATION_WEBHOOK_EVENT_TYPES.map(eventType => <label key={eventType} className="flex items-center gap-2 rounded-xl border border-[#152133]/10 bg-[#F3F5F7] p-3 text-sm"><input type="checkbox" checked={subscribedEvents.includes(eventType)} onChange={() => toggleEvent(eventType)} className="accent-[#277E76]" />{t(PUBLICATION_WEBHOOK_EVENT_LABELS[eventType])}</label>)}</div></fieldset></div><button onClick={() => createWebhook.mutate({ publicationSlug, label: webhookLabel.trim(), url: webhookUrl.trim(), subscribedEvents })} disabled={webhookLabel.trim().length < 2 || !webhookUrl.trim() || !subscribedEvents.length || createWebhook.isPending} className="mt-5 rounded-xl bg-[#277E76] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{createWebhook.isPending ? t("Criando…") : t("Criar webhook")}</button></article><WebhookList endpoints={endpoints.data ?? []} onRotate={endpointId => rotateWebhook.mutate({ publicationSlug, endpointId })} onDisable={endpointId => disableWebhook.mutate({ publicationSlug, endpointId })} pending={rotateWebhook.isPending || disableWebhook.isPending} /></section>
    <DeliveryLog deliveries={deliveries.data ?? []} />
  </main></div></div></div>;
}

function Metric({ label, value }: { label: string; value: number }) { return <div className="min-w-28 rounded-2xl border border-white/10 bg-white/[.04] p-4"><div className="font-mono-brand text-[9px] uppercase tracking-[.14em] text-[#9FE7D7]">{label}</div><div className="mt-2 font-display text-3xl font-bold">{value}</div></div>; }

function SecretNotice({ title, description, secret, onCopy, onClose }: { title: string; description: string; secret: string; onCopy: () => void; onClose: () => void }) { return <section className="mt-6 rounded-[28px] border border-[#D99A2B]/35 bg-[#FFF5DF] p-6"><div className="flex gap-3"><AlertTriangle className="mt-1 text-[#A56812]" size={20} /><div><h3 className="font-display text-2xl font-bold">{title}</h3><p className="mt-2 text-sm leading-6 text-[#617084]">{description}</p></div></div><code className="mt-4 block overflow-x-auto rounded-xl bg-[#152133] p-3 text-sm text-[#9FE7D7]">{secret}</code><div className="mt-4 flex flex-wrap gap-2"><button onClick={onCopy} className="inline-flex items-center gap-2 rounded-xl bg-[#277E76] px-4 py-2.5 text-sm font-semibold text-white"><Copy size={16} /> {t("Copiar segredo")}</button><button onClick={onClose} className="rounded-xl border border-[#152133]/15 px-4 py-2.5 text-sm font-semibold">{t("Fechar aviso")}</button></div></section>; }

function KeyList({ keys, onRevoke, pending }: { keys: Array<{ id: number; label: string; keyPrefix: string; status: string; expiresAt: Date | string | null }>; onRevoke: (id: number) => void; pending: boolean }) { return <section className="overflow-hidden rounded-[28px] border border-[#152133]/10 bg-white"><div className="border-b border-[#152133]/10 p-6"><div className="flex items-center gap-2 font-mono-brand text-[10px] font-bold uppercase tracking-[.13em] text-[#277E76]"><KeyRound size={15} /> {t("Chaves desta publicação")}</div><h3 className="font-display mt-3 text-3xl font-bold tracking-[-.05em]">{t("Acesso de integrações")}</h3><p className="mt-2 text-sm text-[#617084]">{t("Revogar uma chave não afeta nenhuma outra publicação.")}</p></div>{keys.length ? <div className="divide-y divide-[#152133]/8">{keys.map(key => <article key={key.id} className="flex flex-wrap items-center justify-between gap-4 p-5"><div><div className="font-semibold text-[#152133]">{key.label}</div><div className="mt-1 font-mono-brand text-[11px] text-[#617084]">{key.keyPrefix}… · {key.status === "active" ? t("Ativa") : t("Revogada")}{key.expiresAt ? ` · ${t("expira")} ${new Date(key.expiresAt).toLocaleDateString(getActiveLanguage())}` : ""}</div></div>{key.status === "active" ? <button onClick={() => onRevoke(key.id)} disabled={pending} className="inline-flex items-center gap-2 rounded-xl border border-[#A83A32]/35 px-3 py-2 text-sm font-semibold text-[#A83A32] disabled:opacity-50"><Trash2 size={15} /> {t("Revogar")}</button> : <span className="rounded-full bg-[#F0F3F5] px-3 py-1 text-xs font-semibold text-[#617084]">{t("Revogada")}</span>}</article>)}</div> : <p className="p-6 text-sm leading-6 text-[#617084]">{t("Nenhuma chave foi criada para esta publicação.")}</p>}</section>; }

function WebhookList({ endpoints, onRotate, onDisable, pending }: { endpoints: Array<{ id: number; label: string; url: string; subscribedEvents: PublicationWebhookEventType[]; status: string; lastDeliveryAt: Date | string | null; lastFailureAt: Date | string | null }>; onRotate: (id: number) => void; onDisable: (id: number) => void; pending: boolean }) { return <section className="overflow-hidden rounded-[28px] border border-[#152133]/10 bg-white"><div className="border-b border-[#152133]/10 p-6"><div className="flex items-center gap-2 font-mono-brand text-[10px] font-bold uppercase tracking-[.13em] text-[#277E76]"><Radio size={15} /> {t("Webhooks desta publicação")}</div><h3 className="font-display mt-3 text-3xl font-bold tracking-[-.05em]">{t("Destinos assinados")}</h3></div>{endpoints.length ? <div className="divide-y divide-[#152133]/8">{endpoints.map(endpoint => <article key={endpoint.id} className="p-5"><div className="flex flex-wrap items-start justify-between gap-4"><div className="min-w-0"><div className="font-semibold">{endpoint.label} <span className={`ml-2 rounded-full px-2 py-1 text-[10px] ${endpoint.status === "active" ? "bg-[#E6F6F1] text-[#277E76]" : "bg-[#F0F3F5] text-[#617084]"}`}>{endpoint.status === "active" ? t("Ativo") : t("Desativado")}</span></div><div className="mt-1 max-w-xl truncate font-mono-brand text-[11px] text-[#617084]">{endpoint.url}</div><div className="mt-3 flex flex-wrap gap-1.5">{endpoint.subscribedEvents.map(eventType => <span key={eventType} className="rounded-full bg-[#F3F5F7] px-2.5 py-1 text-[10px] font-semibold text-[#617084]">{t(PUBLICATION_WEBHOOK_EVENT_LABELS[eventType])}</span>)}</div>{endpoint.lastDeliveryAt ? <p className="mt-3 text-xs text-[#617084]">{t("Última entrega")}: {new Date(endpoint.lastDeliveryAt).toLocaleString(getActiveLanguage())}</p> : null}</div>{endpoint.status === "active" ? <div className="flex gap-2"><button onClick={() => onRotate(endpoint.id)} disabled={pending} className="inline-flex items-center gap-2 rounded-xl border border-[#152133]/15 px-3 py-2 text-xs font-semibold disabled:opacity-50"><RefreshCw size={14} /> {t("Rotacionar segredo")}</button><button onClick={() => onDisable(endpoint.id)} disabled={pending} className="inline-flex items-center gap-2 rounded-xl border border-[#A83A32]/35 px-3 py-2 text-xs font-semibold text-[#A83A32] disabled:opacity-50"><Trash2 size={14} /> {t("Desativar")}</button></div> : null}</div></article>)}</div> : <p className="p-6 text-sm leading-6 text-[#617084]">{t("Nenhum webhook foi criado para esta publicação.")}</p>}</section>; }

function DeliveryLog({ deliveries }: { deliveries: Array<{ id: number; eventType: string; endpointLabel: string; status: string; attemptCount: number; responseStatus: number | null; errorMessage: string | null; createdAt: Date | string }> }) { return <section className="mt-7 overflow-hidden rounded-[28px] border border-[#152133]/10 bg-white"><div className="border-b border-[#152133]/10 p-6"><div className="font-mono-brand text-[10px] font-bold uppercase tracking-[.13em] text-[#277E76]">{t("Entregas recentes")}</div><h3 className="font-display mt-2 text-3xl font-bold tracking-[-.05em]">{t("Histórico de webhooks")}</h3></div>{deliveries.length ? <div className="overflow-x-auto"><table aria-label={t("Histórico de entregas de webhooks")} className="w-full min-w-[760px] text-left text-sm"><thead className="bg-[#F3F5F7] text-xs text-[#617084]"><tr><th className="p-4">{t("Evento")}</th><th className="p-4">{t("Destino")}</th><th className="p-4">{t("Estado")}</th><th className="p-4">{t("Tentativas")}</th><th className="p-4">{t("Resposta")}</th><th className="p-4">{t("Data")}</th></tr></thead><tbody className="divide-y divide-[#152133]/8">{deliveries.map(delivery => <tr key={delivery.id}><td className="p-4 font-mono-brand text-xs">{delivery.eventType}</td><td className="p-4 font-semibold">{delivery.endpointLabel}</td><td className="p-4">{t(delivery.status)}</td><td className="p-4">{delivery.attemptCount}</td><td className="max-w-xs truncate p-4 text-[#617084]">{delivery.responseStatus ?? delivery.errorMessage ?? "—"}</td><td className="p-4 text-[#617084]">{new Date(delivery.createdAt).toLocaleString(getActiveLanguage())}</td></tr>)}</tbody></table></div> : <p className="p-6 text-sm text-[#617084]">{t("Nenhum evento foi entregue ainda.")}</p>}</section>; }

function Gate({ title, description, onLogin }: { title: string; description: string; onLogin?: () => void }) { return <div className="grid min-h-screen place-items-center bg-[#101827] p-5 text-white"><div className="max-w-md rounded-[28px] border border-white/10 bg-white/[.04] p-8"><h1 className="font-display text-4xl font-bold tracking-[-.06em]">{title}</h1><p className="mt-3 leading-7 text-[#B9C5CF]">{description}</p>{onLogin ? <button onClick={onLogin} className="mt-6 rounded-xl bg-[#5EE0C2] px-5 py-3 font-semibold text-[#101827]">{t("Entrar no Trama")}</button> : null}</div></div>; }
