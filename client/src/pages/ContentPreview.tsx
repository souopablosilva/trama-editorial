import { t } from "@/lib/i18n";
import ContentPresentation from "@/components/ContentPresentation";
import { getPersistedContentPreview } from "@/lib/contentPreview";
import { useRoute } from "wouter";

export default function ContentPreview() {
  const [, params] = useRoute("/preview/:previewId");
  const item = getPersistedContentPreview(params?.previewId);

  if (!item) {
    return <div className="grid min-h-screen place-items-center bg-[#FFF9ED] p-5 text-[#172126]"><div className="max-w-xl rounded-3xl bg-white p-8 text-center shadow-sm"><div className="font-mono-brand text-[10px] uppercase tracking-[0.13em] text-[#006D77]">{t("Pré-visualização")}</div><h1 className="font-display mt-3 text-3xl font-bold tracking-[-0.05em]">{t("Não foi possível abrir esta prévia")}</h1><p className="mt-3 leading-7 text-[#536168]">{t("Volte ao editor e clique em “Ver preview” novamente para abrir uma versão atualizada do conteúdo.")}</p></div></div>;
  }

  return <ContentPresentation item={item} preview />;
}
