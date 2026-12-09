import { useRef } from 'react';
import { useTranslation } from '@pavy/i18n';
import Pinned from '../ui/Pinned';
import ScrollRead, { type ScrollReadHandle } from '../ui/ScrollRead';
import { range, smoothstep } from '../ui/math';
import './crm.css';

/** Scroll windows of the statement: line 1 then line 2 light, then the body settles in. */
const READ: readonly [number, number] = [0.02, 0.72];
const BODY: readonly [number, number] = [0.62, 0.86];

/** 스마트 CRM: one statement read word by word with scroll, before the review stage opens. */
export default function CrmStatement() {
    const { t } = useTranslation('site');
    const readRef = useRef<ScrollReadHandle>(null);
    const bodyRef = useRef<HTMLParagraphElement>(null);
    const bodyAlpha = useRef(-1);
    const lines = [t('home.crm.line1'), t('home.crm.line2')];

    const onProgress = (p: number) => {
        readRef.current?.setProgress(range(p, READ[0], READ[1]));
        const alpha = Math.round(smoothstep(BODY[0], BODY[1], p) * 1000) / 1000;
        if (alpha === bodyAlpha.current || !bodyRef.current) return;
        bodyAlpha.current = alpha;
        bodyRef.current.style.opacity = String(alpha);
        bodyRef.current.style.transform = `translate3d(0, ${((1 - alpha) * 12).toFixed(1)}px, 0)`;
    };

    return (
        <Pinned heightVh={160} onProgress={onProgress} className="crm" aria-label={t('home.crm.eyebrow')}>
            <div className="crm__inner">
                <p className="t-eyebrow">{t('home.crm.eyebrow')}</p>
                <ScrollRead ref={readRef} lines={lines} as="h2" className="crm__read" />
                <p ref={bodyRef} className="t-body crm__body">{t('home.crm.body')}</p>
            </div>
        </Pinned>
    );
}
