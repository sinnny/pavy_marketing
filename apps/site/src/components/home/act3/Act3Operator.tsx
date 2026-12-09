import { useMemo, useRef, useState, type CSSProperties } from 'react';
import { useTranslation } from '@pavy/i18n';
import Pinned from '../ui/Pinned';
import BeatCopy, { type Beat } from '../ui/BeatCopy';
import type { PinnedFrame } from '../ui/usePinned';
import { WidgetLikeness, type WidgetMessage } from '../ui/WidgetLikeness';
import { CONVERSATION } from '../data/store';
import FlipCard, { type FlipHandle } from './FlipCard';
import OperatorScreen from './OperatorScreen';
import { STACKED_MAX_W, actStateAt, deskLayout, sameState, type ActState } from './act3-timeline';
import './act3.css';

const SCENE_HEIGHT_VH = 460;
const BEAT_KEYS = ['beat1', 'beat2', 'beat3', 'beat4'] as const;

/** The finished conversation, as the shopper saw it in act 2. */
const MESSAGES: readonly WidgetMessage[] = CONVERSATION.flatMap((turn) => [
    { role: 'user', text: turn.question },
    { role: 'bot', text: turn.answer },
]);

const isStackedWidth = (): boolean => typeof window !== 'undefined' && window.innerWidth < STACKED_MAX_W;

/** Copy column geometry for the desktop layout, as CSS variables (the card reads the same layout). */
function copyVars(frame: PinnedFrame): CSSProperties {
    const { copyLeft, copyW } = deskLayout(frame.vw, frame.vh);
    return { '--a3-copy-left': `${copyLeft}px`, '--a3-copy-w': `${copyW}px` } as CSSProperties;
}

/**
 * 알다: the shopper widget turns over and its back is the operator console. Then the same conversation's
 * answer evidence, the top and unanswered questions, and the funnel and peak hours, each as one composition.
 */
export default function Act3Operator() {
    const { t } = useTranslation('site');
    const [stacked, setStacked] = useState(isStackedWidth);
    const [state, setState] = useState<ActState>(() => actStateAt(0));
    const [vars, setVars] = useState<CSSProperties>({});
    const stateRef = useRef(state);
    const stackedRef = useRef(stacked);
    const widthRef = useRef('');
    const cardRef = useRef<FlipHandle>(null);

    const beats = useMemo<readonly Beat[]>(
        () => BEAT_KEYS.map((key) => ({
            eyebrow: t('home.operator.eyebrow'),
            line1: t(`home.operator.${key}.line1`),
            line2: t(`home.operator.${key}.line2`),
            body: t(`home.operator.${key}.body`),
        })),
        [t],
    );

    const onProgress = (p: number, frame: PinnedFrame) => {
        const isStacked = frame.vw < STACKED_MAX_W;
        if (isStacked !== stackedRef.current) {
            stackedRef.current = isStacked;
            setStacked(isStacked);
        }
        const size = `${frame.vw}x${frame.vh}`;
        if (size !== widthRef.current) {
            widthRef.current = size;
            setVars(copyVars(frame));
        }
        cardRef.current?.update(p, frame, isStacked);
        const next = actStateAt(p);
        if (!sameState(next, stateRef.current)) {
            stateRef.current = next;
            setState(next);
        }
    };

    return (
        <Pinned
            heightVh={SCENE_HEIGHT_VH}
            onProgress={onProgress}
            className={`a3${stacked ? ' a3--stacked' : ''}`}
            style={vars}
        >
            <div className="a3-view">
                <BeatCopy beats={beats} active={state.beat} className="a3-copy" />
                <FlipCard
                    ref={cardRef}
                    frontCaption={t('home.common.shopperView')}
                    backCaption={t('home.common.operatorView')}
                    front={<WidgetLikeness messages={MESSAGES} className="a3-widget" />}
                    back={<OperatorScreen state={state} stacked={stacked} />}
                />
            </div>
        </Pinned>
    );
}
