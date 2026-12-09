import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import type { PearlState } from '../ui/PearlCanvas';
import { createFieldEngine, type FieldEngine } from './field-engine';
import type { ThemeKey } from '../data/voices';

interface UseVoiceFieldOptions {
    rootRef: RefObject<HTMLDivElement | null>;
    sectionRef: RefObject<HTMLElement | null> | null;
    pearlRef: RefObject<PearlState>;
    fixedProgress: number | null;
    reduced: boolean;
    onBeat: (beat: number) => void;
}

export type VoiceFieldApi = Omit<FieldEngine, 'destroy'>;

/** Mounts the field engine on the stage viewport and returns a stable imperative API. */
export function useVoiceField({ rootRef, sectionRef, pearlRef, fixedProgress, reduced, onBeat }: UseVoiceFieldOptions): VoiceFieldApi {
    const engineRef = useRef<FieldEngine | null>(null);
    const beatRef = useRef(onBeat);
    useLayoutEffect(() => {
        beatRef.current = onBeat;
    });

    useEffect(() => {
        const root = rootRef.current;
        if (!root) return undefined;
        const engine = createFieldEngine({
            root,
            section: sectionRef?.current ?? null,
            pearl: pearlRef,
            fixedProgress,
            reduced,
            onBeat: (beat) => beatRef.current(beat),
        });
        engineRef.current = engine;
        return () => {
            engine.destroy();
            engineRef.current = null;
        };
    }, [rootRef, sectionRef, pearlRef, fixedProgress, reduced]);

    return useMemo<VoiceFieldApi>(() => ({
        setActiveTheme: (key: ThemeKey | null) => engineRef.current?.setActiveTheme(key),
    }), []);
}
