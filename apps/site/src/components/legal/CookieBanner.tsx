import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Cookie } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from '@pavy/i18n';
import { useCookieConsent } from '../../hooks/use-cookie-consent';
import { useLocale } from '../../hooks/useLocale';
import CookiePreferencesModal from './CookiePreferencesModal';

export default function CookieBanner() {
  const { t } = useTranslation('site');
  const { hasConsented, acceptAll, rejectAll, savePreferences, consent } = useCookieConsent();
  const { localePath } = useLocale();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const showBanner = !hasConsented();

  return (
    <>
      <AnimatePresence>
        {showBanner && (
          <motion.div
            key="cookie-banner"
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed bottom-3 left-3 right-3 z-50 sm:bottom-6 sm:left-6 sm:right-auto sm:max-w-[380px] mb-[env(safe-area-inset-bottom)]"
            role="region"
            aria-label={t('pages.legal.cookieBanner.title')}
          >
            <div className="rounded-[22px] border border-white/[0.14] bg-[#0e0e17]/[0.88] p-5 text-[#F5F5F7] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_20px_60px_rgba(0,0,0,0.45)] backdrop-blur-[24px] backdrop-saturate-[1.6]">
              <h3 className="flex items-center gap-2 text-[15px] font-semibold leading-snug tracking-[-0.01em] [font-family:inherit]">
                <Cookie className="h-4 w-4 shrink-0 text-[#A5B4FC]" aria-hidden="true" />
                {t('pages.legal.cookieBanner.title')}
              </h3>
              <p className="mt-2 text-[13px] leading-[1.6] text-[rgba(245,245,247,0.72)] [word-break:keep-all]">
                {t('pages.legal.cookieBanner.description')}
                <Link
                  to={localePath('/legal/privacy')}
                  className="font-semibold text-[#F5F5F7] underline decoration-white/30 underline-offset-2 hover:decoration-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A5B4FC] rounded-sm"
                >
                  {t('pages.legal.cookieBanner.privacyPolicy')}
                </Link>
                {t('pages.legal.cookieBanner.forMoreDetails')}
              </p>

              <div className="mt-4 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(true)}
                  className="mr-auto h-11 rounded-full px-2 text-[13px] font-medium text-[rgba(245,245,247,0.72)] underline-offset-4 transition-colors hover:text-[#F5F5F7] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A5B4FC]"
                >
                  {t('pages.legal.cookieBanner.manage')}
                </button>
                <button
                  type="button"
                  onClick={rejectAll}
                  className="h-11 rounded-full border border-white/[0.18] px-4 text-[13px] font-semibold text-[#F5F5F7] transition-colors hover:bg-white/[0.08] active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A5B4FC]"
                >
                  {t('pages.legal.cookieBanner.rejectAll')}
                </button>
                <button
                  type="button"
                  onClick={acceptAll}
                  className="h-11 rounded-full bg-white px-4 text-[13px] font-semibold text-[#06060B] transition-colors hover:bg-white/85 active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A5B4FC] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0e0e17]"
                >
                  {t('pages.legal.cookieBanner.acceptAll')}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <CookiePreferencesModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        currentConsent={consent}
        onSave={savePreferences}
      />
    </>
  );
}
