import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from '@pavy/i18n';
import { PavyLogo } from '@pavy/ui';
import { useLocale } from '../../hooks/useLocale';
import LanguageSwitcher from '../LanguageSwitcher';
import { trackEvent } from '../../lib/analytics';
import { getSignupUrl } from '../../lib/signup';
import './chrome.css';

const NAV_LINKS = [
    { key: 'product', path: '/product/chatbot' },
    { key: 'pricing', path: '/pricing' },
    { key: 'guide', path: '/docs/getting-started/quick-start' },
    { key: 'blog', path: '/blog' },
] as const;

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';
/** The bar's height; it gains its backdrop once the page has scrolled past the first screen (less the bar). */
const NAV_H = 48;

function trackHeaderCta(ctaText: string) {
    trackEvent('click_header_cta', { cta_text: ctaText });
}

function Chevron() {
    return (
        <svg className="chrome-chev" viewBox="0 0 7 11" aria-hidden="true">
            <path d="M1 1l4.5 4.5L1 10" />
        </svg>
    );
}

/** True once the page has scrolled past the first screen. Re-renders only when that flips. */
function usePastFirstScreen(): boolean {
    const [isPast, setIsPast] = useState(false);
    useEffect(() => {
        const check = () => setIsPast(window.scrollY > window.innerHeight - NAV_H);
        check();
        window.addEventListener('scroll', check, { passive: true });
        window.addEventListener('resize', check);
        return () => {
            window.removeEventListener('scroll', check);
            window.removeEventListener('resize', check);
        };
    }, []);
    return isPast;
}

/** The sketch's quiet nav: a transparent 48 px bar, nothing brighter than the headline. */
export default function SiteNav() {
    const { t } = useTranslation('site');
    const { localePath } = useLocale();
    const { pathname } = useLocation();
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const menuButtonRef = useRef<HTMLButtonElement>(null);
    const isPast = usePastFirstScreen();

    const closeMenu = useCallback(() => {
        setIsMenuOpen(false);
        menuButtonRef.current?.focus();
    }, []);

    return (
        <header className="home-chrome">
            <nav aria-label="Pavy.ai" className="chrome-nav" data-scrolled={isPast}>
                <Link to={localePath('/')} className="chrome-brand" aria-label="Pavy.ai">
                    <PavyLogo variant="horizontal" size={24} theme="dark" />
                </Link>

                <ul className="chrome-links">
                    {NAV_LINKS.map(({ key, path }) => (
                        <li key={key}>
                            <Link
                                to={localePath(path)}
                                aria-current={pathname.includes(path.split('/')[1] ?? path) ? 'page' : undefined}
                                className="chrome-link"
                            >
                                {t(`home.nav.${key}`)}
                            </Link>
                        </li>
                    ))}
                </ul>

                <div className="chrome-aux">
                    <div className="chrome-lang chrome-wide">
                        <LanguageSwitcher tone="dark" />
                    </div>
                    <a href={getSignupUrl()} onClick={() => trackHeaderCta('Login')} className="chrome-link chrome-wide">
                        {t('home.nav.login')}
                    </a>
                    <a href={getSignupUrl()} onClick={() => trackHeaderCta('Get Started')} className="chrome-link chrome-start">
                        {t('home.nav.start')}
                        <Chevron />
                    </a>
                    <button
                        ref={menuButtonRef}
                        type="button"
                        onClick={() => setIsMenuOpen(true)}
                        className="chrome-menu"
                        aria-label={t('home.nav.openMenu')}
                        aria-expanded={isMenuOpen}
                        aria-controls="home-nav-sheet"
                    >
                        <svg viewBox="0 0 18 18" aria-hidden="true">
                            <path d="M2 6.5h14M2 11.5h14" />
                        </svg>
                    </button>
                </div>
            </nav>

            <MobileSheet isOpen={isMenuOpen} onClose={closeMenu} />
        </header>
    );
}

interface MobileSheetProps {
    isOpen: boolean;
    onClose: () => void;
}

function MobileSheet({ isOpen, onClose }: MobileSheetProps) {
    const { t } = useTranslation('site');
    const { localePath } = useLocale();
    const isReduced = useReducedMotion();
    const sheetRef = useRef<HTMLDivElement>(null);

    useSheetFocusTrap(isOpen, sheetRef, onClose);

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    ref={sheetRef}
                    id="home-nav-sheet"
                    role="dialog"
                    aria-modal="true"
                    aria-label={t('home.nav.openMenu')}
                    className="chrome-sheet"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: isReduced ? 0 : 0.28, ease: [0.16, 1, 0.3, 1] }}
                >
                    <div className="chrome-sheet__bar">
                        <span className="chrome-brand">
                            <PavyLogo variant="horizontal" size={24} theme="dark" />
                        </span>
                        <div className="chrome-aux">
                            <div className="chrome-lang">
                                <LanguageSwitcher tone="dark" />
                            </div>
                            <button type="button" onClick={onClose} className="chrome-menu" aria-label={t('home.nav.closeMenu')}>
                                <svg viewBox="0 0 18 18" aria-hidden="true">
                                    <path d="M4 4l10 10M14 4L4 14" />
                                </svg>
                            </button>
                        </div>
                    </div>

                    <ul className="chrome-sheet__links">
                        {NAV_LINKS.map(({ key, path }, i) => (
                            <motion.li
                                key={key}
                                initial={isReduced ? false : { opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.06 + i * 0.05, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                            >
                                <Link to={localePath(path)} onClick={onClose} className="chrome-sheet__link">
                                    {t(`home.nav.${key}`)}
                                </Link>
                            </motion.li>
                        ))}
                    </ul>

                    <div className="chrome-sheet__foot">
                        <a href={getSignupUrl()} onClick={() => trackHeaderCta('Login')} className="chrome-sheet__aux">
                            {t('home.nav.login')}
                        </a>
                        <a href={getSignupUrl()} onClick={() => trackHeaderCta('Get Started')} className="chrome-sheet__aux chrome-start">
                            {t('home.nav.start')}
                            <Chevron />
                        </a>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}

/** Lock page scroll, close on Escape and keep Tab inside the sheet while it is open. */
function useSheetFocusTrap(isOpen: boolean, sheetRef: RefObject<HTMLDivElement | null>, onClose: () => void) {
    useEffect(() => {
        if (!isOpen) return;
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const focusFirst = requestAnimationFrame(() => {
            sheetRef.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus();
        });

        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                onClose();
                return;
            }
            if (e.key !== 'Tab' || !sheetRef.current) return;
            const items = Array.from(sheetRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
            if (items.length === 0) return;
            const first = items[0];
            const last = items[items.length - 1];
            const active = document.activeElement;
            if (e.shiftKey && (active === first || !sheetRef.current.contains(active))) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && active === last) {
                e.preventDefault();
                first.focus();
            }
        };
        document.addEventListener('keydown', onKey);
        return () => {
            cancelAnimationFrame(focusFirst);
            document.body.style.overflow = prevOverflow;
            document.removeEventListener('keydown', onKey);
        };
    }, [isOpen, sheetRef, onClose]);
}
