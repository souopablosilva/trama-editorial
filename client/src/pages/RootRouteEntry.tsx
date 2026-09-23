import { t } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { useRoute } from "wouter";
import AccountWorkspace from "./AccountWorkspace";

export default function RootRouteEntry() {
  const [, params] = useRoute("/:rootSlug");
  const rootSlug = params?.rootSlug ?? "";
  const resolution = trpc.routes.resolveRoot.useQuery({ slug: rootSlug }, { enabled: Boolean(rootSlug) });
  if (resolution.isLoading) return <div className="min-h-screen bg-[#F3F5F7]" />;
  if (!resolution.data) return <div className="grid min-h-screen place-items-center bg-[#F3F5F7] p-6"><div className="rounded-[28px] bg-white p-8 text-center"><h1 className="font-display text-3xl font-bold">{t("Conta não encontrada")}</h1><p className="mt-3 text-[#617084]">{t("Verifique o endereço do portfólio no Trama.")}</p></div></div>;
  return <AccountWorkspace accountSlug={resolution.data.account.slug} />;
}
