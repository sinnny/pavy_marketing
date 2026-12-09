import type { CSSProperties } from 'react';
import './ui.css';

export interface Beat {
    eyebrow?: string;
    line1: string;
    line2: string;
    body: string;
}

interface BeatCopyProps {
    beats: readonly Beat[];
    /** Index of the visible beat. Change it only when the beat changes, never per frame. */
    active: number;
    className?: string;
}

type BeatState = 'past' | 'active' | 'future';

const stateOf = (index: number, active: number): BeatState => (index < active ? 'past' : index === active ? 'active' : 'future');

const lineStyle = (i: number): CSSProperties => ({ '--i': i } as CSSProperties);

/**
 * Copy for pinned scenes. All beats share one grid cell; when `active` changes the old beat's lines
 * leave upward and the new beat's lines mask-reveal upward (CSS transitions, no per-frame state).
 */
export default function BeatCopy({ beats, active, className }: BeatCopyProps) {
    return (
        <div className={`ui-beats${className ? ` ${className}` : ''}`}>
            {beats.map((beat, index) => {
                const state = stateOf(index, active);
                return (
                    <div key={`${beat.line1}${beat.line2}`} className="ui-beat" data-state={state} aria-hidden={state !== 'active'}>
                        {beat.eyebrow && <p className="t-eyebrow ui-beat__fade" style={lineStyle(0)}>{beat.eyebrow}</p>}
                        <h2 className="t-display ui-beat__title">
                            <span className="ui-mask"><span className="ui-mask__line" style={lineStyle(1)}>{beat.line1}</span></span>
                            <span className="ui-mask"><span className="ui-mask__line" style={lineStyle(2)}>{beat.line2}</span></span>
                        </h2>
                        <p className="t-body ui-beat__fade ui-beat__body" style={lineStyle(3)}>{beat.body}</p>
                    </div>
                );
            })}
        </div>
    );
}
