import { useId } from 'react';

interface IconProps {
    className?: string;
}

const WAVE_BARS = [
    { x: 3, h: 10 },
    { x: 8.5, h: 16 },
    { x: 14, h: 7 },
    { x: 19.5, h: 13 },
    { x: 25, h: 18 },
] as const;

/** The widget's default "wave" mark (preset blue-indigo), static. */
export function WaveMark({ className }: IconProps) {
    const id = `lk-wave-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
    return (
        <svg className={className} viewBox="0 0 28 28" aria-hidden="true">
            <defs>
                <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#60A5FA" />
                    <stop offset="100%" stopColor="#A78BFA" />
                </linearGradient>
            </defs>
            {WAVE_BARS.map((bar) => (
                <rect
                    key={bar.x}
                    x={bar.x - 1.4}
                    y={14 - bar.h / 2}
                    width={2.8}
                    height={bar.h}
                    rx={1.4}
                    fill={`url(#${id})`}
                />
            ))}
        </svg>
    );
}
