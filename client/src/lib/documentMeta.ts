import { useEffect } from "react";

export type DocumentMetaInput = {
  title: string;
  description: string;
  canonicalPath: string;
  canonicalUrl?: string | null;
  imageUrl?: string | null;
  noIndex?: boolean;
  siteName: string;
};

function absoluteUrl(value: string) {
  try {
    return new URL(value, window.location.origin).toString();
  } catch {
    return new URL("/", window.location.origin).toString();
  }
}

function setMeta(selector: string, attribute: "name" | "property", value: string) {
  let element = document.head.querySelector<HTMLMetaElement>(selector);
  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attribute, selector.match(/=["']([^"']+)/)?.[1] ?? "");
    document.head.appendChild(element);
  }
  element.content = value;
}

export function useDocumentMeta(input: DocumentMetaInput) {
  useEffect(() => {
    const canonical = input.canonicalUrl ? absoluteUrl(input.canonicalUrl) : absoluteUrl(input.canonicalPath);
    document.title = input.title;
    let canonicalLink = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement("link");
      canonicalLink.rel = "canonical";
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.href = canonical;
    setMeta('meta[name="description"]', "name", input.description);
    setMeta('meta[property="og:title"]', "property", input.title);
    setMeta('meta[property="og:description"]', "property", input.description);
    setMeta('meta[property="og:url"]', "property", canonical);
    setMeta('meta[property="og:site_name"]', "property", input.siteName);
    setMeta('meta[property="og:type"]', "property", "article");
    setMeta('meta[name="twitter:card"]', "name", input.imageUrl ? "summary_large_image" : "summary");
    setMeta('meta[name="twitter:title"]', "name", input.title);
    setMeta('meta[name="twitter:description"]', "name", input.description);
    if (input.imageUrl) {
      const image = absoluteUrl(input.imageUrl);
      setMeta('meta[property="og:image"]', "property", image);
      setMeta('meta[name="twitter:image"]', "name", image);
    }
    setMeta('meta[name="robots"]', "name", input.noIndex ? "noindex,follow" : "index,follow");
  }, [input]);
}
