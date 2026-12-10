const FALLBACK_ADMIN_API_BASE_URL = 'http://localhost:9090/admin/v1';

/** Public reply address; empty hides every address line on the site. */
export const CONTACT_EMAIL = (import.meta.env.VITE_CONTACT_EMAIL || '').trim();

/** Cloudflare Turnstile site key; empty loads no script and renders no widget. */
export const TURNSTILE_SITE_KEY = (import.meta.env.VITE_TURNSTILE_SITE_KEY || '').trim();

const TURNSTILE_SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

const INQUIRY_URL = `${(import.meta.env.VITE_ADMIN_API_BASE_URL || FALLBACK_ADMIN_API_BASE_URL).replace(/\/+$/, '')}/public/inquiries`;

export type InquiryTopic = 'SALES' | 'SUPPORT' | 'BILLING' | 'OTHER';

export interface InquiryRequest {
  name: string;
  email: string;
  company?: string;
  message: string;
  topic: InquiryTopic;
  locale: string;
  privacyConsent: true;
  website: string;
  captchaToken?: string;
}

export type InquiryResult =
  | { kind: 'sent' }
  | { kind: 'rateLimited' }
  | { kind: 'invalid'; fields: string[] }
  | { kind: 'captchaFailed' }
  | { kind: 'failed' };

interface ValidationBody {
  error?: { code?: unknown; details?: { errors?: { path?: unknown }[] } };
}

export async function sendInquiry(body: InquiryRequest): Promise<InquiryResult> {
  try {
    const res = await fetch(INQUIRY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (res.ok) return { kind: 'sent' };
    if (res.status === 429) return { kind: 'rateLimited' };
    if (res.status === 400) {
      const json = (await res.json().catch(() => null)) as ValidationBody | null;
      if (json?.error?.code === 'CAPTCHA_FAILED') return { kind: 'captchaFailed' };
      const fields = (json?.error?.details?.errors ?? [])
        .map((e) => e.path)
        .filter((p): p is string => typeof p === 'string');
      return { kind: 'invalid', fields };
    }
    return { kind: 'failed' };
  } catch {
    return { kind: 'failed' };
  }
}

export interface TurnstileOptions {
  sitekey: string;
  appearance: 'interaction-only';
  language: string;
  callback: (token: string) => void;
  'expired-callback': () => void;
  'error-callback': () => void;
}

export interface Turnstile {
  render: (container: HTMLElement, options: TurnstileOptions) => string | undefined;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

let turnstileScript: Promise<Turnstile> | null = null;

/** Loads the Turnstile script once per page load; a failed load is retried on the next call. */
export function loadTurnstile(): Promise<Turnstile> {
  turnstileScript ??= new Promise<Turnstile>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = TURNSTILE_SCRIPT_URL;
    script.async = true;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error('Turnstile did not load')));
    script.onerror = () => reject(new Error('Turnstile script failed to load'));
    document.head.appendChild(script);
  }).catch((error: unknown) => {
    turnstileScript = null;
    throw error;
  });
  return turnstileScript;
}
