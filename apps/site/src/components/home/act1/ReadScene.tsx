import { memo, useEffect, useRef } from 'react';
import { ProductPage } from '../ui/ProductPage';
import { usePinned } from '../ui/usePinned';
import { FactFlyers, ReadCopy } from './ReadCopy';
import { writeRead } from './read-frame';
import { collectReadElements, measureRead, type ReadElements, type ReadMeasure } from './read-measure';
import './act1-read.css';

const HEIGHT_VH = 260;

// Pure product page; memoised so nothing re-renders it (the loop owns its attributes).
const ReadPage = memo(function ReadPage() {
    return <ProductPage />;
});

/** 읽다: the product page rises into place with the section, then a line reads it to the end. */
export default function ReadScene() {
    const sectionRef = useRef<HTMLElement>(null);
    const viewRef = useRef<HTMLDivElement>(null);
    const els = useRef<ReadElements | null>(null);
    const measure = useRef<ReadMeasure | null>(null);
    const attrs = useRef(new Map<Element, string>());

    useEffect(() => {
        const view = viewRef.current;
        if (!view) return undefined;
        const run = () => {
            els.current = els.current ?? collectReadElements(view);
            if (els.current) measure.current = measureRead(els.current);
        };
        run();
        const resize = new ResizeObserver(run);
        resize.observe(view);
        document.fonts?.ready.then(run).catch(() => undefined);
        return () => resize.disconnect();
    }, []);

    usePinned(sectionRef, (p, frame) => {
        if (!els.current || !measure.current) return;
        writeRead({ p, reduced: frame.reduced, els: els.current, m: measure.current, attrs: attrs.current });
    });

    return (
        <section ref={sectionRef} data-chapter="read" data-a1-read="" className="ui-pinned a1r" style={{ height: `${HEIGHT_VH}vh` }}>
            <div ref={viewRef} className="ui-pinned__view a1r-view">
                <div className="a1r-frame" data-a1="frame" aria-hidden="true">
                    <div className="a1-page" data-a1="page">
                        <ReadPage />
                    </div>
                    <div className="a1-line" data-a1="line" />
                </div>
                <ReadCopy />
                <FactFlyers />
            </div>
        </section>
    );
}
