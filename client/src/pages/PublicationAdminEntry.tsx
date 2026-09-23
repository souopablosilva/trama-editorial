import { t } from "@/lib/i18n";
import { getCustomPublicationHost } from "@/lib/publicationHost";
import { trpc } from "@/lib/trpc";
import { useEffect } from "react";
import { useLocation } from "wouter";
import AccountPortfolio from "./AccountPortfolio";

function HostWorkspaceRedirect({ slug }: { slug: string }) {
  const [, setLocation] = useLocation();
  useEffect(() => { setLocation(`/p/${slug}/admin`); }, [setLocation, slug]);
  return <div className="grid min-h-screen place-items-center bg-[#FFF9ED]"><span className="font-mono-brand text-xs uppercase tracking-[.14em] text-[#006D77]">{t("Abrindo workspace da publicação…")}</span></div>;
}

export default function PublicationAdminEntry() {
  const domain = typeof window === "undefined" ? null : getCustomPublicationHost(window.location.hostname);
  const publication = trpc.publications.getByDomain.useQuery({ domain: domain ?? "platform.invalid" }, { enabled: Boolean(domain) });

  if (!domain) return <AccountPortfolio />;
  if (publication.isLoading) return <div className="grid min-h-screen place-items-center bg-[#FFF9ED]"><span className="font-mono-brand text-xs uppercase tracking-[.14em] text-[#006D77]">{t("Resolvendo domínio da publicação…")}</span></div>;
  if (!publication.data) return <AccountPortfolio />;
  return <HostWorkspaceRedirect slug={publication.data.slug} />;
}
