// Act 5 sample data and scroll timeline. Sentences and counts come from data/voices.ts; the rating
// pulls and the before/after figures are the spec's sample values (stage-2 §4), Korean in every locale.
import { themeByKey, voiceById, type ThemeKey } from '../data/voices';
import { easeInOutCubic, range } from '../ui/math';

export interface UseQuote {
    id: string;
    text: string;
    theme: string;
    count: number;
    /** Signed pull on the mean rating, as shown in 내세울 점. */
    lift: string;
}

const quote = (voiceId: string, theme: ThemeKey, lift: string): UseQuote => {
    const { label, count } = themeByKey(theme);
    return { id: voiceId, text: voiceById(voiceId)?.text ?? '', theme: label, count, lift };
};

export const USE_QUOTES: readonly UseQuote[] = [
    quote('4811115', 'soft', '+0.15'),
    quote('4811292', 'soft', '+0.15'),
    quote('4812463', 'gift', '+0.07'),
];

export const RECORD_STATUSES = ['pending', 'accepted', 'assigned', 'inProgress', 'done'] as const;
export type RecordStatus = (typeof RECORD_STATUSES)[number];

/** 전후 비교 on the record's own hypothesis metric. 214 / 1,284 = 16.7% is the sample's real share. */
export const COMPARE = {
    metric: '‘지속력이 짧아요’ 리뷰 비중',
    before: '16.7%',
    after: '12.4%',
} as const;

/** Sum of eased steps: holds on each integer, rolls through each window. Pure in p, so it scrubs both ways. */
export function stepped(p: number, windows: readonly (readonly [number, number])[]): number {
    return windows.reduce((sum, [start, end]) => sum + easeInOutCubic(range(p, start, end)), 0);
}

/** Scene 1: three sentences, two rolls. */
export const USE_ROLLS = [[0.24, 0.4], [0.58, 0.74]] as const;

/** Scene 2 beats, in pinned progress. */
export const RECORD_TIMELINE = {
    pressAt: 0.1,
    recordAt: 0.17,
    travel: [[0.25, 0.34], [0.4, 0.49], [0.55, 0.64], [0.7, 0.79]],
    compareAt: 0.84,
    closeAt: 0.91,
} as const;

/**
 * One integer per visible state of scene 2, so React re-renders only on a change:
 * 0 추천 개선 · 1 button pressed · 2–6 개선 기록 at status 0–4 · 7 전후 비교 · 8 closing line.
 */
export function recordStep(p: number, travel: number): number {
    const t = RECORD_TIMELINE;
    if (p < t.pressAt) return 0;
    if (p < t.recordAt) return 1;
    const status = Math.round(travel);
    if (status < RECORD_STATUSES.length - 1 || p < t.compareAt) return 2 + status;
    return p < t.closeAt ? 7 : 8;
}
