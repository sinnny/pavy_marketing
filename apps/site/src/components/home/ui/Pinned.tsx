import { useRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { usePinned, type PinnedProgress } from './usePinned';
import './ui.css';

interface PinnedProps extends Omit<ComponentPropsWithoutRef<'section'>, 'children' | 'onProgress'> {
    /** Total scroll length of the section in vh (the sticky viewport itself is 100svh of it). */
    heightVh: number;
    onProgress: PinnedProgress;
    className?: string;
    children: ReactNode;
}

/**
 * A section `heightVh` tall with a sticky 100svh viewport inside; `onProgress` gets the smoothed scroll
 * progress through it every frame while it is near the viewport (see usePinned). Other section attributes
 * (`id`, `aria-label`, `data-*`) pass through.
 */
export default function Pinned({ heightVh, onProgress, className, children, style, ...rest }: PinnedProps) {
    const ref = useRef<HTMLElement>(null);
    usePinned(ref, onProgress);
    return (
        <section ref={ref} className={`ui-pinned${className ? ` ${className}` : ''}`} style={{ ...style, height: `${heightVh}vh` }} {...rest}>
            <div className="ui-pinned__view">{children}</div>
        </section>
    );
}
