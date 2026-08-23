import ContentPresentation from "@/components/ContentPresentation";
import { getPersistedContentPreview } from "@/lib/contentPreview";
import { useRoute } from "wouter";

export default function ContentPreview() {
  const [, params] = useRoute("/preview/:previewId");
  const item = getPersistedContentPreview(params?.previewId);

  if (!item) {
    return <div className="grid min-h-screen place-items-center bg-[#FBF8F0] p-5 text-[#22183B]"><div className="max-w-xl rounded-3xl bg-white p-8 text-center shadow-sm"><div className="font-mono-brand text-[10px] uppercase tracking-[0.13em] text-[#7F3DDB]">Pré-visualização</div><h1 className="font-display mt-3 text-3xl font-bold tracking-[-0.05em]">Não foi possível abrir esta prévia</h1><p className="mt-3 leading-7 text-[#62596E]">Volte ao editor e clique em “Ver preview” novamente para abrir uma versão atualizada do conteúdo.</p></div></div>;
  }

  return <ContentPresentation item={item} preview />;
}
