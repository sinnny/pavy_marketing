import { type CSSProperties } from 'react';
import { Check, CircleCheck, Code, Copy, Globe, Plus, RefreshCw, Search, ShieldCheck, Box, CircleDashed, Zap } from 'lucide-react';
import { useTranslation } from '@pavy/i18n';
import { INSTALL_SNIPPET, STORE } from '../data/store';
import { ProductPage } from '../ui/ProductPage';
import { WidgetLikeness } from '../ui/WidgetLikeness';
import { useCopy } from '../ui/useCopy';
import { FOUND_PAGES, SNIPPET_TOKENS, STEP_CARDS } from './install-data';

interface InstallCardProps {
    /** Active step 0..3; only changes when the step changes. Typing, ticks and folds are written by the scene. */
    step: number;
}

const HEAD_ICONS = [ShieldCheck, Box, Code, CircleCheck] as const;

/** The snippet copy button: copies INSTALL_SNIPPET and reads "복사했어요" for a moment. */
function CopyButton({ isLive }: { isLive: boolean }) {
    const { t } = useTranslation('site');
    const { isCopied, copy } = useCopy(INSTALL_SNIPPET);
    return (
        <button type="button" className="a6-copybtn" onClick={copy} tabIndex={isLive ? 0 : -1} aria-live="polite">
            {isCopied ? <Check size={14} strokeWidth={2} aria-hidden="true" /> : <Copy size={14} strokeWidth={1.8} aria-hidden="true" />}
            {isCopied ? t('home.use.copied') : t('home.start.step3.action')}
        </button>
    );
}

function CardHead({ step }: InstallCardProps) {
    const card = STEP_CARDS[step];
    const Icon = HEAD_ICONS[step];
    return (
        <div key={step} className="a6-card__head">
            <Icon size={18} strokeWidth={1.7} className="a6-card__icon" aria-hidden="true" />
            <div>
                <div className="a6-card__title">{card.title}</div>
                <div className="a6-card__desc">{card.description}</div>
            </div>
        </div>
    );
}

function DomainLayer() {
    const { t } = useTranslation('site');
    return (
        <div className="a6-layer a6-domain">
            <div className="a6-field" data-a6="domainField" data-filled="false">
                <Globe size={16} strokeWidth={1.7} className="a6-field__globe" aria-hidden="true" />
                <span className="a6-field__value">
                    <span data-a6="domain" />
                    <i className="a6-caret" aria-hidden="true" />
                </span>
                <span className="a6-field__ph">예: yourstore.com</span>
                <span className="a6-field__add"><Plus size={18} strokeWidth={2} aria-hidden="true" /></span>
            </div>
            <p className="a6-hint">루트 도메인을 입력하면 하위 도메인도 허용됩니다.</p>
            <div className="a6-found a6-in" data-a6="found">
                <Search size={15} strokeWidth={1.9} aria-hidden="true" />
                <span>{STORE.domain}</span>
                <b>{t('home.start.step1.sample')}</b>
            </div>
        </div>
    );
}

function ListLayer() {
    const { t } = useTranslation('site');
    return (
        <div className="a6-layer a6-list">
            <div className="a6-skels" aria-hidden="true">
                {FOUND_PAGES.map((row) => (
                    <div key={row.path} className="a6-skel" data-a6="skel"><i /><i /><i /></div>
                ))}
            </div>
            {FOUND_PAGES.map((row, i) => (
                <div key={row.path} className="a6-row a6-fan" data-a6="row" data-done="false" style={{ '--a6-i': i + 1 } as CSSProperties}>
                    <span className="a6-row__num t-num">{String(i + 1).padStart(2, '0')}</span>
                    <b className="a6-row__title">{row.title}</b>
                    <span className="a6-row__url">{row.path}</span>
                    <span className="a6-status">
                        <span className="a6-status__wait"><CircleDashed size={13} strokeWidth={2} aria-hidden="true" />처리 중</span>
                        <span className="a6-status__ok"><CircleCheck size={13} strokeWidth={2} aria-hidden="true" />완료</span>
                    </span>
                </div>
            ))}
            <div className="a6-indexed a6-in" data-a6="indexed">
                <CircleCheck size={15} strokeWidth={2} aria-hidden="true" />
                {t('home.start.step2.sample')}
            </div>
        </div>
    );
}

function CheckLayer() {
    const { t } = useTranslation('site');
    return (
        <div className="a6-layer a6-check">
            <div className="a6-check__row a6-in" data-a6="checkRow" data-detected="false">
                <div className="a6-check__site">
                    <b>{STORE.domain}</b>
                    <small>마지막 확인 방금 · 페이지: {STORE.domain}{STORE.productPath}</small>
                </div>
                <span className="a6-badge">
                    <span className="a6-badge__wait"><RefreshCw size={12} strokeWidth={2} aria-hidden="true" />확인 중</span>
                    <span className="a6-badge__ok">{t('home.start.step4.sample')}</span>
                </span>
            </div>
            <div className="a6-preview a6-in" data-a6="preview" data-detected="false" aria-hidden="true">
                <div className="a6-preview__bar">
                    <i /><i /><i />
                    <span>{STORE.domain}{STORE.productPath}</span>
                </div>
                <div className="a6-preview__page">
                    <ProductPage />
                </div>
                <div className="a6-preview__launcher">
                    <WidgetLikeness launcherOnly />
                </div>
            </div>
        </div>
    );
}

function CodeLayer({ isLive }: { isLive: boolean }) {
    return (
        <div className="a6-layer a6-code" data-a6="code">
            <div className="a6-code__note">
                <span className="a6-code__bolt"><Zap size={13} strokeWidth={2.2} aria-hidden="true" /></span>
                아래 스니펫에 API 키가 이미 포함되어 있습니다.
            </div>
            <div className="a6-code__block">
                <pre className="a6-code__pre" aria-label={INSTALL_SNIPPET}>
                    <span aria-hidden="true">
                        {SNIPPET_TOKENS.map((token, i) => (
                            <span key={`${i}-${token.text}`} className={`a6-tok a6-tok--${token.kind}`} data-a6="tok" />
                        ))}
                        <i className="a6-caret a6-caret--code" />
                    </span>
                </pre>
                <CopyButton isLive={isLive} />
            </div>
            <div className="a6-code__foot">설치 코드의 SDK 버전 <b>v1.0</b></div>
        </div>
    );
}

/**
 * One admin card that turns into the next step's card: the domain field finds 48 pages, the found line fans
 * out into the product list, the code card rolls up over the list, and the code card folds into the install
 * check row while the launcher lands on the store page.
 */
export function InstallCard({ step }: InstallCardProps) {
    return (
        <div className="a6-card" data-step={step}>
            <CardHead step={step} />
            <div className="a6-body">
                <DomainLayer />
                <ListLayer />
                <CheckLayer />
                <CodeLayer isLive={step === 2} />
            </div>
        </div>
    );
}
