import { Children, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import './ui.css';

interface RevealProps {
    children: ReactNode;
    className?: string;
    /** Delay between consecutive children, ms. */
    stagger?: number;
    /** Share of the block that must be visible before it reveals. */
    threshold?: number;
}

/**
 * Reveals its children once when the block enters the viewport: each direct child slides up out of a
 * mask while its blur clears from 8 px to 0, one after another. Shown at once under reduced motion.
 */
export default function Reveal({ children, className, stagger = 90, threshold = 0.25 }: RevealProps) {
    const ref = useRef<HTMLDivElement>(null);
    const [isIn, setIsIn] = useState(false);

    useEffect(() => {
        const el = ref.current;
        if (!el || isIn) return undefined;
        const observer = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            setIsIn(true);
            observer.disconnect();
        }, { threshold });
        observer.observe(el);
        return () => observer.disconnect();
    }, [isIn, threshold]);

    return (
        <div ref={ref} className={`ui-reveal${className ? ` ${className}` : ''}`} data-in={isIn}>
            {Children.toArray(children).map((child, i) => (
                <div key={i} className="ui-mask">
                    <div className="ui-reveal__item" style={{ transitionDelay: `${i * stagger}ms` } as CSSProperties}>{child}</div>
                </div>
            ))}
        </div>
    );
}
