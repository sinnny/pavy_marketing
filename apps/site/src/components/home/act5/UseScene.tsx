import { useRef, useState } from 'react';
import { useTranslation } from '@pavy/i18n';
import Pinned from '../ui/Pinned';
import Reveal from '../ui/Reveal';
import { SampleTag } from '../ui/SampleTag';
import { clamp, lerp } from '../ui/math';
import type { PinnedFrame } from '../ui/usePinned';
import CopyButton from './CopyButton';
import { USE_QUOTES, USE_ROLLS, stepped } from './act5-data';
import { NARROW_MAX } from '../ui/useIsNarrow';

const SCENE_VH = 260;
/** Distance between sentences on the drum, as a share of the viewport height. */
const PITCH = { desktop: 0.3, mobile: 0.24 } as const;
const DRUM_DEG = 34;
const FAR_ALPHA = 0.16;
const SETTLE = 1e-4;

interface ItemPose {
    transform: string;
    opacity: number;
    near: number;
}

/** Where sentence `i` sits when the drum is at `s` (0..2): rolled up, centred, or waiting below. */
function poseOf(i: number, s: number, frame: PinnedFrame): ItemPose {
    const d = i - s;
    const dist = Math.abs(d);
    const near = clamp(1 - dist);
    // Reduced motion: one sentence at a time, cross-faded by CSS (see act5.css).
    const opacity = frame.reduced ? Number(i === Math.round(s)) : lerp(FAR_ALPHA, 1, near) * clamp(2.2 - dist);
    if (frame.reduced) return { transform: 'translate3d(0, -50%, 0)', opacity, near };
    const pitch = frame.vh * (frame.vw <= NARROW_MAX ? PITCH.mobile : PITCH.desktop);
    const y = d * pitch;
    const tilt = clamp(d, -1.5, 1.5) * -DRUM_DEG;
    const scale = 1 - Math.min(dist, 1.5) * 0.08;
    return {
        transform: `translate3d(0, calc(-50% + ${y.toFixed(1)}px), 0) rotateX(${tilt.toFixed(2)}deg) scale(${scale.toFixed(4)})`,
        opacity,
        near,
    };
}

/** 내세울 점: three customer sentences on a vertical drum, each with a real 문구 복사 button. */
export default function UseScene() {
    const { t } = useTranslation('site');
    const items = useRef<(HTMLDivElement | null)[]>([]);
    const last = useRef<(PinnedFrame & { s: number }) | null>(null);
    const activeRef = useRef(0);
    const [active, setActive] = useState(0);

    const onProgress = (p: number, frame: PinnedFrame) => {
        const s = stepped(p, USE_ROLLS);
        const index = Math.round(s);
        if (index !== activeRef.current) {
            activeRef.current = index;
            setActive(index);
        }
        const prev = last.current;
        if (prev && Math.abs(s - prev.s) < SETTLE && prev.vw === frame.vw && prev.vh === frame.vh && prev.reduced === frame.reduced) return;
        last.current = { s, ...frame };
        items.current.forEach((el, i) => {
            if (!el) return;
            const pose = poseOf(i, s, frame);
            el.style.transform = pose.transform;
            el.style.opacity = pose.opacity.toFixed(3);
            el.style.setProperty('--a5-near', pose.near.toFixed(3));
        });
    };

    return (
        <Pinned heightVh={SCENE_VH} onProgress={onProgress} className="a5-use">
            <div className="a5-wrap a5-use__grid">
                <Reveal className="a5-use__copy">
                    <p className="t-eyebrow">{t('home.use.eyebrow')}</p>
                    <h2 className="t-display"><span>{t('home.use.line1')}</span><span>{t('home.use.line2')}</span></h2>
                    <p className="t-body a5-use__body">{t('home.use.body')}</p>
                    <SampleTag tone="dark" />
                </Reveal>
                <div className="a5-drum">
                    <div className="a5-drum__ticks" aria-hidden="true">
                        {USE_QUOTES.map((q, i) => <span key={q.id} data-on={i === active} />)}
                    </div>
                    {USE_QUOTES.map((q, i) => (
                        <div
                            key={q.id}
                            ref={(el) => { items.current[i] = el; }}
                            className="a5-quote"
                            data-active={i === active}
                            aria-hidden={i !== active}
                        >
                            <p className="a5-quote__text">“{q.text}”</p>
                            <div className="a5-quote__meta">
                                <p className="a5-quote__stat t-num">{t('home.use.stat', { theme: q.theme, count: q.count, lift: q.lift })}</p>
                                <CopyButton text={q.text} disabled={i !== active} />
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </Pinned>
    );
}
