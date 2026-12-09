import { useLayoutEffect, useState, type RefObject } from 'react';
import { offsetIn } from './offset';

interface HairlinesProps {
    /** The positioned layer that holds both the answers and the evidence cards. */
    layerRef: RefObject<HTMLDivElement | null>;
    /** Index of the selected answer, or null for no lines. */
    answer: number | null;
    /** Changes whenever the evidence cards change, so the lines re-measure and redraw. */
    drawKey: string;
}

interface Line {
    id: string;
    d: string;
    /** Where the line lands on the card. */
    x: number;
    y: number;
}

function measureLines(layer: HTMLElement, answer: number): Line[] {
    const bubble = layer.querySelector<HTMLElement>(`[data-answer="${answer}"] .lk-cd__answer`);
    if (!bubble) return [];
    const from = offsetIn(bubble, layer);
    const x0 = from.x + bubble.offsetWidth;
    const y0 = from.y + bubble.offsetHeight / 2;
    return Array.from(layer.querySelectorAll<HTMLElement>('[data-evidence]'), (card, index) => {
        const to = offsetIn(card, layer);
        const x1 = to.x;
        const y1 = to.y + Math.min(card.offsetHeight / 2, 44);
        const bend = Math.max(24, (x1 - x0) * 0.55);
        return { id: `${index}`, d: `M${x0} ${y0} C${x0 + bend} ${y0}, ${x1 - bend} ${y1}, ${x1} ${y1}`, x: x1, y: y1 };
    });
}

/** Thin indigo lines from the selected answer to each of its evidence cards; drawn in by CSS when they change. */
export default function Hairlines({ layerRef, answer, drawKey }: HairlinesProps) {
    const [lines, setLines] = useState<readonly Line[]>([]);

    useLayoutEffect(() => {
        const layer = layerRef.current;
        if (!layer || answer === null) return undefined;
        const update = () => setLines(measureLines(layer, answer));
        update();
        // Fonts can land after the first layout and move the anchors.
        let live = true;
        void document.fonts?.ready.then(() => live && update());
        return () => {
            live = false;
        };
    }, [layerRef, answer, drawKey]);

    return (
        <svg className="a3-lines" aria-hidden="true">
            {(answer === null ? [] : lines).map((line) => (
                <g key={`${drawKey}-${line.id}`}>
                    <path className="a3-lines__path" d={line.d} pathLength={1} />
                    <circle className="a3-lines__dot" r={3} cx={line.x} cy={line.y} />
                </g>
            ))}
        </svg>
    );
}
