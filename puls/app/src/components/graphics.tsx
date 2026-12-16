import type { ReactNode } from 'react';
import type { Cat } from '../data/markets';
import type { Market } from '../state/store';

/*
 * Drawn artwork only: a pictogram per market on a category tint, real flags where a
 * country is the subject, flat badges and the flat PULS mark. No generated imagery.
 */

const TINT: Record<Cat, string> = {
  Medier: '#26306a',
  Politik: '#4a2b20',
  Verden: '#163f3b',
  Kultur: '#40254a',
  'Tech og AI': '#2a3443',
  Samfund: '#38361f',
};

const G: Record<string, ReactNode> = {
  speech: <><path d="M5 5.5h14A1.5 1.5 0 0 1 20.5 7v8.5A1.5 1.5 0 0 1 19 17h-7.5L7 20.5V17H5a1.5 1.5 0 0 1-1.5-1.5V7A1.5 1.5 0 0 1 5 5.5z" /><path d="M8.5 9l2.2 2.2-2.2 2.2M12.5 9l2.2 2.2-2.2 2.2" /></>,
  snow: <><path d="M12 2.5v19M3.8 7.25l16.4 9.5M3.8 16.75l16.4-9.5" /><path d="M9.5 4.2L12 6.5l2.5-2.3M9.5 19.8L12 17.5l2.5 2.3M4.6 10.6l3.3-.9-.8-3.3M19.4 13.4l-3.3.9.8 3.3M4.6 13.4l3.3.9-.8 3.3M19.4 10.6l-3.3-.9.8-3.3" /></>,
  crown: <><path d="M4 17.5L3 7.5l5 4 4-6.5 4 6.5 5-4-1 10z" /><path d="M4.5 20.5h15" /></>,
  columns: <><path d="M3 9L12 4l9 5z" /><path d="M5.5 10v7M10 10v7M14 10v7M18.5 10v7M3 20.5h18M4 17.5h16" /></>,
  door: <><path d="M13 3.5H5.5v17H13" /><path d="M10 12h10.5M17 8.5l3.5 3.5-3.5 3.5" /></>,
  mic: <><rect x="9" y="2.5" width="6" height="11.5" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5v3.5M8.5 21h7" /></>,
  note: <><path d="M9 18V5.5l11-2.5v12.5" /><circle cx="6.5" cy="18" r="2.5" /><circle cx="17.5" cy="15.5" r="2.5" /></>,
  trophy: <><path d="M7.5 3.5h9v5.5a4.5 4.5 0 0 1-9 0z" /><path d="M7.5 5.5H4.5a3 3 0 0 0 3 4.5M16.5 5.5h3a3 3 0 0 1-3 4.5M12 13.5v3.5M8 21h8M9.5 17h5" /></>,
  grid: <><rect x="3.5" y="3.5" width="7" height="7" rx="2" /><rect x="13.5" y="3.5" width="7" height="7" rx="2" /><rect x="3.5" y="13.5" width="7" height="7" rx="2" /><rect x="13.5" y="13.5" width="7" height="7" rx="2" /></>,
  stroller: <><path d="M12.5 11V3.5a7.5 7.5 0 0 1 7.5 7.5z" /><path d="M3.5 11H20a8 8 0 0 1-8 7H11.5a8 8 0 0 1-8-7zM3.5 11L2 6.5" /><circle cx="7.5" cy="20.5" r="1.5" /><circle cx="16.5" cy="20.5" r="1.5" /></>,
  thermo: <><path d="M9.5 13.6V5a2.5 2.5 0 0 1 5 0v8.6a4.5 4.5 0 1 1-5 0z" /><path d="M12 9v7.5M17.5 6h2.5M17.5 9.5h2.5" /></>,
  bolt: <path d="M13.5 2.5L5 13.5h6.5l-1 8 8.5-11h-6.5z" />,
  wind: <><circle cx="12" cy="9.5" r="1.4" /><path d="M12 8.1V2.5M13.2 10.2l4.9 2.8M10.8 10.2l-4.9 2.8M12 11v10.5M9 21.5h6" /></>,
  poll: <path d="M3.5 20.5h17M6.5 17.5v-5M10.5 17.5V6M14.5 17.5v-8.5M18.5 17.5v-3.5" />,
  percent: <><path d="M18.5 5.5l-13 13" /><circle cx="7" cy="7" r="2.5" /><circle cx="17" cy="17" r="2.5" /></>,
};

