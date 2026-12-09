import { useEffect, useState } from 'react';

/** Phone layout below this width (the 900 px breakpoint every act shares). */
export const NARROW_MAX = 899;
const QUERY = `(max-width: ${NARROW_MAX}px)`;

/** True on phone-width viewports; changes state only when the breakpoint is crossed. */
export function useIsNarrow(): boolean {
    const [isNarrow, setIsNarrow] = useState(() => typeof window !== 'undefined' && window.matchMedia(QUERY).matches);
    useEffect(() => {
        const media = window.matchMedia(QUERY);
        const sync = () => setIsNarrow(media.matches);
        sync();
        media.addEventListener('change', sync);
        return () => media.removeEventListener('change', sync);
    }, []);
    return isNarrow;
}
