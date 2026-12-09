import { useCallback, useEffect, useRef, useState } from 'react';

/** How long a copy button reads "복사했어요" before it returns to its label. */
const COPIED_MS = 2000;

/** Old-browser and non-secure-context path: a hidden textarea and execCommand. */
function copyWithSelection(text: string): boolean {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
    document.body.appendChild(area);
    area.select();
    try {
        return document.execCommand('copy');
    } catch {
        return false;
    } finally {
        area.remove();
    }
}

async function copyText(text: string): Promise<boolean> {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch {
        return copyWithSelection(text);
    }
}

/**
 * A real copy action for the page's copy buttons: copies `text` and reports `isCopied` for a moment.
 * When both clipboard paths fail the state stays put, so the text stays visible to select by hand.
 */
export function useCopy(text: string): { isCopied: boolean; copy: () => Promise<void> } {
    const [isCopied, setIsCopied] = useState(false);
    const timer = useRef(0);
    useEffect(() => () => window.clearTimeout(timer.current), []);

    const copy = useCallback(async () => {
        if (!(await copyText(text))) return;
        setIsCopied(true);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setIsCopied(false), COPIED_MS);
    }, [text]);

    return { isCopied, copy };
}
