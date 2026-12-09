// One frame of the reading scene: pure positions from progress, written as transform / opacity / attributes.
import { easeInOutCubic, easeOutCubic, lerp, range } from '../ui/math';
import type { ReadElements, ReadMeasure } from './read-measure';
import { readFrame } from './reading';

export const READ_BEAT = {
    copyIn: [0, 0.1],
    read: [0.12, 0.92],
} as const;

export const at = ([a, b]: readonly [number, number], p: number): number => range(p, a, b);

/** Writes an attribute only when its value changes (the loop runs every frame). */
export function setAttr(cache: Map<Element, string>, el: Element, name: string, value: string) {
    const key = `${name}=${value}`;
    if (cache.get(el) === key) return;
    cache.set(el, key);
    el.setAttribute(name, value);
}

export interface ReadFrameInput {
    p: number;
    reduced: boolean;
    els: ReadElements;
    m: ReadMeasure;
    attrs: Map<Element, string>;
}

function writeFlyer(f: ReadFrameInput, i: number, lift: number, pageX: number, pageY: number) {
    const fly = f.els.flyers[i];
    const box = f.m.blocks[i];
    const slot = f.m.rowSlots[i];
    if (!fly || !box || !slot) return;
    const isFlying = !f.reduced && lift > 0 && lift < 1;
    setAttr(f.attrs, fly, 'data-on', String(isFlying));
    if (!isFlying) return;
    const k = easeInOutCubic(lift);
    const sx = pageX + box.x + 10;
    const sy = pageY + box.y + Math.min(box.h / 2, 70);
    const x = lerp(sx, slot.x - 12, k);
    const y = lerp(sy, slot.y, k) - Math.sin(Math.PI * k) * 70;
    const s = 1 + 0.08 * Math.sin(Math.PI * k);
    fly.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) translateY(-50%) scale(${s.toFixed(4)})`;
    fly.style.opacity = (range(lift, 0, 0.1) * (1 - range(lift, 0.88, 1))).toFixed(3);
}

/** The page has already risen into place with the section; the copy settles in, then the line reads the page. */
export function writeRead(f: ReadFrameInput) {
    const { els, m, p, reduced, attrs } = f;
    const L = m.layout;
    const enter = at(READ_BEAT.copyIn, p);
    els.read.style.opacity = enter.toFixed(3);
    els.read.style.transform = reduced ? '' : `translate3d(0, ${(28 * (1 - easeOutCubic(enter))).toFixed(2)}px, 0)`;
    setAttr(attrs, els.read, 'aria-hidden', String(enter < 0.5));

    const t = at(READ_BEAT.read, p);
    const rf = readFrame(t, m.pageH, L.fh, m.blocks);
    els.page.style.transform = `translate3d(0, ${(-rf.scroll).toFixed(2)}px, 0)`;
    const lineOn = range(p, READ_BEAT.read[0] - 0.03, READ_BEAT.read[0]) * (1 - range(rf.lineY, m.pageH - 10, m.pageH + 50));
    els.line.style.opacity = lineOn.toFixed(3);
    els.line.style.transform = `translate3d(0, ${(rf.lineY - rf.scroll).toFixed(2)}px, 0)`;

    rf.blocks.forEach((b, i) => {
        setAttr(attrs, els.blocks[i], 'data-active', String(b.isActive && t > 0 && t < 1));
        const panel = els.ocrPanels[i];
        if (panel) setAttr(attrs, panel, 'data-ocr', b.ocr);
        const row = els.rows[i];
        if (row) setAttr(attrs, row, 'data-lifted', String(b.lift >= 0.9));
        writeFlyer(f, i, b.lift, L.fx, L.fy - rf.scroll);
    });
    const isDone = rf.blocks.every((b) => b.lift >= 1);
    setAttr(attrs, els.status, 'data-state', isDone ? 'done' : t > 0 ? 'reading' : 'idle');
}

/** Scroll to where the reading begins (the hero's "how it works" link). */
export function scrollToReading() {
    const section = document.querySelector<HTMLElement>('[data-a1-read]');
    if (!section) return;
    const top = section.getBoundingClientRect().top + window.scrollY;
    const span = section.offsetHeight - window.innerHeight;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: top + span * (READ_BEAT.read[0] + 0.01), behavior: reduced ? 'auto' : 'smooth' });
}
