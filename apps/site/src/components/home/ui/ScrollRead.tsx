import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';
import { clamp } from './math';
import './ui.css';

export interface ScrollReadHandle {
    /** Light the statement to progress p (0..1). Call it from an onProgress callback, every frame is fine. */
    setProgress: (p: number) => void;
}

interface ScrollReadProps {
    /** Lines of the statement; each is one block line, lit after the one before it. */
    lines: readonly string[];
    as?: 'p' | 'h2';
    className?: string;
    ref?: Ref<ScrollReadHandle>;
}

/** Opacity of an unlit word: --faint is --on-night at 28 %. */
const FAINT = 0.28;
/** How many words are partly lit at once; the light front is soft. */
const SOFT_WORDS = 2.5;

/**
 * A large statement whose words light from --faint to --on-night as progress goes 0→1. Progress comes
 * through the imperative handle so the parent's rAF never re-renders React; only changed words are written.
 */
export default function ScrollRead({ lines, as: Tag = 'p', className, ref }: ScrollReadProps) {
    const rootRef = useRef<HTMLElement>(null);
    const words = useRef<HTMLElement[]>([]);
    const written = useRef<number[]>([]);
    const progress = useRef(0);

    const apply = (p: number) => {
        progress.current = p;
        const list = words.current;
        const front = clamp(p) * (list.length + SOFT_WORDS);
        list.forEach((word, i) => {
            const alpha = FAINT + (1 - FAINT) * clamp((front - i) / SOFT_WORDS);
            const rounded = Math.round(alpha * 1000) / 1000;
            if (written.current[i] === rounded) return;
            written.current[i] = rounded;
            word.style.opacity = String(rounded);
        });
    };

    useImperativeHandle(ref, () => ({ setProgress: apply }));

    useEffect(() => {
        words.current = [...(rootRef.current?.querySelectorAll<HTMLElement>('[data-word]') ?? [])];
        written.current = [];
        apply(progress.current);
        // apply only touches refs; re-run when the words change.
    }, [lines]);

    return (
        <Tag ref={rootRef as Ref<HTMLParagraphElement & HTMLHeadingElement>} className={`ui-read${className ? ` ${className}` : ''}`}>
            {lines.map((line) => (
                <span key={line} className="ui-read__line">
                    {line.split(' ').map((word, i) => (
                        <span key={i} data-word className="ui-read__word">{word}{' '}</span>
                    ))}
                </span>
            ))}
        </Tag>
    );
}
