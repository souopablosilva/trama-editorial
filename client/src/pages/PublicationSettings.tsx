/**
 * Design: Configuração por publicação — cada blog pode selecionar uma experiência
 * pública própria sem alterar o painel central do Trama CMS.
 */
import { PUBLICATION_HOME_OPTIONS } from "@/components/PublicationHomeRegistry";
import { trpc } from "@/lib/trpc";
import { WorkspaceSidebar } from "@/pages/PublicationManager";
import { ArrowLeft, Save, SlidersHorizontal } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { useLocation, useRoute } from "wouter";

type IdentityForm = { name: string; description: string; logoUrl: string; coverImageUrl: string; customDomain: string; theme: string };

export default function PublicationSettings() {
  const [, params] = useRoute("/p/:publicationSlug/admin/configuracoes");
  const [, setLocation] = useLocation();
  const publicationSlug = params?.publicationSlug ?? "";
  const publication = trpc.publications.getBySlug.useQuery({ slug: publicationSlug }, { enabled: Boolean(publicationSlug) });
  const [form, setForm] = useState<IdentityForm>({ name: "", description: "", logoUrl: "", coverImageUrl: "", customDomain: "", theme: "" });
  const [home, setHome] = useState("default");
  const utils = trpc.useUtils();

  useEffect(() => {
    if (!publication.data) return;
    const theme = publication.data.theme ?? "";
    let configuredHome = publication.data.slug === "o-cafe-que-te-dei" ? "ocafe-notebook" : "default";
    try { configuredHome = JSON.parse(theme).home ?? configuredHome; } catch { /* Preserve invalid advanced text until the owner replaces it. */ }
    setForm({ name: publication.data.name, description: publication.data.description, logoUrl: publication.data.logoUrl ?? "", coverImageUrl: publication.data.coverImageUrl ?? "", customDomain: publication.data.customDomain ?? "", theme });
    setHome(configuredHome);
  }, [publication.data]);

  const update = trpc.publications.update.useMutation({
    onSuccess: () => {
      toast.success("Identidade e home deste blog salvas.");
      utils.publications.getBySlug.invalidate({ slug: publicationSlug });
    },
    onError: error => toast.error(error.message),
  });

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    let advancedTheme: Record<string, unknown> = {};
    try { advancedTheme = form.theme.trim() ? JSON.parse(form.theme) : {}; } catch { return toast.error("O tema avançado precisa ser um JSON válido."); }
    if (home === "default") delete advancedTheme.home;
    else advancedTheme.home = home;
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

  if (publication.isLoading) return <div className="grid min-h-screen place-items-center bg-[#FFF9ED]"><span className="font-mono-brand text-xs uppercase tracking-[.14em] text-[#006D77]">Carregando identidade…</span></div>;
  if (!publication.data) return <div className="grid min-h-screen place-items-center bg-[#FFF9ED]"><span className="font-display text-3xl font-bold">Publicação não encontrada</span></div>;

  return <div className="min-h-screen bg-[#F3F5F7] text-[#152133]"><div className="flex"><WorkspaceSidebar publication={publication.data} active="Configurações" /><div className="min-w-0 flex-1">
    <header className="flex min-h-[76px] items-center justify-between border-b border-[#172126]/10 bg-white px-5 sm:px-8">
      <div><div className="font-mono-brand text-[10px] uppercase tracking-[.13em] text-[#006D77]">Configuração contextual</div><h1 className="font-display text-xl font-bold">Identidade do blog</h1></div>
      <button onClick={() => setLocation(`/p/${publicationSlug}/admin`)} className="inline-flex items-center gap-2 rounded-full border border-[#172126]/15 px-4 py-2 text-sm font-semibold"><ArrowLeft size={15} /> Workspace</button>
    </header>
    <main className="mx-auto max-w-3xl p-5 sm:p-10">
      <form onSubmit={save} className="rounded-[28px] border border-[#172126]/10 bg-white p-6 sm:p-8">
        <div className="flex items-start gap-3"><SlidersHorizontal className="mt-1 text-[#006D77]" size={21} /><div><div className="font-mono-brand text-[10px] font-bold uppercase tracking-[.13em] text-[#006D77]">Marca independente</div><h2 className="font-display mt-1 text-4xl font-bold tracking-[-.06em]">Como este blog aparece</h2><p className="mt-3 text-sm leading-6 text-[#536168]">Essas definições se aplicam somente à publicação selecionada e ficam disponíveis nas rotas públicas por slug.</p></div></div>
        <div className="mt-8 grid gap-5">
          <label className="text-sm font-bold">Nome do blog<input value={form.name} onChange={event => setForm(current => ({ ...current, name: event.target.value }))} required className="mt-2 w-full rounded-xl border border-[#172126]/12 px-3 py-2.5 font-normal outline-none focus:border-[#006D77]" /></label>
          <label className="text-sm font-bold">Descrição pública<textarea value={form.description} onChange={event => setForm(current => ({ ...current, description: event.target.value }))} required className="mt-2 min-h-28 w-full rounded-xl border border-[#172126]/12 p-3 font-normal outline-none focus:border-[#006D77]" /></label>
          <div className="grid gap-5 sm:grid-cols-2"><label className="text-sm font-bold">URL do logo<input value={form.logoUrl} onChange={event => setForm(current => ({ ...current, logoUrl: event.target.value }))} placeholder="https://…" className="mt-2 w-full rounded-xl border border-[#172126]/12 px-3 py-2.5 font-normal outline-none focus:border-[#006D77]" /></label><label className="text-sm font-bold">URL da capa<input value={form.coverImageUrl} onChange={event => setForm(current => ({ ...current, coverImageUrl: event.target.value }))} placeholder="https://…" className="mt-2 w-full rounded-xl border border-[#172126]/12 px-3 py-2.5 font-normal outline-none focus:border-[#006D77]" /></label></div>
          <label className="text-sm font-bold">Domínio personalizado<input value={form.customDomain} onChange={event => setForm(current => ({ ...current, customDomain: event.target.value }))} placeholder="blog.exemplo.com.br" className="mt-2 w-full rounded-xl border border-[#172126]/12 px-3 py-2.5 font-normal outline-none focus:border-[#006D77]" /><span className="mt-2 block text-xs font-normal leading-5 text-[#536168]">Sem protocolo. Quando o domínio estiver conectado no hosting, o caminho <code>/admin</code> abrirá este workspace; o fallback por slug permanece disponível.</span></label>
          <label className="text-sm font-bold">Experiência da home<select value={home} onChange={event => setHome(event.target.value)} className="mt-2 w-full rounded-xl border border-[#172126]/12 bg-white px-3 py-2.5 font-normal outline-none focus:border-[#006D77]">{PUBLICATION_HOME_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select><span className="mt-2 block text-xs font-normal leading-5 text-[#536168]">Cada opção conecta a publicação à sua própria página React; o Trama não impõe um visual único aos blogs.</span></label>
          <label className="text-sm font-bold">Tema avançado (JSON opcional)<textarea value={form.theme} onChange={event => setForm(current => ({ ...current, theme: event.target.value }))} placeholder='{"accent":"#006D77"}' className="mt-2 min-h-24 w-full rounded-xl border border-[#172126]/12 p-3 font-mono-brand text-xs font-normal outline-none focus:border-[#006D77]" /></label>
        </div>
        <button disabled={update.isPending} className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#C64C31] px-5 py-3 text-sm font-bold text-white disabled:opacity-50"><Save size={16} />Salvar identidade e home</button>
      </form>
    </main>
  </div></div></div>;
}
