// The reading scene's maths: where the reading line is, how far the page has scrolled, and how far
// each fact has lifted out. Pure functions over measurements taken on resize.
import type { ReadKey } from '../data/store';
import { clamp, range } from '../ui/math';
import type { OcrState } from '../ui/likeness-panels';

/** A `data-read` block's box inside the product page, local px. */
export interface BlockBox {
    key: ReadKey;
    x: number;
    y: number;
    w: number;
    h: number;
    isImage: boolean;
}

export interface BlockFrame {
    isActive: boolean;
    ocr: OcrState;
    /** Lift progress 0..1 of this block's fact. */
    lift: number;
}

export interface ReadFrame {
    /** Reading line position in page px. */
    lineY: number;
    /** Page scroll inside the frame, px. */
    scroll: number;
    blocks: BlockFrame[];
}

/** Share of the frame height the line travels to before the page starts to scroll under it. */
const LINE_HOLD = 0.46;
const OCR_DONE = 0.86;
const LIFT_FROM_TEXT = 0.5;
const LIFT_FROM_IMAGE = 0.92;
const ACTIVE_TAIL = 40;

function blockFrame(box: BlockBox, lineY: number, liftLen: number): BlockFrame {
    const ocrEnd = box.y + box.h * OCR_DONE;
    const ocr: OcrState = !box.isImage || lineY < box.y + 6 ? 'idle' : lineY < ocrEnd ? 'scan' : 'read';
    const from = box.y + box.h * (box.isImage ? LIFT_FROM_IMAGE : LIFT_FROM_TEXT);
    return {
        isActive: lineY >= box.y - 4 && lineY <= box.y + box.h + ACTIVE_TAIL,
        ocr,
        lift: range(lineY, from, from + liftLen),
    };
}

/** `t` is reading progress 0..1; the line runs past the page's end so the last fact can land. */
export function readFrame(t: number, pageH: number, frameH: number, blocks: readonly BlockBox[]): ReadFrame {
    const liftLen = Math.max(140, frameH * 0.26);
    const lineY = t * (pageH + liftLen * 0.9);
    const scroll = clamp(lineY - frameH * LINE_HOLD, 0, Math.max(0, pageH - frameH));
    return { lineY, scroll, blocks: blocks.map((box) => blockFrame(box, lineY, liftLen)) };
}

/** Offset of `el` from `ancestor` through the offsetParent chain (ignores transforms, by design). */
export function offsetWithin(el: HTMLElement, ancestor: HTMLElement): { x: number; y: number } {
    let x = 0;
    let y = 0;
    let node: HTMLElement | null = el;
    while (node && node !== ancestor) {
        x += node.offsetLeft;
        y += node.offsetTop;
        node = node.offsetParent as HTMLElement | null;
    }
    return { x, y };
}
