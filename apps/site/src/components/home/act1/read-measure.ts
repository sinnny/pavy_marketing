// The reading scene's DOM handles and the measurements its loop needs. Read on resize only, never per frame.
import type { ReadKey } from '../data/store';
import { readLayout, type ReadLayout } from './read-geometry';
import { offsetWithin, type BlockBox } from './reading';

export interface ReadElements {
    view: HTMLElement;
    frame: HTMLElement;
    page: HTMLElement;
    line: HTMLElement;
    read: HTMLElement;
    status: HTMLElement;
    blocks: HTMLElement[];
    ocrPanels: (HTMLElement | null)[];
    /** Same order as `blocks`. */
    rows: (HTMLElement | null)[];
    flyers: (HTMLElement | null)[];
}

export interface ReadMeasure {
    layout: ReadLayout;
    pageH: number;
    blocks: BlockBox[];
    /** Row value slots in view px (left edge, vertical centre). */
    rowSlots: { x: number; y: number }[];
}

const IMAGE_KEYS: readonly ReadKey[] = ['notes', 'storage'];

/** Lines of the first screen a held frame may end under (never through one). */
const FOLD_SELECTOR = '.lk-p-photo--hero, .lk-p-brand, .lk-p-name, .lk-p-latin, .lk-p-price, .lk-p-rating, .lk-p-opt, .lk-p-buy';
const FOLD_PAD = 10;
/** How much frame height may be given up to end on a clean line instead of cutting one. */
const FOLD_MAX = 140;

/** The frame height, shortened so the held first screen ends just under a line rather than through it. */
function foldHeight(page: HTMLElement, fh: number): number {
    const spans = [...page.querySelectorAll<HTMLElement>(FOLD_SELECTOR)].map((el) => {
        const { y } = offsetWithin(el, page);
        return [y, y + el.offsetHeight] as const;
    });
    const isClear = (y: number) => spans.every(([top, bottom]) => y <= top || y >= bottom);
    // Just under a line: FOLD_PAD below it, or halfway to the next line when they sit closer than that.
    const below = (y: number) => Math.min(...spans.map(([top]) => top).filter((top) => top >= y));
    const folds = spans
        .map(([, bottom]) => bottom + Math.min(FOLD_PAD, (below(bottom) - bottom) / 2))
        .filter((y) => y <= fh && fh - y <= FOLD_MAX && isClear(y));
    return isClear(fh) || folds.length === 0 ? fh : Math.max(...folds);
}

function pick(root: HTMLElement, name: string): HTMLElement | null {
    return root.querySelector<HTMLElement>(`[data-a1="${name}"]`);
}

/** Collects every element the loop writes to; null until the scene has mounted completely. */
export function collectReadElements(view: HTMLElement): ReadElements | null {
    const frame = pick(view, 'frame');
    const page = pick(view, 'page');
    const line = pick(view, 'line');
    const read = pick(view, 'read');
    const status = pick(view, 'status');
    if (!frame || !page || !line || !read || !status) return null;
    const blocks = [...page.querySelectorAll<HTMLElement>('[data-read]')];
    return {
        view,
        frame,
        page,
        line,
        read,
        status,
        blocks,
        ocrPanels: blocks.map((b) => b.querySelector<HTMLElement>('[data-ocr]')),
        rows: blocks.map((b) => view.querySelector<HTMLElement>(`[data-a1-row="${b.dataset.read}"]`)),
        flyers: blocks.map((b) => view.querySelector<HTMLElement>(`[data-a1-fly="${b.dataset.read}"]`)),
    };
}

function setVars(view: HTMLElement, L: ReadLayout) {
    const vars: Record<string, number> = {
        '--a1-fw': L.fw,
        '--a1-fh': L.fh,
        '--a1-fx': L.fx,
        '--a1-fy': L.fy,
        '--a1-copy-l': L.copy.left,
        '--a1-copy-t': L.copy.top,
        '--a1-copy-w': L.copy.width,
        '--a1-copy-h': L.copy.height,
    };
    Object.entries(vars).forEach(([name, value]) => view.style.setProperty(name, `${Math.round(value)}px`));
}

/** Lays the scene out for the current viewport, then measures what the loop reads. */
export function measureRead(els: ReadElements): ReadMeasure {
    const base = readLayout(els.view.clientWidth, els.view.clientHeight);
    setVars(els.view, base);
    const layout = { ...base, fh: foldHeight(els.page, base.fh) };
    setVars(els.view, layout);
    const blocks = els.blocks.map((el) => {
        const { x, y } = offsetWithin(el, els.page);
        const key = el.dataset.read as ReadKey;
        return { key, x, y, w: el.offsetWidth, h: el.offsetHeight, isImage: IMAGE_KEYS.includes(key) };
    });
    const rowSlots = els.rows.map((row) => {
        if (!row) return { x: 0, y: 0 };
        const slot = row.querySelector<HTMLElement>('[data-a1-value]') ?? row;
        const { x, y } = offsetWithin(slot, els.view);
        return { x, y: y + slot.offsetHeight / 2 };
    });
    return { layout, pageH: els.page.offsetHeight, blocks, rowSlots };
}
