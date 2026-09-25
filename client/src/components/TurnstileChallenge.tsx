import { t } from "@/lib/i18n";
import { useEffect, useRef, useState } from "react";

type TurnstileApi = {
  render: (container: HTMLElement, options: {
    sitekey: string;
    action: string;
    theme: "light";
    callback: (token: string) => void;
    "expired-callback": () => void;
    "error-callback": () => void;
  }) => string;
  remove: (widgetId: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let turnstileLoader: Promise<TurnstileApi> | null = null;

function loadTurnstile() {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (turnstileLoader) return turnstileLoader;
  turnstileLoader = new Promise<TurnstileApi>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-trama-turnstile="true"]');
    const script = existing ?? document.createElement("script");
    const finish = () => window.turnstile ? resolve(window.turnstile) : reject(new Error("Turnstile não inicializado."));
    script.addEventListener("load", finish, { once: true });
    script.addEventListener("error", () => reject(new Error("Turnstile indisponível.")), { once: true });
    if (!existing) {
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.defer = true;
      script.dataset.tramaTurnstile = "true";
      document.head.appendChild(script);
    }
  });
  return turnstileLoader;
}

export function TurnstileChallenge({ siteKey, action, onTokenChange }: {
  siteKey: string | null | undefined;
  action: "signup" | "password-reset";
  onTokenChange: (token: string | undefined) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!siteKey || !containerRef.current) {
      onTokenChange(undefined);
      return;
    }
    let active = true;
    let widgetId: string | undefined;
    setFailed(false);
    void loadTurnstile().then(api => {
      if (!active || !containerRef.current) return;
      widgetId = api.render(containerRef.current, {
        sitekey: siteKey,
        action,
        theme: "light",
        callback: token => onTokenChange(token),
        "expired-callback": () => onTokenChange(undefined),
        "error-callback": () => { onTokenChange(undefined); setFailed(true); },
      });
    }).catch(() => { if (active) setFailed(true); });
    return () => {
      active = false;
      onTokenChange(undefined);
      if (widgetId && window.turnstile) window.turnstile.remove(widgetId);
    };
  }, [action, onTokenChange, siteKey]);

  if (!siteKey) return null;
  return <div className="space-y-2"><div ref={containerRef} className="flex min-h-[65px] justify-center" />{failed ? <p role="alert" className="text-center text-sm text-[#A43622]">{t("Não foi possível carregar a verificação de segurança. Recarregue a página.")}</p> : null}</div>;
}
