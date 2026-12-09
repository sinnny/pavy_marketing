import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Globe } from 'lucide-react';
import { useLocale, type SupportedLanguage } from '../hooks/useLocale';

const LANGUAGE_LABELS: Record<SupportedLanguage, string> = {
  ko: '한국어',
  en: 'English',
  ja: '日本語',
};

const TONE_CLASSES = {
  light: {
    button: 'text-slate-500 hover:text-brand-primary p-2 hover:bg-slate-50',
    menu: 'bg-white/90 border-slate-200',
    active: 'bg-indigo-50 text-brand-primary font-bold',
    item: 'text-slate-700 hover:bg-slate-50 hover:text-brand-primary',
  },
  dark: {
    button: 'h-11 px-3 text-[rgba(245,245,247,0.82)] hover:text-[#F5F5F7] hover:bg-white/[0.08] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#A5B4FC]',
    menu: 'bg-[#101019]/90 border-white/[0.14]',
    active: 'bg-white/[0.08] text-[#F5F5F7] font-semibold',
    item: 'text-[rgba(245,245,247,0.72)] hover:bg-white/[0.06] hover:text-[#F5F5F7]',
  },
} as const;

interface LanguageSwitcherProps {
  tone?: keyof typeof TONE_CLASSES;
}

export default function LanguageSwitcher({ tone = 'light' }: LanguageSwitcherProps) {
  const toneClasses = TONE_CLASSES[tone];
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { currentLanguage, changeLanguage, supportedLanguages } = useLocale();

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setIsOpen((prev) => !prev)}
        className={`flex items-center gap-1.5 transition-colors duration-300 rounded-xl ${toneClasses.button}`}
        aria-label="Change language"
        aria-expanded={isOpen}
      >
        <Globe className="w-4 h-4" />
        <span className="text-[11px] uppercase tracking-[0.1em] font-bold">
          {currentLanguage}
        </span>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 4, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className={`absolute top-full right-0 mt-2 backdrop-blur-xl border shadow-2xl rounded-2xl p-2 min-w-[140px] z-50 ${toneClasses.menu}`}
          >
            {supportedLanguages.map((lang) => (
              <button
                key={lang}
                onClick={() => {
                  changeLanguage(lang);
                  setIsOpen(false);
                }}
                className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-medium transition-colors duration-200 ${
                  lang === currentLanguage ? toneClasses.active : toneClasses.item
                }`}
              >
                {LANGUAGE_LABELS[lang]}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
