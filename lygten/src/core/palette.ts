export type RGB = [number, number, number];
export const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as RGB;
export const toHex = (c: RGB) => '#' + c.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('');
/** Two colours mixed, both written as hex. */
export const blend = (a: string, b: string, t: number) => { const p = hex(a), q = hex(b); return toHex([0, 1, 2].map((i) => p[i]! + (q[i]! - p[i]!) * t) as RGB); };

export const INK = '#1B2333', PAPER = '#F4EEDF', CORAL = '#E4472E', LAMP: RGB = [1, 0.80, 0.46];
