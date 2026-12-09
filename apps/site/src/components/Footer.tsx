
import { Link } from 'react-router-dom';
import { useTranslation } from '@pavy/i18n';
import { PavyLogo } from '@pavy/ui';
import { useLocale } from '../hooks/useLocale';

const TONE_CLASSES = {
    light: {
        footer: 'bg-slate-50 border-slate-200',
        inner: 'border-slate-200',
        heading: 'text-[10px] uppercase tracking-[0.3em] font-bold italic text-indigo-500',
        link: 'text-slate-500 hover:text-brand-primary',
        copyright: 'text-[10px] uppercase tracking-[0.2em] font-bold text-slate-400',
    },
    dark: {
        // Pure black and grey, in the nav's quiet register: no rule glow, no accent colour.
        footer: 'bg-black border-transparent [word-break:keep-all]',
        inner: 'border-white/[0.08]',
        // Hangul does not take tracking or italics well; the dark (home) footer drops both.
        heading: 'text-[13px] font-medium tracking-[-0.01em] text-[#F5F5F7]',
        link: 'text-[#A1A1A6] hover:text-[#F5F5F7]',
        copyright: 'text-[12px] font-normal text-[#6E6E73]',
    },
} as const;

interface FooterProps {
    tone?: keyof typeof TONE_CLASSES;
}

export default function Footer({ tone = 'light' }: FooterProps) {
    const { t } = useTranslation('site');
    const { localePath } = useLocale();
    const c = TONE_CLASSES[tone];
    const linkClass = `${c.link} transition-colors font-medium`;

    return (
        <footer className={`w-full border-t relative overflow-hidden flex flex-col items-center ${c.footer}`}>


            {/* Bottom Links */}
            <div className={`w-full max-w-[1400px] border-t px-10 py-20 ${c.inner}`}>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-20 mb-20">
                    <div className="flex flex-col gap-6">
                        <span className={c.heading}>{t('footer.links.platform')}</span>
                        <Link to={localePath('/product/chatbot')} className={linkClass}>{t('footer.links.infrastructure')}</Link>
                        <Link to={localePath('/product/dashboard')} className={linkClass}>{t('footer.links.integrations')}</Link>
                    </div>
                    <div className="flex flex-col gap-6">
                        <span className={c.heading}>{t('footer.links.company')}</span>
                        <a href="mailto:axiomni.official@gmail.com" className={linkClass}>{t('footer.links.contact')}</a>
                    </div>
                    <div className="flex flex-col gap-6">
                        <span className={c.heading}>{t('footer.links.legal')}</span>
                        <Link to={localePath('/legal/privacy')} className={linkClass}>{t('footer.links.privacy')}</Link>
                        <Link to={localePath('/legal/terms')} className={linkClass}>{t('footer.links.terms')}</Link>
                    </div>
                    <div className="flex flex-col gap-6 items-end justify-end">
                        <PavyLogo variant="vertical" size={56} theme={tone} />
                    </div>
                </div>

                <p className={`text-center md:text-left ${c.copyright}`}>
                    &copy; {new Date().getFullYear()} {t('footer.copyright')}
                </p>
            </div>
        </footer>
    );
}
