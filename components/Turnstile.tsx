'use client';
// Cloudflare Turnstile, the optional bot check on the /soon form. Rendered only when
// NEXT_PUBLIC_TURNSTILE_SITE_KEY is set. "interaction-only": it stays invisible unless Cloudflare
// decides a person must click, so the form looks the same for almost everyone. The token is
// verified on the server (lib/waitlist/server.ts) before anything is stored.
import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';

export type TurnstileHandle = {
  /** the current token, waiting up to `timeoutMs` for one; null when none arrived */
  token: (timeoutMs?: number) => Promise<string | null>;
  /** tokens work once: call after a submit that did not succeed */
  reset: () => void;
};

type Api = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};
declare global {
  interface Window {
    turnstile?: Api;
  }
}

const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let loading: Promise<Api> | null = null;
function loadTurnstile(): Promise<Api> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  loading ??= new Promise<Api>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = SCRIPT;
    s.async = true;
    s.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error('script loaded without the turnstile API')));
    s.onerror = () => {
      loading = null;
      reject(new Error('the Turnstile script did not load (blocked or offline)'));
    };
    document.head.appendChild(s);
  });
  return loading;
}

export function Turnstile({ siteKey, ref }: { siteKey: string; ref?: Ref<TurnstileHandle> }) {
  const box = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const current = useRef<string | null>(null);
  const waiting = useRef<((t: string | null) => void)[]>([]);

  useEffect(() => {
    let gone = false;
    loadTurnstile()
      .then((api) => {
        if (gone || !box.current) return;
        widget.current = api.render(box.current, {
          sitekey: siteKey,
          action: 'waitlist',
          appearance: 'interaction-only',
          theme: 'dark',
          size: 'flexible',
          callback: (t: string) => {
            current.current = t;
            waiting.current.splice(0).forEach((w) => w(t));
          },
          'expired-callback': () => {
            current.current = null;
          },
          'error-callback': () => {
            current.current = null;
          },
        });
      })
      .catch((e: Error) => console.error(`[waitlist] ${e.message}`));
    return () => {
      gone = true;
      if (widget.current && window.turnstile) window.turnstile.remove(widget.current);
      widget.current = null;
    };
  }, [siteKey]);

  useImperativeHandle(
    ref,
    () => ({
      token: (timeoutMs = 10_000) =>
        current.current
          ? Promise.resolve(current.current)
          : new Promise<string | null>((resolve) => {
              waiting.current.push(resolve);
              setTimeout(() => {
                const i = waiting.current.indexOf(resolve);
                if (i >= 0) {
                  waiting.current.splice(i, 1);
                  resolve(null);
                }
              }, timeoutMs);
            }),
      reset: () => {
        current.current = null;
        if (widget.current && window.turnstile) window.turnstile.reset(widget.current);
      },
    }),
    [],
  );

  return <div ref={box} className="soon__ts" />;
}
