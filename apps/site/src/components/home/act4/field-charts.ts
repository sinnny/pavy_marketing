// Per-frame writer for the two chart frames (movers and trend). The dots are drawn on the canvas; this
// fades the DOM around them: titles, row labels, the solid bars, values, shading, reference lines, chip.
import { rowSolid } from './field-dots-draw';
import { PHASE } from './stage';
import { range, smoothstep } from '../ui/math';

const ROW_LABEL_STEP = 0.055;

export interface ChartElements {
    movers: HTMLElement | null;
    rows: HTMLElement[];
    bars: HTMLElement[];
    trend: HTMLElement | null;
    trendFrame: HTMLElement[];
    lineLate: HTMLElement[];
    chip: HTMLElement | null;
}

export function queryCharts(root: HTMLElement): ChartElements {
    const all = <T extends Element>(sel: string) => [...root.querySelectorAll<T>(sel)];
    return {
        movers: root.querySelector('[data-movers]'),
        rows: all<HTMLElement>('[data-mv-row]'),
        bars: all<HTMLElement>('[data-mv-solid]'),
        trend: root.querySelector('[data-trend]'),
        trendFrame: all<HTMLElement>('[data-tr-frame]'),
        lineLate: all<HTMLElement>('[data-tr-late]'),
        chip: root.querySelector('[data-tr-chip]'),
    };
}

const written = new WeakMap<Element, string>();

function setStyle(el: HTMLElement, prop: 'opacity', value: number): void {
    const text = value.toFixed(3);
    if (written.get(el) === `${prop}:${text}`) return;
    written.set(el, `${prop}:${text}`);
    el.style[prop] = text;
}

function setLive(el: HTMLElement | null, live: boolean): void {
    if (!el || (el.dataset.live === 'true') === live) return;
    el.dataset.live = String(live);
}

/** Writes the chart chrome for progress p and returns how lit the rising-story chip is (0..1). */
export function writeCharts(els: ChartElements, p: number): number {
    const qm = range(p, PHASE.movers[0], PHASE.movers[1]);
    const trendIn = smoothstep(PHASE.trend[0], PHASE.trend[0] + 0.05, p);
    const moversIn = smoothstep(PHASE.movers[0] + 0.01, PHASE.movers[0] + 0.06, p) * (1 - trendIn);
    if (els.movers) setStyle(els.movers, 'opacity', moversIn);
    setLive(els.movers, moversIn > 0.6 && qm > 0.9);
    els.rows.forEach((row, i) => setStyle(row, 'opacity', smoothstep(i * ROW_LABEL_STEP, i * ROW_LABEL_STEP + 0.2, qm)));
    els.bars.forEach((bar, i) => setStyle(bar, 'opacity', rowSolid(i, p)));

    const frameIn = smoothstep(PHASE.trend[0] + 0.02, PHASE.trend[0] + 0.07, p);
    if (els.trend) setStyle(els.trend, 'opacity', frameIn);
    els.trendFrame.forEach((el) => setStyle(el, 'opacity', frameIn));
    const late = smoothstep(PHASE.line[1] - 0.03, PHASE.line[1] + 0.02, p);
    els.lineLate.forEach((el) => setStyle(el, 'opacity', late));
    const chip = smoothstep(PHASE.chip[0], PHASE.chip[1], p);
    if (els.chip) setStyle(els.chip, 'opacity', chip);
    setLive(els.trend, frameIn > 0.6);
    return chip;
}
