import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useTranslation } from '@pavy/i18n';
import {
    ConsoleLikeness,
    ConversationDetail,
    ConversationList,
    EvidencePanel,
    FunnelBars,
    PeakHeatmap,
    TopQuestions,
    UnansweredQuestions,
    type ConsoleNavKey,
} from '../ui/ConsoleLikeness';
import { CONVERSATION, TOP_QUESTIONS } from '../data/store';
import Hairlines from './Hairlines';
import { offsetIn } from './offset';
import type { ActState, Scene } from './act3-timeline';
import './act3-scenes.css';

type Group = 'conv' | 'questions' | 'funnel';

const GROUP_OF: Readonly<Record<Scene, Group>> = {
    log: 'conv',
    evidenceA: 'conv',
    evidenceC: 'conv',
    questions: 'questions',
    funnel: 'funnel',
};

const GROUPS: readonly Group[] = ['conv', 'questions', 'funnel'];

/** The answer whose evidence is open, per scene. */
const SELECTED: Partial<Readonly<Record<Scene, number>>> = { evidenceA: 0, evidenceC: 2 };

const GAP_ROW = TOP_QUESTIONS.findIndex((row) => row.status === 'gap');

/** The last sentence of a paragraph (ko/en end in '.', ja in '。'). */
function lastSentence(text: string): string {
    const parts = text.split(/(?<=[.。])\s*/).filter(Boolean);
    return parts[parts.length - 1] ?? text;
}

function layerState(group: Group, active: Group): 'past' | 'active' | 'future' {
    if (group === active) return 'active';
    return GROUPS.indexOf(group) < GROUPS.indexOf(active) ? 'past' : 'future';
}

const order = (i: number): CSSProperties => ({ '--i': i } as CSSProperties);

interface LayerProps {
    group: Group;
    active: Group;
    className: string;
    children: ReactNode;
}

function Layer({ group, active, className, children }: LayerProps) {
    const state = layerState(group, active);
    return (
        <div className={`a3-layer ${className}`} data-state={state} aria-hidden={state !== 'active'}>
            {children}
        </div>
    );
}

interface GapNoteProps {
    /** Desktop: the note sits beside the table at the 공백 row's height; stacked: under the table. */
    beside: boolean;
}

/** A short note line pointing at the 공백 row: the beat's last sentence is the message. */
function GapNote({ beside }: GapNoteProps) {
    const { t } = useTranslation('site');
    const noteRef = useRef<HTMLDivElement>(null);
    const [top, setTop] = useState<number | null>(null);

    useLayoutEffect(() => {
        const note = noteRef.current;
        if (!beside || !note) return undefined;
        const measure = () => {
            const row = note.parentElement?.querySelector<HTMLElement>(`.lk-tq [data-question-row="${GAP_ROW}"]`);
            if (row) setTop(offsetIn(row, note.offsetParent as HTMLElement).y + row.offsetHeight / 2);
        };
        measure();
        let live = true;
        void document.fonts?.ready.then(() => live && measure());
        return () => {
            live = false;
        };
    }, [beside]);

    return (
        <div
            ref={noteRef}
            className={`a3-note${beside ? ' a3-note--beside' : ''}`}
            style={beside && top !== null ? { top: `${top}px` } : undefined}
        >
            <i className="a3-note__stem" aria-hidden="true" />
            <span className="a3-note__text">{lastSentence(t('home.operator.beat3.body'))}</span>
        </div>
    );
}

function ConversationScene({ scene }: { scene: Scene }) {
    const layerRef = useRef<HTMLDivElement>(null);
    const selected = SELECTED[scene];
    const evidence = selected === undefined ? [] : CONVERSATION[selected].evidence;
    return (
        <div ref={layerRef} className="a3-conv">
            <ConversationDetail selected={selected} className="a3-conv__detail" />
            <div className="a3-conv__side" data-evidence-open={evidence.length > 0}>
                <ConversationList selectedIndex={0} className="a3-conv__list" />
                <div className="a3-conv__ev">
                    {evidence.length > 0 && <EvidencePanel key={scene} items={evidence} activeIndex={0} />}
                </div>
            </div>
            <Hairlines layerRef={layerRef} answer={selected ?? null} drawKey={scene} />
        </div>
    );
}

interface ScreenProps {
    state: ActState;
}

/** Desktop console content: the three groups share one area and re-form into each other. */
function DeskContent({ state }: ScreenProps) {
    const active = GROUP_OF[state.scene];
    return (
        <div className="a3-scenes">
            <Layer group="conv" active={active} className="a3-layer--conv">
                <ConversationScene scene={state.scene} />
            </Layer>
            <Layer group="questions" active={active} className="a3-layer--questions">
                <div className="a3-q">
                    <div className="a3-rise a3-q__top" style={order(0)}>
                        <TopQuestions highlightIndex={GAP_ROW} />
                        <GapNote beside />
                    </div>
                    <div className="a3-rise" style={order(1)}>
                        <UnansweredQuestions highlightIndex={0} />
                    </div>
                </div>
            </Layer>
            <Layer group="funnel" active={active} className="a3-layer--funnel">
                <div className="a3-rise" style={order(0)}>
                    <FunnelBars progress={state.funnel} />
                </div>
                <div className="a3-rise" style={order(1)}>
                    <PeakHeatmap progress={state.peak} />
                </div>
            </Layer>
        </div>
    );
}

/** Stacked (mobile) content: one panel per beat. */
function StackedContent({ state }: ScreenProps) {
    const panels: Readonly<Record<Scene, ReactNode>> = {
        log: <ConversationList selectedIndex={0} />,
        evidenceA: <EvidencePanel items={CONVERSATION[0].evidence} activeIndex={0} />,
        evidenceC: <EvidencePanel items={CONVERSATION[2].evidence} activeIndex={0} />,
        questions: (
            <div className="a3-q__top">
                <TopQuestions highlightIndex={GAP_ROW} />
                <GapNote beside={false} />
            </div>
        ),
        funnel: state.peak > 0 ? <PeakHeatmap progress={state.peak} /> : <FunnelBars progress={state.funnel} />,
    };
    const panelKey = state.scene === 'funnel' && state.peak > 0 ? 'peak' : state.scene;
    return (
        <div className="a3-scenes a3-scenes--stacked">
            <div key={panelKey} className={`a3-rise a3-panel a3-panel--${panelKey}`} style={order(0)}>
                {panels[state.scene]}
            </div>
        </div>
    );
}

interface OperatorScreenProps extends ScreenProps {
    stacked: boolean;
}

/** The back of the flipped widget: the operator console, following the act's scene. */
export default function OperatorScreen({ state, stacked }: OperatorScreenProps) {
    const { t } = useTranslation('site');
    const onDashboard = GROUP_OF[state.scene] !== 'conv';
    const nav: ConsoleNavKey = onDashboard ? 'dashboard' : 'conversations';
    // Stacked shows one panel per beat: the evidence beats sit on 대화 상세, not under a 대화 로그 heading.
    const onDetail = stacked && SELECTED[state.scene] !== undefined;
    const title = onDashboard ? t('home.operator.dashboard') : t(onDetail ? 'home.operator.detail' : 'home.operator.conversations');
    return (
        <ConsoleLikeness active={nav} compact={!stacked} hideSidebar={stacked} title={<span key={title} className="a3-title">{title}</span>} className="a3-console">
            {stacked ? <StackedContent state={state} /> : <DeskContent state={state} />}
        </ConsoleLikeness>
    );
}
