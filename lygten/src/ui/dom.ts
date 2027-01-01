type Kid = Node | string | null | undefined | false;
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...kids: Kid[]): HTMLElementTagNameMap[K] { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter((k): k is Node | string => !!k)); return e; }
/** Drawn with the same pen as the rest: a little uneven. */
const PATHS: Record<string, string> = {
  luk: 'M4.6 5.1C7.7 3.8 10 4 12.1 5.9c2-2 4.5-2.200 7.400-.9l.2 13.200c-2.800-1.300-5.200-1.100-7.500.8-2.200-1.900-4.600-2-7.500-.8zM12.100 6v12.800',
  aa: 'M3 18.200 7.700 6l4.900 12.100M4.900 14h5.900M20.600 11.400v6.800M20.500 14.800c0 2-1.200 3.400-3 3.400s-2.900-1.500-2.900-3.400 1.200-3.400 2.900-3.400 3 1.400 3 3.400z',
  hoer: 'M4 9.700v4.800l3.300.1 4.300 3.700V6L7.300 9.600zM15 9.100c1.400 1.700 1.400 4.200 0 5.900M17.700 6.800c2.700 3 2.700 7.600-.1 10.500',
  stop: 'M7.100 7h9.800l.1 9.900H7z', frem: 'M4.500 12.200c5 .2 9.700.1 14.700-.1M13.700 6.400c1.600 2.300 3.400 4.200 5.700 5.700-2.400 1.400-4.200 3.300-5.600 5.800', tilbage: 'M19.400 12.100c-5 .1-9.700.1-14.700 0M10.300 6.300C8.700 8.600 7 10.500 4.600 12c2.400 1.500 4.200 3.400 5.600 5.900',
  lygte: 'M9 8.400c.1-4.700 6-4.700 6.100 0M7.700 10.200c.3-2.200 8.300-2.200 8.700 0zM8.200 10.300c-.9 2.800-.8 5.600.1 8.300h7.500c.9-2.700 1-5.500.1-8.300M7.500 20.900h9.100l-.5-2.200H8zM12 12.600c1.700 1.900 1.500 3.900 0 4.200-1.600-.2-1.700-2.300 0-4.200z',
  kryds: 'M6.100 6.200c3.800 3.700 7.700 7.700 11.700 11.700M17.800 6.100C14 9.900 10.100 13.900 6.200 17.900',
};
export function icon(name: keyof typeof PATHS | string): SVGSVGElement { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', PATHS[name]!); s.append(p); return s; }
export function button(cls: string, name: string | null, label: string, on: () => void, text = false): HTMLButtonElement { const b = el('button', cls, name ? icon(name) : null, text && el('span', '', label)); b.type = 'button'; if (!text) b.setAttribute('aria-label', label); b.addEventListener('click', (e) => { e.stopPropagation(); on(); }); return b; }
