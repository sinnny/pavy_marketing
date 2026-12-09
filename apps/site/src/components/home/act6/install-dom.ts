// Writes an InstallFrame onto the scene's DOM through cached setters: only values that changed touch the DOM,
// and nothing here reads layout.
import type { InstallFrame } from './install-motion';
import { SNIPPET_TOKENS, STEP_CARDS } from './install-data';

export interface InstallNodes {
    fills: readonly HTMLElement[];
    domain: HTMLElement;
    domainField: HTMLElement;
    found: HTMLElement;
    rows: readonly HTMLElement[];
    skels: readonly HTMLElement[];
    indexed: HTMLElement;
    code: HTMLElement;
    tokens: readonly HTMLElement[];
    checkRow: HTMLElement;
    preview: HTMLElement;
    slab: HTMLElement;
    fit: HTMLElement;
}

/** Scene-level values that do not belong to the card: slab turn and fit scale. */
export interface SceneValues {
    slabTurnDeg: number;
    fit: number;
}

const one = (root: HTMLElement, name: string): HTMLElement | null => root.querySelector<HTMLElement>(`[data-a6="${name}"]`);
const all = (root: HTMLElement, name: string): HTMLElement[] => Array.from(root.querySelectorAll<HTMLElement>(`[data-a6="${name}"]`));

/** Looks the nodes up once, after mount; null until the whole card is in the DOM. */
export function queryInstallNodes(root: HTMLElement): InstallNodes | null {
    const single = ['domain', 'domainField', 'found', 'indexed', 'code', 'checkRow', 'preview', 'fit'] as const;
    const found = Object.fromEntries(single.map((name) => [name, one(root, name)]));
    const slab = root.querySelector<HTMLElement>('.ui-slab');
    const tokens = all(root, 'tok');
    const fills = all(root, 'fill');
    if (Object.values(found).some((el) => !el) || !slab || tokens.length !== SNIPPET_TOKENS.length || fills.length !== STEP_CARDS.length) {
        return null;
    }
    return { ...(found as Record<(typeof single)[number], HTMLElement>), slab, tokens, fills, rows: all(root, 'row'), skels: all(root, 'skel') };
}

/** Slices the formatted snippet token by token so the first `chars` characters show. */
function snippetSlices(chars: number): string[] {
    return SNIPPET_TOKENS.reduce<{ left: number; out: string[] }>(
        ({ left, out }, token) => ({ left: left - token.text.length, out: [...out, token.text.slice(0, Math.max(0, left))] }),
        { left: chars, out: [] },
    ).out;
}

const fixed = (v: number): string => v.toFixed(3);

/**
 * A writer with its own cache of the last value per node and property, so a frame that changes nothing
 * costs no DOM writes. One writer per mounted scene.
 */
export function createInstallWriter(domainText: string): (nodes: InstallNodes, frame: InstallFrame, scene: SceneValues) => void {
    const cache = new WeakMap<HTMLElement, Map<string, string>>();
    const put = (el: HTMLElement, key: string, value: string, apply: () => void) => {
        const seen = cache.get(el) ?? new Map<string, string>();
        if (seen.get(key) === value) return;
        seen.set(key, value);
        cache.set(el, seen);
        apply();
    };
    const style = (el: HTMLElement, prop: string, value: string) => put(el, prop, value, () => el.style.setProperty(prop, value));
    const text = (el: HTMLElement, value: string) => put(el, '#text', value, () => {
        el.textContent = value;
    });
    const attr = (el: HTMLElement, name: string, value: string) => put(el, name, value, () => el.setAttribute(name, value));

    return (nodes, frame, scene) => {
        nodes.fills.forEach((el, i) => style(el, 'transform', `scaleY(${fixed(frame.fills[i] ?? 0)})`));
        text(nodes.domain, domainText.slice(0, frame.domainChars));
        attr(nodes.domainField, 'data-filled', String(frame.domainChars > 0));
        style(nodes.found, '--a6-in', fixed(frame.found));
        nodes.rows.forEach((el, i) => {
            style(el, '--a6-in', fixed(frame.rows[i] ?? 0));
            attr(el, 'data-done', String(frame.done[i] ?? false));
        });
        nodes.skels.forEach((el, i) => style(el, '--a6-in', fixed(frame.rows[i] ?? 0)));
        style(nodes.indexed, '--a6-in', fixed(frame.indexed));
        style(nodes.code, '--a6-reveal', fixed(frame.codeReveal));
        style(nodes.code, '--a6-collapse', fixed(frame.collapse));
        style(nodes.code, '--a6-fade', fixed(frame.codeFade));
        snippetSlices(frame.snippetChars).forEach((slice, i) => text(nodes.tokens[i], slice));
        style(nodes.checkRow, '--a6-in', fixed(frame.checkIn));
        attr(nodes.checkRow, 'data-detected', String(frame.detected));
        style(nodes.preview, '--a6-in', fixed(frame.preview));
        attr(nodes.preview, 'data-detected', String(frame.detected));
        style(nodes.slab, '--slab-ry', `${scene.slabTurnDeg.toFixed(2)}deg`);
        style(nodes.fit, '--a6-fit', fixed(scene.fit));
    };
}
