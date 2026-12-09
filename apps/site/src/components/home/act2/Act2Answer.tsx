import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from '@pavy/i18n';
import { WIDGET_COLORS, type WidgetLang } from '../data/store';
import Pinned from '../ui/Pinned';
import BeatCopy, { type Beat } from '../ui/BeatCopy';
import Slab from '../ui/Slab';
import { ProductPage } from '../ui/ProductPage';
import { WidgetLikeness } from '../ui/WidgetLikeness';
import { easeInOutCubic, range } from '../ui/math';
import type { PinnedFrame } from '../ui/usePinned';
import StyleControls from './StyleControls';
import { OPEN_WINDOW, frameAt, frameKey, widgetScene, type Frame } from './script';
import './act2.css';

const BEAT_KEYS = ['beat1', 'beat2', 'beat3', 'beat4'] as const;
const INTERACTIVE_BEAT = 3;
/** The product page is laid out at desktop width and scaled into the frame. */
const PAGE_WIDTH = 960;
const PAGE_DIM = 0.46;
const EPSILON = 1e-4;

interface OpenRefs {
    window: HTMLDivElement | null;
    launcher: HTMLDivElement | null;
    scrim: HTMLDivElement | null;
}

/** The launcher's centre from the window's bottom-right corner (WidgetLikeness: 56 px button, 20 px in). */
const FAB_CENTER = 48;
const FAB_RADIUS = 28;
const START_SCALE = 0.5;
const CLIP_LEAD = 2.2;

/**
 * The launcher circle grows into the window: the window starts scaled down about the launcher's centre and
 * clipped to a circle that covers exactly the launcher, then scale and clip open together to the full panel.
 * Under reduced motion the two cross-fade instead.
 */
function writeOpen(refs: OpenRefs, t: number, reduced: boolean) {
    const { window: win, launcher, scrim } = refs;
    if (!win || !launcher || !scrim) return;
    const k = 1 - t;
    if (reduced) {
        win.style.clipPath = '';
        win.style.transform = '';
        win.style.opacity = t.toFixed(4);
    } else {
        const scale = START_SCALE + (1 - START_SCALE) * t;
        // Local half-size that shows as the launcher's radius once scaled.
        const half = FAB_RADIUS / START_SCALE;
        // The clip opens ahead of the scale, so the coloured header shows while the window is still growing.
        const c = Math.pow(k, CLIP_LEAD);
        const edge = `calc((100% - ${FAB_CENTER + half}px) * ${c.toFixed(4)})`;
        const gap = `${((FAB_CENTER - half) * c).toFixed(2)}px`;
        win.style.clipPath = t >= 1 ? '' : `inset(${edge} ${gap} ${gap} ${edge} round ${(16 + (half - 16) * c).toFixed(2)}px)`;
        win.style.transform = t >= 1 ? '' : `scale(${scale.toFixed(4)})`;
        win.style.opacity = t > 0 ? '1' : '0';
    }
    launcher.style.opacity = (1 - range(t, 0, 0.35)).toFixed(4);
    launcher.style.visibility = t >= 0.35 ? 'hidden' : '';
    scrim.style.opacity = (PAGE_DIM * t).toFixed(4);
}

/** Scales the desktop-width product page to the frame. Measured on resize only. */
function usePageScale() {
    const frameRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const frame = frameRef.current;
        if (!frame) return undefined;
        const observer = new ResizeObserver(([entry]) => {
            frame.style.setProperty('--a2-k', (entry.contentRect.width / PAGE_WIDTH).toFixed(4));
        });
        observer.observe(frame);
        return () => observer.disconnect();
    }, []);
    return frameRef;
}

/** 답하다: a conversation in the widget's likeness, scrubbed by scroll, then live colour and language. */
export default function Act2Answer() {
    const { t } = useTranslation('site');
    const [frame, setFrame] = useState<Frame>(() => frameAt(0));
    const [color, setColor] = useState<string>(WIDGET_COLORS[0]);
    const [lang, setLang] = useState<WidgetLang>('ko');
    const keyRef = useRef(frameKey(frame));
    const openRef = useRef(-1);
    const refs = useRef<OpenRefs>({ window: null, launcher: null, scrim: null });
    const pageFrameRef = usePageScale();

    const beats = useMemo<readonly Beat[]>(
        () => BEAT_KEYS.map((key) => ({
            line1: t(`home.answer.${key}.line1`),
            line2: t(`home.answer.${key}.line2`),
            body: t(`home.answer.${key}.body`),
        })),
        [t],
    );

    const onProgress = (p: number, { reduced }: PinnedFrame) => {
        const open = easeInOutCubic(range(p, OPEN_WINDOW[0], OPEN_WINDOW[1]));
        if (Math.abs(open - openRef.current) > EPSILON) {
            openRef.current = open;
            writeOpen(refs.current, open, reduced);
        }
        const next = frameAt(p);
        const key = frameKey(next);
        if (key !== keyRef.current) {
            keyRef.current = key;
            setFrame(next);
        }
    };

    const scene = widgetScene(frame, lang);
    const live = frame.beat === INTERACTIVE_BEAT;

    return (
        <Pinned heightVh={380} onProgress={onProgress} className="a2" data-beat={frame.beat}>
            <div className="a2-view">
                <div className="a2-copy">
                    <p className="t-eyebrow">{t('home.answer.eyebrow')}</p>
                    <BeatCopy beats={beats} active={frame.beat} />
                </div>
                <div className="a2-visual">
                    <Slab tone="dark" caption={t('home.common.shopperView')} className="a2-slab">
                        <div ref={pageFrameRef} className="a2-frame" aria-hidden="true">
                            <div className="a2-page">
                                <ProductPage />
                            </div>
                            <div ref={(el) => { refs.current.scrim = el; }} className="a2-scrim" />
                            <div ref={(el) => { refs.current.launcher = el; }} className="a2-dock">
                                <WidgetLikeness launcherOnly lang={lang} color={color} />
                            </div>
                            <div ref={(el) => { refs.current.window = el; }} className="a2-dock a2-window">
                                <WidgetLikeness
                                    color={color}
                                    lang={lang}
                                    messages={scene.messages}
                                    chips={scene.chips}
                                    activeChip={scene.activeChip}
                                    followUps={scene.followUps}
                                    typing={scene.typing}
                                />
                            </div>
                        </div>
                    </Slab>
                    <StyleControls color={color} lang={lang} onColor={setColor} onLang={setLang} live={live} />
                </div>
            </div>
        </Pinned>
    );
}
