import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from '@pavy/i18n';
import { getSignupUrl } from '../lib/signup';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { SEOHead } from '../components/SEOHead';
import { trackEvent } from '../lib/analytics';
import { useLocale } from '../hooks/useLocale';

export default function Pricing() {
  const { t } = useTranslation('site');
  const { localePath } = useLocale();
  const billingUrl = new URL('billing', new URL(getSignupUrl(), window.location.href)).href;

  useEffect(() => {
    trackEvent('view_pricing');
  }, []);

  return (
    <div className="relative w-full bg-slate-50 min-h-screen font-sans selection:bg-indigo-500/20 text-slate-900 flex flex-col items-center">
      <SEOHead
        title={t('seo.pricing.title')}
        description={t('seo.pricing.description')}
        path="/pricing"
        ogImage="/og/og-pricing.png"
      />
      <Header />
      <main className="relative z-10 w-full flex flex-col items-center pt-32 pb-24">
        {/* Hero Section */}
        <section className="px-6 md:px-10 text-center max-w-4xl mx-auto mb-16 w-full">
          <h1 className="text-4xl md:text-6xl font-extrabold text-slate-900 mb-6 tracking-tight">
            {t('pages.pricing.hero.title')}
          </h1>
          <p className="text-lg md:text-xl text-slate-600 max-w-2xl mx-auto">
            {t('pages.pricing.hero.subtitle')}
          </p>
          <ul className="flex flex-wrap justify-center gap-3 my-8">
            {['Free', 'Starter', 'Growth', 'Scale', 'Business'].map(tier => (
              <li key={tier} className="rounded-xl border border-slate-200 bg-white px-5 py-3 font-semibold">
                {tier}
              </li>
            ))}
          </ul>
          <a
            href={billingUrl}
            className="inline-block rounded-full bg-brand-primary px-8 py-3.5 font-bold text-white hover:bg-indigo-700"
          >
            {t('pages.pricing.hero.viewBilling')}
          </a>
        </section>

        {/* Bottom CTA Section */}
        <section className="w-full px-6 md:px-10 max-w-4xl mx-auto text-center bg-white rounded-3xl p-12 md:p-16 border border-slate-200 shadow-sm mb-16">
          <h2 className="text-3xl font-bold text-slate-900 mb-4">
            {t('pages.pricing.bottom_cta.title')}
          </h2>
          <p className="text-slate-600 mb-8 max-w-lg mx-auto">
            {t('pages.pricing.bottom_cta.subtitle')}
          </p>
          <Link
            to={localePath('/contact?topic=sales')}
            className="inline-block bg-brand-primary text-white font-bold px-8 py-3.5 rounded-full hover:bg-indigo-700 transition-colors shadow-md"
          >
            {t('pages.pricing.bottom_cta.button')}
          </Link>
        </section>
      </main>
      <Footer />
    </div>
  );
}
