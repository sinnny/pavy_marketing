/** Offset of `el` inside `layer` in layout px (ignores transforms, so cards still sliding in measure where they land). */
export function offsetIn(el: HTMLElement, layer: HTMLElement): { x: number; y: number } {
    let x = 0;
    let y = 0;
    let node: HTMLElement | null = el;
    while (node && node !== layer) {
        x += node.offsetLeft;
        y += node.offsetTop;
        node = node.offsetParent as HTMLElement | null;
    }
    return { x, y };
}
