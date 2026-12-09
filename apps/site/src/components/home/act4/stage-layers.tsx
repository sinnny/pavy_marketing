import { useTranslation } from '@pavy/i18n';
import { THEMES, VOICES, hasEmoji, themeByKey, voiceById, voiceDetail, voiceMeta, type ThemeKey } from '../data/voices';

/** Review sources as the import screen names them; the file upload label comes from the copy. */
const SOURCE_NAMES: Readonly<Record<'ko' | 'en' | 'ja', readonly string[]>> = {
    ko: ['크리마', '알파리뷰', '브이리뷰', '스냅리뷰'],
    en: ['Crema', 'AlphaReview', 'Vreview', 'SnapReview'],
    ja: ['CREMA', 'AlphaReview', 'Vreview', 'SnapReview'],
};

const langOf = (language: string): 'ko' | 'en' | 'ja' => (language.startsWith('en') ? 'en' : language.startsWith('ja') ? 'ja' : 'ko');

/** The ring sentences; each also carries its map dot and hover card. The engine positions them. */
export function VoiceLayer() {
    return (
        <div className="vs-layer vs-voices" aria-hidden="true">
            {VOICES.map((voice) => (
                <div key={voice.id} className="vs-voice" data-voice data-theme={voice.theme ?? 'none'}>
                    <span className={`vs-voice__text${hasEmoji(voice.text) ? ' vs-mono' : ''}`} data-voice-text>{voice.text}</span>
                    <span className="vs-voice__dot" data-voice-dot />
                    <span className="vs-voice__card">
                        <span className={`vs-voice__card-text${hasEmoji(voice.text) ? ' vs-mono' : ''}`}>{voice.text}</span>
                        <span className="vs-voice__card-meta">{voiceMeta(voice)}</span>
                    </span>
                </div>
            ))}
            <div className="vs-meta" data-voice-meta />
        </div>
    );
}

/** Five small source labels on the horizon; sentences rise out of them during the collect opening. */
export function SourceLayer() {
    const { t, i18n } = useTranslation('site');
    const names = [...SOURCE_NAMES[langOf(i18n.language ?? 'ko')], t('home.reviews.collect.file')];
    return (
        <div className="vs-layer vs-sources" aria-hidden="true">
            {names.map((name, i) => (
                <span key={name} className={`vs-source${i === names.length - 1 ? ' vs-source--file' : ''}`} data-source>
                    <span className="vs-source__mark" />
                    {name}
                </span>
            ))}
        </div>
    );
}

export function PillLayer() {
    return (
        <div className="vs-layer vs-pills" aria-hidden="true">
            {THEMES.map((theme) => (
                <span key={theme.key} className="vs-pill" data-pill={theme.key}>
                    <span className="vs-pill__dot" />
                    {theme.label}
                    <span className="vs-pill__count">{theme.count}</span>
                </span>
            ))}
        </div>
    );
}

interface QuoteCardProps {
    theme: ThemeKey | null;
}

export function QuoteCard({ theme }: QuoteCardProps) {
    const voice = theme ? voiceById(themeByKey(theme).evidence[0]) : undefined;
    return (
        <figure className="vs-quote" data-quote-card aria-live="polite">
            {voice && (
                <>
                    <blockquote className="vs-quote__text">“{voice.text}”</blockquote>
                    <figcaption className="vs-quote__meta">{voiceDetail(voice)}</figcaption>
                </>
            )}
        </figure>
    );
}
