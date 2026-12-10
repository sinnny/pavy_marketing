const FALLBACK_ADMIN_API_BASE_URL = 'http://localhost:9090/admin/v1';

/** Public reply address; empty hides every address line on the site. */
export const CONTACT_EMAIL = (import.meta.env.VITE_CONTACT_EMAIL || '').trim();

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
}

export type InquiryResult =
  | { kind: 'sent' }
  | { kind: 'rateLimited' }
  | { kind: 'invalid'; fields: string[] }
  | { kind: 'failed' };

interface ValidationBody {
  error?: { details?: { errors?: { path?: unknown }[] } };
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