const GLYPH: Record<string, string> = {
  vejr: 'thermo', el: 'bolt', vind: 'wind', voxmeter: 'poll', inflation: 'percent',
  'hvid-jul': 'snow', 'kongens-tale': 'crown', 'regering-27': 'columns', 'parti-ud': 'door',
  'esc-27': 'mic', 'last-christmas': 'note', lmarena: 'trophy', 'app-store': 'grid',
  'oscar-navn': 'stroller', pigenavn: 'stroller',
};

const FLAG: Record<string, ReactNode> = {
  // Dannebrog: the cross sits towards the hoist
  dk: <><rect width="40" height="40" fill="#c8102e" /><path d="M12 0h5.5v40H12zM0 17.25h40v5.5H0z" fill="#fff" /></>,
  // Erfalasorput: white over red, a disc with the colours swapped
  gl: <><rect width="40" height="20" fill="#fff" /><rect y="20" width="40" height="20" fill="#d00c33" /><path d="M10 20a12 12 0 0 1 24 0z" fill="#d00c33" /><path d="M10 20a12 12 0 0 0 24 0z" fill="#fff" /></>,
  // thirteen stripes, canton over the top seven
  us: <><rect width="40" height="40" fill="#fff" />{Array.from({ length: 7 }, (_, k) => <rect key={k} y={k * 6.154} width="40" height="3.077" fill="#b22234" />)}<rect width="18" height="21.54" fill="#3c3b6e" /></>,
};
const FLAGS: Record<string, string> = { 'esc-dk': 'dk', 'groenland-afst': 'gl', 'dem-2028': 'us' };

export function Thumb({ m, size = 40 }: { m: Market; size?: number }) {
  const flag = FLAGS[m.def.id];
  const glyph = m.def.tale ? 'speech' : GLYPH[m.def.serie ?? m.def.id] ?? 'speech';
  return (
    <svg className="thumb" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <clipPath id={`tc-${m.def.id}-${size}`}><rect width="40" height="40" rx="9" /></clipPath>
      <g clipPath={`url(#tc-${m.def.id}-${size})`}>
        {flag ? (
          <>
            {FLAG[flag]}
            <rect width="40" height="40" rx="9" fill="none" stroke="rgba(0,0,0,.18)" />
          </>
        ) : (
          <>
            <rect width="40" height="40" fill={TINT[m.def.cat]} />
            <g transform="translate(8 8)" fill="none" stroke="#f2f2ee" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{G[glyph]}</g>
          </>
        )}
      </g>
    </svg>
  );
}

const BADGE: Record<string, ReactNode> = {
  tidlig: <path d="M4 16.5l5-5 3.5 3.5L20 7.5M14.5 7.5H20V13" />,
  kalibreret: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="4" /><circle cx="12" cy="12" r=".8" fill="currentColor" /></>,
  medier: G.speech,
};

/** Achievement badge: a flat roundel with a line icon. */
export function Badge({ k, size = 48 }: { k: keyof typeof BADGE; size?: number }) {
  return (
    <svg className="badgeart" width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="24" r="23" className="b-bg" />
      <circle cx="24" cy="24" r="19.5" className="b-ring" />
      <g transform="translate(12 12)" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">{BADGE[k]}</g>
    </svg>
  );
}

/** The flat mark: heartbeat line into the dot, from the master logo's geometry. */
export const MARK_LINE = '233,515.5 331,515.5 382,392 437,592 477,513 540,511';
export function AppIcon({ size = 38 }: { size?: number }) {
  return (
    <svg className="appicon" width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <rect width="100" height="100" rx="23" fill="#0c0c10" />
      <rect x=".5" y=".5" width="99" height="99" rx="22.5" fill="none" stroke="rgba(255,255,255,.12)" />
      <g transform="translate(16.7 29.6) scale(.17) translate(-214 -372)">
        <polyline points={MARK_LINE} fill="none" stroke="#3d5afe" strokeWidth="24" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="568" cy="508" r="36" fill="#ff6a2b" />
      </g>
    </svg>
  );
}
