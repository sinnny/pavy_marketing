import { useTranslation } from '@pavy/i18n';
import { WIDGET_COLORS, type WidgetLang } from '../data/store';

/** Each language named in itself, as a language picker should be (not translated, so not in i18n). */
const LANGS: readonly { key: WidgetLang; label: string }[] = [
    { key: 'ko', label: '한국어' },
    { key: 'en', label: 'English' },
    { key: 'ja', label: '日本語' },
];

interface StyleControlsProps {
    color: string;
    lang: WidgetLang;
    onColor: (color: string) => void;
    onLang: (lang: WidgetLang) => void;
    /** Off until the interactive beat: hidden from pointer, keyboard and screen readers. */
    live: boolean;
}

/** 위젯 설정's 기본 색상 swatches and the widget language switch. Real controls: the widget restyles at once. */
export default function StyleControls({ color, lang, onColor, onLang, live }: StyleControlsProps) {
    const { t } = useTranslation('site');
    return (
        <div className="a2-controls" data-live={live} inert={!live}>
            <div className="a2-control">
                <span className="a2-control__label" id="a2-color-label">{t('home.answer.colorLabel')}</span>
                <div className="a2-swatches" role="radiogroup" aria-labelledby="a2-color-label">
                    {WIDGET_COLORS.map((swatch) => (
                        <button
                            key={swatch}
                            type="button"
                            role="radio"
                            aria-checked={swatch === color}
                            aria-label={swatch}
                            className="a2-swatch"
                            onClick={() => onColor(swatch)}
                        >
                            <i style={{ background: swatch }} />
                        </button>
                    ))}
                </div>
            </div>
            <div className="a2-control">
                <span className="a2-control__label" id="a2-lang-label">{t('home.answer.langLabel')}</span>
                <div className="a2-langs" role="radiogroup" aria-labelledby="a2-lang-label">
                    {LANGS.map(({ key, label }) => (
                        <button
                            key={key}
                            type="button"
                            role="radio"
                            aria-checked={key === lang}
                            lang={key}
                            className="a2-lang"
                            onClick={() => onLang(key)}
                        >
                            {label}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}
