import { useTranslation } from '@pavy/i18n';
import { COUNT_SLOT, THEMES_BY_COUNT, type ThemeKey } from '../data/voices';

interface MapPanelProps {
    activeTheme: ThemeKey | null;
    onActiveTheme: (key: ThemeKey | null) => void;
}

/** Map copy and legend. The engine fades and slides the panel in by scroll progress. */
export default function MapPanel({ activeTheme, onActiveTheme }: MapPanelProps) {
    const { t } = useTranslation('site');
    const template = t('home.map.count', { count: COUNT_SLOT });

    return (
        <div className="vs-map">
            <div className="vs-map__panel" data-map-panel>
                <p className="vs-map__eyebrow">{t('home.map.eyebrow')}</p>
                <h2 className="vs-h2">
                    <span>{t('home.map.h2Line1')}</span>
                    <span>{t('home.map.h2Line2')}</span>
                </h2>
                <p className="vs-map__body">{t('home.map.body')}</p>
                <p className="vs-map__insight">
                    <span className="vs-map__insight-dot" aria-hidden="true" />
                    {t('home.map.insight')}
                </p>
                <ul className="vs-legend" aria-label={t('home.map.legendLabel')}>
                    {THEMES_BY_COUNT.map((theme) => (
                        <li key={theme.key}>
                            <button
                                type="button"
                                className={`vs-legend__row${activeTheme === theme.key ? ' is-active' : ''}`}
                                data-legend-row={theme.key}
                                aria-pressed={activeTheme === theme.key}
                                onPointerEnter={(event) => event.pointerType === 'mouse' && onActiveTheme(theme.key)}
                                onPointerLeave={(event) => event.pointerType === 'mouse' && onActiveTheme(null)}
                                onFocus={() => onActiveTheme(theme.key)}
                                onBlur={() => onActiveTheme(null)}
                                onClick={() => onActiveTheme(theme.key)}
                            >
                                <span className="vs-legend__name">{theme.label}</span>
                                {/* The engine owns this text node (count-up); React never renders into it. */}
                                <span className="vs-legend__count" data-count={theme.count} data-count-template={template} aria-hidden="true" />
                                <span className="sr-only">{t('home.map.count', { count: theme.count })}</span>
                            </button>
                        </li>
                    ))}
                </ul>
                <p className="vs-map__foot">{t('home.map.footnote')}</p>
            </div>
        </div>
    );
}
