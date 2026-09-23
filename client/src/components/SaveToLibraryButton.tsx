import { t } from "@/lib/i18n";
import { startLogin } from "@/const";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Bookmark, Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function SaveToLibraryButton({ publicationSlug, contentId }: { publicationSlug: string; contentId: number }) {
  const { isAuthenticated, loading } = useAuth();
  const utils = trpc.useUtils();
  const trackEvent = trpc.publications.trackContentEvent.useMutation();
  const save = trpc.publications.saveToLibrary.useMutation({
    onSuccess: () => {
      utils.publications.library.invalidate({ publicationSlug });
      trackEvent.mutate({ publicationSlug, contentId, eventType: "library_save" });
      toast.success(t("Conteúdo salvo na sua biblioteca."));
    },
    onError: () => toast.error(t("Não foi possível salvar este conteúdo agora.")),
  });

  if (loading) return null;
  const saveContent = () => {
    if (!isAuthenticated) return startLogin(window.location.pathname);
    save.mutate({ publicationSlug, contentId });
  };

  return <button type="button" onClick={saveContent} disabled={save.isPending} className="inline-flex items-center gap-2 rounded-full border border-[#172126]/15 bg-white px-4 py-2 text-sm font-bold text-[#172126] transition hover:bg-[#F2E9D8] disabled:opacity-50"><>{save.isPending ? <Loader2 size={15} className="animate-spin" /> : <Bookmark size={15} />}</>{isAuthenticated ? "Salvar na biblioteca" : "Entrar para salvar"}</button>;
}
