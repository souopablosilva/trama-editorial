import { t } from "@/lib/i18n";
/**
 * Design: Configuração por publicação — cada blog pode selecionar uma experiência
 * pública própria sem alterar o painel central do Trama CMS.
 */
import { parsePublicationTheme, PUBLICATION_THEME_OPTIONS, type PublicationThemePreset } from "@/components/PublicationHomeRegistry";
import { trpc } from "@/lib/trpc";
import { WorkspaceMobileNav } from "@/components/WorkspaceMobileNav";
import { WorkspaceSidebar } from "@/pages/PublicationManager";
import { ArrowLeft, Save, SlidersHorizontal } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { useLocation, useRoute } from "wouter";

type IdentityForm = { name: string; description: string; logoUrl: string; coverImageUrl: string; customDomain: string; theme: string };

export default function PublicationSettings() {
  const [, params] = useRoute("/:accountSlug/:publicationSlug/admin/settings");
  const [, setLocation] = useLocation();
  const accountSlug = params?.accountSlug ?? "";
  const publicationSlug = params?.publicationSlug ?? "";
  const publication = trpc.publications.getBySlug.useQuery({ slug: publicationSlug }, { enabled: Boolean(publicationSlug) });
  const planAccess = trpc.publications.planAccess.useQuery({ publicationSlug }, { enabled: Boolean(publicationSlug), retry: false });
  const [form, setForm] = useState<IdentityForm>({ name: "", description: "", logoUrl: "", coverImageUrl: "", customDomain: "", theme: "" });
  const [preset, setPreset] = useState<PublicationThemePreset>("trama-default");
  const [customColors, setCustomColors] = useState({ background: "#FFF9ED", foreground: "#172126", accent: "#006D77" });
  const utils = trpc.useUtils();

  useEffect(() => {
    if (!publication.data) return;
    const theme = publication.data.theme ?? "";
    const parsedTheme = parsePublicationTheme(theme);
    const configuredPreset = parsedTheme.preset ?? "trama-default";
    setForm({ name: publication.data.name, description: publication.data.description, logoUrl: publication.data.logoUrl ?? "", coverImageUrl: publication.data.coverImageUrl ?? "", customDomain: publication.data.customDomain ?? "", theme });
    setPreset(configuredPreset);
    setCustomColors({ background: parsedTheme.colors?.background ?? "#FFF9ED", foreground: parsedTheme.colors?.foreground ?? "#172126", accent: parsedTheme.colors?.accent ?? "#006D77" });
  }, [publication.data]);

  const update = trpc.publications.update.useMutation({
    onSuccess: () => {
      toast.success(t("Identidade e tema deste blog salvos."));
      utils.publications.getBySlug.invalidate({ slug: publicationSlug });
    },
    onError: error => toast.error(error.message),
  });

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    let advancedTheme: Record<string, unknown> = {};
    try { advancedTheme = form.theme.trim() ? JSON.parse(form.theme) : {}; } catch { advancedTheme = {}; }
    delete advancedTheme.home;
    advancedTheme.preset = preset;
    if (preset === "custom") advancedTheme.colors = customColors;
    else delete advancedTheme.colors;
    update.mutate({
      publicationSlug,
      publication: {
        name: form.name,
        description: form.description,
        logoUrl: form.logoUrl.trim() || null,
        coverImageUrl: form.coverImageUrl.trim() || null,
        customDomain: form.customDomain.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/$/, "") || null,
        theme: Object.keys(advancedTheme).length ? JSON.stringify(advancedTheme) : null,
      },
    });
  };

  if (publication.isLoading) return <div className="grid min-h-screen place-items-center bg-[#FFF9ED]"><span className="font-mono-brand text-xs uppercase tracking-[.14em] text-[#006D77]">{t("Carregando identidade…")}</span></div>;
  if (!publication.data) return <div className="grid min-h-screen place-items-center bg-[#FFF9ED]"><span className="font-display text-3xl font-bold">{t("Publicação não encontrada")}</span></div>;

  return <div className="min-h-screen bg-[#F3F5F7] text-[#152133]"><div className="flex"><WorkspaceSidebar publication={publication.data} active="Configurações" /><div className="min-w-0 flex-1">
    <header className="flex min-h-[76px] items-center justify-between border-b border-[#172126]/10 bg-white px-5 sm:px-8">
      <div><div className="font-mono-brand text-[10px] uppercase tracking-[.13em] text-[#006D77]">{t("Configuração contextual")}</div><h1 className="font-display text-xl font-bold">{t("Identidade do blog")}</h1></div>
      <div className="flex items-center gap-2"><WorkspaceMobileNav publication={publication.data} accountSlug={accountSlug} active="Configurações" /><button onClick={() => setLocation(`/${accountSlug}/${publicationSlug}/admin`)} className="inline-flex items-center gap-2 rounded-full border border-[#172126]/15 px-4 py-2 text-sm font-semibold"><ArrowLeft size={15} /> Workspace</button></div>
    </header>
    <main className="mx-auto max-w-3xl p-5 sm:p-10">
      <form onSubmit={save} className="rounded-[28px] border border-[#172126]/10 bg-white p-6 sm:p-8">
        <div className="flex items-start gap-3"><SlidersHorizontal className="mt-1 text-[#006D77]" size={21} /><div><div className="font-mono-brand text-[10px] font-bold uppercase tracking-[.13em] text-[#006D77]">{t("Marca independente")}</div><h2 className="font-display mt-1 text-4xl font-bold tracking-[-.06em]">{t("Como este blog aparece")}</h2><p className="mt-3 text-sm leading-6 text-[#536168]">{t("Essas definições se aplicam somente à publicação selecionada e ficam disponíveis nas rotas públicas por slug.")}</p></div></div>
        <div className="mt-8 grid gap-5">
          <label className="text-sm font-bold">{t("Nome do blog")}<input value={form.name} onChange={event => setForm(current => ({ ...current, name: event.target.value }))} required className="mt-2 w-full rounded-xl border border-[#172126]/12 px-3 py-2.5 font-normal outline-none focus:border-[#006D77]" /></label>
          <label className="text-sm font-bold">{t("Descrição pública")}<textarea value={form.description} onChange={event => setForm(current => ({ ...current, description: event.target.value }))} required className="mt-2 min-h-28 w-full rounded-xl border border-[#172126]/12 p-3 font-normal outline-none focus:border-[#006D77]" /></label>
          <div className="grid gap-5 sm:grid-cols-2"><label className="text-sm font-bold">{t("URL do logo")}<input value={form.logoUrl} onChange={event => setForm(current => ({ ...current, logoUrl: event.target.value }))} placeholder="https://…" className="mt-2 w-full rounded-xl border border-[#172126]/12 px-3 py-2.5 font-normal outline-none focus:border-[#006D77]" /></label><label className="text-sm font-bold">{t("URL da capa")}<input value={form.coverImageUrl} onChange={event => setForm(current => ({ ...current, coverImageUrl: event.target.value }))} placeholder="https://…" className="mt-2 w-full rounded-xl border border-[#172126]/12 px-3 py-2.5 font-normal outline-none focus:border-[#006D77]" /></label></div>
          <label className="text-sm font-bold">{t("Domínio personalizado")} {!planAccess.data?.capabilities.customDomain ? <span className="ml-2 text-xs font-semibold text-[#9A6318]">{t("Bloqueado no Grátis")}</span> : null}<input disabled={!planAccess.data?.capabilities.customDomain} value={form.customDomain} onChange={event => setForm(current => ({ ...current, customDomain: event.target.value }))} placeholder="blog.exemplo.com.br" className="mt-2 w-full rounded-xl border border-[#172126]/12 px-3 py-2.5 font-normal outline-none focus:border-[#006D77] disabled:bg-[#F3F5F7] disabled:opacity-60" /><span className="mt-2 block text-xs font-normal leading-5 text-[#536168]">{t("Sem protocolo. Quando o domínio estiver conectado no hosting, o caminho")}<code>/admin</code> {t("abrirá este workspace; o fallback por slug permanece disponível.")}</span></label>
          <fieldset className="rounded-2xl border border-[#172126]/10 bg-[#F3F5F7] p-4"><legend className="px-1 text-sm font-bold">{t("Tema público")}</legend><label className="block text-sm font-semibold">{t("Selecione a direção visual")}<select aria-label={t("Tema público")} value={preset} onChange={event => setPreset(event.target.value as PublicationThemePreset)} className="mt-2 w-full rounded-xl border border-[#172126]/12 bg-white px-3 py-2.5 font-normal outline-none focus:border-[#006D77]">{PUBLICATION_THEME_OPTIONS.map(option => <option key={option.value} value={option.value} disabled={option.value === "custom" && !planAccess.data?.capabilities.customTheme}>{option.label}{option.value === "custom" && !planAccess.data?.capabilities.customTheme ? ` · ${t("Bloqueado no Grátis")}` : ""}</option>)}</select></label><p className="mt-3 text-xs leading-5 text-[#536168]">{PUBLICATION_THEME_OPTIONS.find(option => option.value === preset)?.description} {t("Esta escolha é exclusiva deste blog e não altera o painel do Trama nem outras publicações.")}</p>{preset === "custom" ? <div className="mt-4 grid gap-3 sm:grid-cols-3"><label className="text-sm font-semibold">Fundo<input aria-label={t("Cor de fundo")} type="color" value={customColors.background} onChange={event => setCustomColors(current => ({ ...current, background: event.target.value }))} className="mt-2 h-11 w-full rounded-xl border border-[#172126]/12 bg-white p-1" /></label><label className="text-sm font-semibold">Texto<input aria-label={t("Cor do texto")} type="color" value={customColors.foreground} onChange={event => setCustomColors(current => ({ ...current, foreground: event.target.value }))} className="mt-2 h-11 w-full rounded-xl border border-[#172126]/12 bg-white p-1" /></label><label className="text-sm font-semibold">Destaque<input aria-label={t("Cor de destaque")} type="color" value={customColors.accent} onChange={event => setCustomColors(current => ({ ...current, accent: event.target.value }))} className="mt-2 h-11 w-full rounded-xl border border-[#172126]/12 bg-white p-1" /></label></div> : null}</fieldset>
        </div>
        <button disabled={update.isPending} className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#C64C31] px-5 py-3 text-sm font-bold text-white disabled:opacity-50"><Save size={16} />{t("Salvar identidade e tema")}</button>
      </form>
    </main>
  </div></div></div>;
}
