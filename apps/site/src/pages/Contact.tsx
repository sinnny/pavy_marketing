import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from '@pavy/i18n';
import { Button, Form, Input, Textarea } from '@pavy/ui';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { SEOHead } from '../components/SEOHead';
import { useLocale } from '../hooks/useLocale';
import { trackEvent } from '../lib/analytics';
import { CONTACT_EMAIL, TURNSTILE_SITE_KEY, loadTurnstile, sendInquiry } from '../lib/contact';
import type { InquiryTopic } from '../lib/contact';

type TextField = 'name' | 'email' | 'company' | 'message';
type Field = TextField | 'privacyConsent';
type Errors = Partial<Record<Field, string>>;

// Mirrors the backend contract for POST /admin/v1/public/inquiries.
const MAX_LENGTH: Record<TextField, number> = { name: 100, email: 320, company: 200, message: 5000 };
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FIELD_ORDER: readonly Field[] = ['name', 'email', 'company', 'message', 'privacyConsent'];
// A Map, not an object literal, so ?topic=constructor cannot resolve to a prototype member.
const TOPICS = new Map<string, InquiryTopic>([['sales', 'SALES'], ['support', 'SUPPORT'], ['billing', 'BILLING']]);

const fieldId = (field: Field) => `contact-${field}`;

/** Renders an invisible-until-needed Turnstile widget into `containerRef` while `isActive`; no-op without a site key. */
function useTurnstile(language: string, isActive: boolean) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | undefined>(undefined);
  const [token, setToken] = useState('');

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || !isActive) return;
    let isCancelled = false;
    // A failed script load leaves the token empty, so submitting shows captchaPending instead of sending.
    loadTurnstile()
      .then((turnstile) => {
        if (isCancelled || !containerRef.current) return;
        setToken('');
        widgetIdRef.current = turnstile.render(containerRef.current, {
          sitekey: TURNSTILE_SITE_KEY,
          appearance: 'interaction-only',
          language,
          callback: setToken,
          'expired-callback': () => setToken(''),
          'error-callback': () => setToken(''),
        });
      })
      .catch(() => undefined);
    return () => {
      isCancelled = true;
      if (widgetIdRef.current) window.turnstile?.remove(widgetIdRef.current);
      widgetIdRef.current = undefined;
    };
  }, [language, isActive]);

  const reset = useCallback(() => {
    setToken('');
    if (widgetIdRef.current) window.turnstile?.reset(widgetIdRef.current);
  }, []);

  return { containerRef, token, reset };
}

