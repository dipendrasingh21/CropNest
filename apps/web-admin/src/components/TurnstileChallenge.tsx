import { useEffect, useRef, useState } from "react";

interface TurnstileOptions {
  sitekey: string;
  callback: (token: string) => void;
  "expired-callback": () => void;
  "error-callback": () => void;
}

declare global {
  interface Window {
    turnstile?: {
      render: (container: HTMLElement, options: TurnstileOptions) => string;
      remove: (widgetId: string) => void;
    };
  }
}

interface TurnstileChallengeProps {
  siteKey: string;
  onToken: (token: string) => void;
}

export function TurnstileChallenge({ siteKey, onToken }: TurnstileChallengeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const onTokenRef = useRef(onToken);
  const [loadFailed, setLoadFailed] = useState(false);
  onTokenRef.current = onToken;

  useEffect(() => {
    let disposed = false;
    let widgetId: string | undefined;
    const renderWidget = () => {
      if (disposed || !window.turnstile || !containerRef.current) return;
      widgetId = window.turnstile.render(containerRef.current, {
        sitekey: siteKey,
        callback: (token) => onTokenRef.current(token),
        "expired-callback": () => onTokenRef.current(""),
        "error-callback": () => {
          onTokenRef.current("");
          setLoadFailed(true);
        },
      });
    };
    const handleLoad = () => renderWidget();
    const handleError = () => setLoadFailed(true);
    let script = document.querySelector<HTMLScriptElement>("script[data-cropnest-turnstile]");
    let appendScript = false;

    if (window.turnstile) {
      renderWidget();
    } else {
      if (!script) {
        script = document.createElement("script");
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.defer = true;
        script.dataset.cropnestTurnstile = "true";
        appendScript = true;
      }
      script.addEventListener("load", handleLoad);
      script.addEventListener("error", handleError);
      if (appendScript) document.head.appendChild(script);
    }

    return () => {
      disposed = true;
      script?.removeEventListener("load", handleLoad);
      script?.removeEventListener("error", handleError);
      if (widgetId) window.turnstile?.remove(widgetId);
    };
  }, [siteKey]);

  return (
    <div>
      <div ref={containerRef} aria-label="Cloudflare CAPTCHA challenge" />
      {loadFailed ? (
        <p className="form-error" role="alert">
          CAPTCHA could not be loaded. Check your connection and try again.
        </p>
      ) : null}
    </div>
  );
}
