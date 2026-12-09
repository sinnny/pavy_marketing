import { useCallback, useMemo, useRef, useState, type RefObject } from 'react';
import { useReducedMotion } from 'framer-motion';
import { useTranslation } from '@pavy/i18n';
import PearlCanvas, { type PearlState } from '../ui/PearlCanvas';
import BeatCopy, { type Beat } from '../ui/BeatCopy';
import MapPanel from './MapPanel';
import MoversChart from './MoversChart';
import TrendChart from './TrendChart';
import { PillLayer, QuoteCard, SourceLayer, VoiceLayer } from './stage-layers';
import { useVoiceField } from './useVoiceField';
import { beatAt, stageGeometry } from './stage';
import type { ThemeKey } from '../data/voices';
import './stage.css';
import './sources.css';
import './map.css';
import './charts.css';

/** Static frames for reduced motion: collect, map, movers and trend, each at its settled state. */
const STATIC_FRAMES: readonly number[] = [0.1, 0.46, 0.69, 1];

interface StageViewportProps {
    sectionRef: RefObject<HTMLElement | null> | null;
    fixedProgress: number | null;
    reduced: boolean;
}

function initialPearl(progress: number): PearlState {
    const g = stageGeometry(window.innerWidth, window.innerHeight, progress);
    return { ...g, lightX: 0.25, lightY: -0.55, rot: 0 };
}

function useBeats(): { collect: readonly Beat[]; charts: readonly Beat[] } {
    const { t } = useTranslation('site');
    return useMemo(() => {
        const eyebrow = t('home.reviews.eyebrow');
        const beat = (key: string): Beat => ({
            eyebrow,
            line1: t(`home.reviews.${key}.line1`),
            line2: t(`home.reviews.${key}.line2`),
            body: t(`home.reviews.${key}.body`),
        });
        return { collect: [beat('collect')], charts: [beat('movers'), beat('trend')] };
    }, [t]);
}

function StageViewport({ sectionRef, fixedProgress, reduced }: StageViewportProps) {
    const rootRef = useRef<HTMLDivElement>(null);
    const pearlRef = useRef<PearlState>(initialPearl(fixedProgress ?? 0));
    const [activeTheme, setActiveTheme] = useState<ThemeKey | null>(null);
    const [beat, setBeat] = useState(() => beatAt(fixedProgress ?? 0));
    const beats = useBeats();
    const field = useVoiceField({ rootRef, sectionRef, pearlRef, fixedProgress, reduced, onBeat: setBeat });

    const onActiveTheme = useCallback((key: ThemeKey | null) => {
        setActiveTheme(key);
        field.setActiveTheme(key);
    }, [field]);

    return (
        <div ref={rootRef} className="vs-viewport">
            <div className="vs-layer vs-bg" aria-hidden="true" />
            <PearlCanvas stateRef={pearlRef} className="vs-layer vs-pearl" />
            <div className="vs-layer vs-charts">
                <MoversChart activeTheme={activeTheme} onActiveTheme={onActiveTheme} />
                <TrendChart />
            </div>
            <canvas className="vs-layer vs-dots" data-dot-canvas aria-hidden="true" />
            <SourceLayer />
            <VoiceLayer />
            <PillLayer />
            <QuoteCard theme={activeTheme} />
            <MapPanel activeTheme={activeTheme} onActiveTheme={onActiveTheme} />
            <BeatCopy className="vs-copy vs-copy--collect" beats={beats.collect} active={beat === 0 ? 0 : 1} />
            <BeatCopy className="vs-copy vs-copy--charts" beats={beats.charts} active={beat - 2} />
        </div>
    );
}

/**
 * 이해하다. A 660vh scroll stage with a sticky viewport: review sentences arrive from their sources onto
 * rings above the pearl's horizon, the camera pulls back until every sentence is a dot on the map, and
 * the same dots then leave the pearl to build the movers bars and, after that, the monthly columns.
 * With reduced motion the four settled states render as plain static sections.
 */
export default function VoiceStage() {
    const reduced = useReducedMotion() ?? false;
    const sectionRef = useRef<HTMLElement>(null);

    if (reduced) {
        return (
            <>
                {STATIC_FRAMES.map((progress) => (
                    <section key={progress} className="voice-stage voice-stage--static">
                        <StageViewport sectionRef={null} fixedProgress={progress} reduced />
                    </section>
                ))}
            </>
        );
    }
    return (
        <section ref={sectionRef} className="voice-stage">
            <StageViewport sectionRef={sectionRef} fixedProgress={null} reduced={false} />
        </section>
    );
}