export default function Contact() {
  const { t } = useTranslation('site');
  const { currentLanguage, localePath } = useLocale();
  const [searchParams] = useSearchParams();
  const topic = TOPICS.get(searchParams.get('topic') ?? '') ?? 'OTHER';

  const [values, setValues] = useState({ name: '', email: '', company: '', message: '', website: '' });
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const successRef = useRef<HTMLParagraphElement>(null);
  const { containerRef: captchaRef, token: captchaToken, reset: resetCaptcha } = useTurnstile(currentLanguage, !isSent);

  useEffect(() => {
    if (isSent) successRef.current?.focus();
  }, [isSent]);

  const onChange = (field: TextField | 'website') => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setValues((prev) => ({ ...prev, [field]: e.target.value }));

  const showErrors = (next: Errors) => {
    setErrors(next);
    const first = FIELD_ORDER.find((field) => next[field]);
    if (first) document.getElementById(fieldId(first))?.focus();
  };

  const validate = (v: typeof values): Errors => {
    const next: Errors = {};
    if (!v.name) next.name = t('pages.contact.errors.nameRequired');
    if (!EMAIL_PATTERN.test(v.email)) next.email = t('pages.contact.errors.emailInvalid');
    if (!v.message) next.message = t('pages.contact.errors.messageRequired');
    for (const field of Object.keys(MAX_LENGTH) as TextField[]) {
      if (!next[field] && v[field].length > MAX_LENGTH[field]) {
        next[field] = t('pages.contact.errors.tooLong', { max: MAX_LENGTH[field] });
      }
    }
    if (!consent) next.privacyConsent = t('pages.contact.errors.consentRequired');
    return next;
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;
    const trimmed = {
      ...values,
      name: values.name.trim(),
      email: values.email.trim(),
      company: values.company.trim(),
      message: values.message.trim(),
    };
    setFormError('');
    const invalid = validate(trimmed);
    if (Object.keys(invalid).length > 0) {
      showErrors(invalid);
      return;
    }
    setErrors({});
    if (TURNSTILE_SITE_KEY && !captchaToken) {
      setFormError(t('pages.contact.errors.captchaPending'));
      return;
    }
    setIsSubmitting(true);
    const result = await sendInquiry({
      name: trimmed.name,
      email: trimmed.email,
      company: trimmed.company || undefined,
      message: trimmed.message,
      topic,
      locale: currentLanguage,
      privacyConsent: true,
      website: trimmed.website,
      captchaToken: captchaToken || undefined,
    });
    setIsSubmitting(false);

    if (result.kind === 'sent') {
      trackEvent('submit_contact', { topic });
      setIsSent(true);
      return;
    }
    // Tokens are single-use and the server may already have spent this one, so every failed send gets a fresh one.
    if (TURNSTILE_SITE_KEY) resetCaptcha();
    if (result.kind === 'captchaFailed') {
      setFormError(t('pages.contact.errors.captchaFailed'));
      return;
    }
    if (result.kind === 'invalid') {
      const known = FIELD_ORDER.filter((field) => result.fields.includes(field));
      if (known.length > 0) {
        showErrors(Object.fromEntries(known.map((field) => [field, t('pages.contact.errors.invalid')])));
        return;
      }
    }
    setFormError(t(result.kind === 'rateLimited' ? 'pages.contact.errors.rateLimited' : 'pages.contact.errors.failed'));
  };

  return (
    <div className="relative w-full bg-slate-50 min-h-screen font-sans selection:bg-indigo-500/20 text-slate-900 flex flex-col items-center">
      <SEOHead
        title={t('seo.contact.title')}
        description={t('seo.contact.description')}
        path="/contact"
      />
      <Header />
      <main className="relative z-10 w-full flex flex-col items-center pt-32 pb-24">
        <section className="px-6 md:px-10 max-w-xl mx-auto w-full">
          <h1 className="text-4xl md:text-6xl font-extrabold text-slate-900 mb-6 tracking-tight text-center">
            {t('pages.contact.title')}
          </h1>
          <p className="text-lg text-slate-600 text-center mb-12">{t('pages.contact.subtitle')}</p>

          <div className="bg-white rounded-3xl p-6 md:p-10 border border-slate-200 shadow-sm">
            {isSent ? (
              <p ref={successRef} tabIndex={-1} role="status" className="text-center text-slate-900 outline-none">
                {t('pages.contact.success')}
              </p>
            ) : (
              <Form onSubmit={handleSubmit} noValidate>
                <Input
                  id={fieldId('name')}
                  label={t('pages.contact.fields.name')}
                  autoComplete="name"
                  required
                  value={values.name}
                  onChange={onChange('name')}
                  error={errors.name}
                />
                <Input
                  id={fieldId('email')}
                  type="email"
                  label={t('pages.contact.fields.email')}
                  autoComplete="email"
                  required
                  value={values.email}
                  onChange={onChange('email')}
                  error={errors.email}
                />
                <Input
                  id={fieldId('company')}
                  label={t('pages.contact.fields.company')}
                  autoComplete="organization"
                  value={values.company}
                  onChange={onChange('company')}
                  error={errors.company}
                />
                <Textarea
                  id={fieldId('message')}
                  label={t('pages.contact.fields.message')}
                  rows={6}
                  required
                  value={values.message}
                  onChange={onChange('message')}
                  error={errors.message}
                />
                {/* Honeypot: people never see or reach it; bots that fill every field get a silent 201. */}
                <div aria-hidden="true" className="sr-only">
                  <input
                    type="text"
                    name="website"
                    tabIndex={-1}
                    autoComplete="off"
                    value={values.website}
                    onChange={onChange('website')}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-start gap-2">
                    <input
                      id={fieldId('privacyConsent')}
                      type="checkbox"
                      required
                      checked={consent}
                      onChange={(e) => setConsent(e.target.checked)}
                      aria-invalid={errors.privacyConsent ? true : undefined}
                      aria-describedby={`contact-consent-summary${errors.privacyConsent ? ` ${fieldId('privacyConsent')}-error` : ''}`}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-brand-600"
                    />
                    <label htmlFor={fieldId('privacyConsent')} className="text-sm font-medium text-gray-700">
                      {t('pages.contact.consent.label')}
                    </label>
                  </div>
                  <p id="contact-consent-summary" className="text-xs text-gray-500">
                    {t('pages.contact.consent.summary')}{' '}
                    <Link
                      to={`${localePath('/legal/privacy')}#inquiry`}
                      target="_blank"
                      rel="noopener"
                      className="underline underline-offset-2 hover:text-gray-700"
                    >
                      {t('pages.contact.consent.more')}
                    </Link>
                  </p>
                  {errors.privacyConsent ? (
                    <p id={`${fieldId('privacyConsent')}-error`} role="alert" className="text-xs text-red-600">
                      {errors.privacyConsent}
                    </p>
                  ) : null}
                </div>

                {formError ? (
                  <p role="alert" className="text-sm text-red-600">
                    {formError}
                  </p>
                ) : null}
                {/* One stack slot: the interaction-only widget is usually hidden and must not add a gap. */}
                <div>
                  {TURNSTILE_SITE_KEY ? <div ref={captchaRef} className="[&>*]:mb-4" /> : null}
                  <Button type="submit" isLoading={isSubmitting} className="w-full">
                    {t('pages.contact.submit')}
                  </Button>
                </div>
              </Form>
            )}
          </div>

          {CONTACT_EMAIL ? (
            <p className="mt-6 text-center text-sm text-slate-500">
              {t('pages.contact.emailLead')}{' '}
              <a href={`mailto:${CONTACT_EMAIL}`} className="break-all underline underline-offset-2 hover:text-slate-700">
                {CONTACT_EMAIL}
              </a>
            </p>
          ) : null}
        </section>
      </main>
      <Footer />
    </div>
  );
}
