// The act-2 conversation as a pure function of scroll progress p (0..1 through the pinned section).
// Every bubble, typing state and streamed word is derived from p alone, so scrubbing back un-plays it.

import { CONVERSATION, NOT_FOUND_ANSWER, WIDGET_CHIPS, type WidgetLang } from '../data/store';
import type { WidgetMessage } from '../ui/WidgetLikeness';
import { range } from '../ui/math';

/** Where each copy beat starts. Beat 4 (index 3) is the interactive colour and language beat. */
export const BEAT_STARTS = [0, 0.26, 0.51, 0.74] as const;
/** The launcher grows into the window over this window of p. */
export const OPEN_WINDOW = [0.04, 0.13] as const;

const CHIP_AT = [0.14, 0.165, 0.19] as const;
const TAP_AT = 0.215;
const ASK1_AT = 0.24;
const TYPING1 = [0.28, 0.31] as const;
const STREAM1 = [0.31, 0.46] as const;
const FOLLOW_AT = 0.47;
const ASK2_AT = 0.55;
const TYPING2 = [0.575, 0.6] as const;
const STREAM2 = [0.6, 0.66] as const;
const END_CHIPS_AT = 0.77;

const [TURN1, TURN2] = CONVERSATION;

/** Character offsets after each word, so the stream advances a word at a time (one render per word, not per frame). */
function wordEnds(text: string): readonly number[] {
    const ends = [...text.matchAll(/\S+/g)].map((m) => (m.index ?? 0) + m[0].length);
    return ends.length > 0 ? ends : [text.length];
}

const ENDS1 = wordEnds(TURN1.answer);
const ENDS2 = wordEnds(TURN2.answer);

function streamed(ends: readonly number[], t: number): number {
    const words = Math.ceil(t * ends.length);
    return words <= 0 ? 0 : ends[Math.min(words, ends.length) - 1];
}

/** The discrete state of the conversation. Small and flat, so `frameKey` can tell when it changed. */
export interface Frame {
    beat: number;
    /** Opening chips shown so far (0..3) before the first question. */
    chips: number;
    tapped: boolean;
    asked1: boolean;
    /** Characters of answer 1 shown; -1 while it has not started. */
    shown1: number;
    asked2: boolean;
    shown2: number;
    typing: boolean;
    followUps: boolean;
    endChips: boolean;
}

const inWindow = (p: number, [start, end]: readonly [number, number]) => p >= start && p < end;

export function frameAt(p: number): Frame {
    const asked1 = p >= ASK1_AT;
    const asked2 = p >= ASK2_AT;
    return {
        beat: Math.max(0, BEAT_STARTS.filter((start) => p >= start).length - 1),
        chips: asked1 ? 0 : CHIP_AT.filter((at) => p >= at).length,
        tapped: p >= TAP_AT && !asked1,
        asked1,
        shown1: p >= STREAM1[0] ? streamed(ENDS1, range(p, STREAM1[0], STREAM1[1])) : -1,
        asked2,
        shown2: p >= STREAM2[0] ? streamed(ENDS2, range(p, STREAM2[0], STREAM2[1])) : -1,
        typing: inWindow(p, TYPING1) || inWindow(p, TYPING2),
        followUps: p >= FOLLOW_AT && !asked2,
        endChips: p >= END_CHIPS_AT,
    };
}

export const frameKey = (frame: Frame): string => Object.values(frame).join('|');

export interface WidgetScene {
    messages: readonly WidgetMessage[];
    chips?: readonly string[];
    activeChip?: number;
    followUps?: readonly string[];
    typing: boolean;
}

/** Props for WidgetLikeness. Questions and answers stay Korean; only the opening chips follow the chosen language. */
export function widgetScene(frame: Frame, lang: WidgetLang): WidgetScene {
    const messages: WidgetMessage[] = [];
    if (frame.asked1) messages.push({ role: 'user', text: TURN1.question });
    if (frame.shown1 >= 0) messages.push({ role: 'bot', text: TURN1.answer, shown: frame.shown1 });
    if (frame.asked2) messages.push({ role: 'user', text: TURN2.question });
    if (frame.shown2 >= 0) messages.push({ role: 'bot', text: NOT_FOUND_ANSWER, shown: frame.shown2 });
    const chipCount = frame.endChips ? WIDGET_CHIPS[lang].length : frame.chips;
    return {
        messages,
        chips: chipCount > 0 ? WIDGET_CHIPS[lang].slice(0, chipCount) : undefined,
        activeChip: frame.tapped ? 0 : undefined,
        followUps: frame.followUps ? TURN1.followUps : undefined,
        typing: frame.typing,
    };
}
