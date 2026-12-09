// The hero's DOM handles and sizes. Read on resize and when fonts settle, never per frame.
import { heroLayout, type Box, type HeroLayout, type HeroSizes, type Segment } from './hero-geometry';
import { offsetWithin } from './reading';

export interface HeroElements {
    view: HTMLElement;
    h1: HTMLElement;
    eyebrow: HTMLElement;
    actions: HTMLElement;
    lines: [HTMLElement, HTMLElement];
    wireIn: HTMLElement;
    wireOut: HTMLElement;
    beadIn: HTMLElement;
    beadOut: HTMLElement;
    bubble: HTMLElement;
    reading: HTMLElement;
    question: HTMLElement;
    roll: HTMLElement;
    name: HTMLElement;
}

export interface HeroMeasure {
    sizes: HeroSizes;
    layout: HeroLayout;
}

const NAMES = [
    'h1', 'eyebrow', 'actions', 'line1', 'line2', 'wireIn', 'wireOut',
    'beadIn', 'beadOut', 'bubble', 'reading', 'question', 'roll', 'name',
] as const;

/** Collects every element the loop writes to; null until the scene has mounted completely. */
export function collectHeroElements(view: HTMLElement): HeroElements | null {
    const found = Object.fromEntries(NAMES.map((n) => [n, view.querySelector<HTMLElement>(`[data-h="${n}"]`)]));
    if (NAMES.some((n) => !found[n])) return null;
    const el = found as Record<(typeof NAMES)[number], HTMLElement>;
    return { ...el, view, lines: [el.line1, el.line2] };
}

function box(el: HTMLElement, view: HTMLElement): Box {
    const { x, y } = offsetWithin(el, view);
    return { x, y, w: el.offsetWidth, h: el.offsetHeight };
}

function sizeWire(el: HTMLElement, s: Segment) {
    el.style.width = `${Math.max(0, Math.hypot(s.x2 - s.x1, s.y2 - s.y1)).toFixed(1)}px`;
}

/** Measures the hero, lays the scene out, and sizes the hairlines. */
export function measureHero(els: HeroElements): HeroMeasure {
    const { view, reading, question } = els;
    const q = offsetWithin(question, reading);
    const sizes: HeroSizes = {
        W: view.clientWidth,
        H: view.clientHeight,
        fontPx: parseFloat(getComputedStyle(els.h1).fontSize) || 80,
        lines: [box(els.lines[0], view), box(els.lines[1], view)],
        bubble: { w: els.bubble.offsetWidth, h: els.bubble.offsetHeight },
        reading: { w: reading.offsetWidth, h: reading.offsetHeight, qx: q.x, qy: q.y + question.offsetHeight / 2 },
        name: { w: els.name.offsetWidth, h: els.name.offsetHeight },
    };
    const layout = heroLayout(sizes);
    sizeWire(els.wireIn, layout.wireIn);
    sizeWire(els.wireOut, layout.wireOut);
    return { sizes, layout };
}
