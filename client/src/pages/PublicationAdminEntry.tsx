import { getCustomPublicationHost } from "@/lib/publicationHost";
import { trpc } from "@/lib/trpc";
import { useEffect } from "react";
import { useLocation } from "wouter";
import { PublicationManager } from "./PublicationManager";

function HostWorkspaceRedirect({ slug }: { slug: string }) {
  const [, setLocation] = useLocation();
  useEffect(() => { setLocation(`/p/${slug}/admin`); }, [setLocation, slug]);
  return <div className="grid min-h-screen place-items-center bg-[#FFF9ED]"><span className="font-mono-brand text-xs uppercase tracking-[.14em] text-[#006D77]">Abrindo workspace da publicação…</span></div>;
}

export default function PublicationAdminEntry() {
  const domain = typeof window === "undefined" ? null : getCustomPublicationHost(window.location.hostname);
  const publication = trpc.publications.getByDomain.useQuery({ domain: domain ?? "platform.invalid" }, { enabled: Boolean(domain) });

  if (!domain) return <PublicationManager />;
  if (publication.isLoading) return <div className="grid min-h-screen place-items-center bg-[#FFF9ED]"><span className="font-mono-brand text-xs uppercase tracking-[.14em] text-[#006D77]">Resolvendo domínio da publicação…</span></div>;
  if (!publication.data) return <PublicationManager />;
  return <HostWorkspaceRedirect slug={publication.data.slug} />;
}
