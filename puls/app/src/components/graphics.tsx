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
  Videnskab: '#1d3247',
  'Krypto og aktier': '#3b2f10',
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
  tv: <><rect x="3" y="5.5" width="18" height="12" rx="2" /><path d="M8.5 21h7M9 2.5l3 3 3-3" /></>,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
  gift: <><rect x="3.5" y="9" width="17" height="11.5" rx="1.5" /><path d="M3 9h18M12 9v11.5M12 9c-1.5-4-5.5-4.5-5.5-2s5.5 2 5.5 2zM12 9c1.5-4 5.5-4.5 5.5-2s-5.5 2-5.5 2z" /></>,
  headphones: <><path d="M4 15v-3a8 8 0 0 1 16 0v3" /><rect x="3" y="14" width="4.5" height="6.5" rx="1.5" /><rect x="16.5" y="14" width="4.5" height="6.5" rx="1.5" /></>,
  play: <><rect x="2.5" y="5" width="19" height="14" rx="4" /><path d="M10 9v6l5-3z" /></>,
  book: <path d="M12 6.5C10 5 7 4.5 3.5 5v13.5c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5c-3.5-.5-6.5 0-8.5 1.5zM12 6.5V20" />,
  swap: <path d="M4 8h14.5M15 4.5L18.5 8 15 11.5M20 16H5.5M9 12.5L5.5 16 9 19.5" />,
  pen: <><path d="M15.5 4.5l4 4L9 19l-5 1 1-5z" /><path d="M13 7l4 4" /></>,
  church: <path d="M12 2.5v4M10 4.5h4M6.5 21v-9L12 7.5l5.5 4.5v9M3.5 21h17M10.5 21v-4a1.5 1.5 0 0 1 3 0v4" />,
  plane: <path d="M12 2.5c-.9 0-1.5.7-1.5 1.6v5.4L3 14v2l7.5-2.5V18l-2 1.5V21l3.5-1 3.5 1v-1.5l-2-1.5v-4.5L21 16v-2l-7.5-4.5V4.1c0-.9-.6-1.6-1.5-1.6z" />,
  ballot: <path d="M4.5 11.5h15v9h-15zM8 11.5v-7h8v7M10 8l1.5 1.5L14.5 6.5" />,
  medal: <><circle cx="12" cy="15" r="5.5" /><path d="M8.6 10.7L5.5 2.5h4l2.5 6M15.4 10.7l3.1-8.2h-4L12 8.5M11 13.5l1-.8v4.8" /></>,
  film: <><rect x="3.5" y="3.5" width="17" height="17" rx="2" /><path d="M7.5 3.5v17M16.5 3.5v17M3.5 8h4M3.5 12h4M3.5 16h4M16.5 8h4M16.5 12h4M16.5 16h4" /></>,
  tent: <path d="M2.5 20.5h19M4 20.5L12 5l8 15.5M12 5l-2-2.5M12 5l2-2.5M9.5 20.5L12 15l2.5 5.5" />,
  chip: <><rect x="6.5" y="6.5" width="11" height="11" rx="2" /><path d="M9.5 3v3.5M14.5 3v3.5M9.5 17.5V21M14.5 17.5V21M3 9.5h3.5M3 14.5h3.5M17.5 9.5H21M17.5 14.5H21M10 10h4v4h-4z" /></>,
  gamepad: <><path d="M7 7.5h10a4.5 4.5 0 0 1 4.4 5.4l-.9 4.4a2 2 0 0 1-3.6.7L15 15.5H9l-1.9 2.5a2 2 0 0 1-3.6-.7l-.9-4.4A4.5 4.5 0 0 1 7 7.5z" /><path d="M8 10v3.5M6.25 11.75h3.5M15.5 11h.01M17.5 12.5h.01" /></>,
  robot: <><rect x="5" y="7.5" width="14" height="11" rx="3" /><path d="M12 7.5V4M9.5 12v1M14.5 12v1M9.5 15.5h5M2.5 11.5v3.5M21.5 11.5v3.5" /><circle cx="12" cy="3.5" r="1" /></>,
  train: <><rect x="5.5" y="3" width="13" height="14" rx="3" /><path d="M5.5 10.5h13M9 14h.01M15 14h.01M8 21l2-4M16 21l-2-4" /></>,
  bridge: <path d="M2 16h20M5 16v4.5M19 16v4.5M7 16V4.5M17 16V4.5M7 4.5c2 5.5 8 5.5 10 0M2 9.5c2 0 4-2 5-5M22 9.5c-2 0-4-2-5-5M10 16v-4M12 16v-3.2M14 16v-4" />,
  ferris: <><circle cx="12" cy="10" r="7" /><circle cx="12" cy="10" r="1.2" /><path d="M12 3v14M5 10h14M7 5l10 10M17 5L7 15M8.5 21.5L12 11l3.5 10.5M7 21.5h10" /></>,
  firework: <><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8" /><circle cx="12" cy="12" r="1.5" /></>,
  cyclone: <path d="M21 6.5C17 3 9 3.5 6 8c-2.5 4 1 8.5 5.5 8 3.5-.5 4.5-4 2.5-5.5S8.5 10 9.5 12.5M3 17.5c4 3.5 12 3 15-1.5" />,
  car: <><path d="M3.5 16.5V12l2-5a2 2 0 0 1 1.9-1.5h9.2a2 2 0 0 1 1.9 1.5l2 5v4.5z" /><path d="M3.5 12h17M6 19v-2.5M18 19v-2.5M7 14.3h.01M17 14.3h.01M12.5 6.8l-1.5 2.5h2.5l-1.5 2.5" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></>,
  moon: <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />,
  rocket: <><path d="M12 2.5c3 2.5 4.5 6 4.5 10L14.5 16h-5l-2-3.5c0-4 1.5-7.5 4.5-10z" /><circle cx="12" cy="9.5" r="1.6" /><path d="M7.5 12.5L4.5 15v3l4-1.5M16.5 12.5l3 2.5v3l-4-1.5M10.5 19l1.5 2.5 1.5-2.5" /></>,
  planet: <><circle cx="12" cy="12" r="6" /><path d="M4.2 14.8C1.5 17 1.2 19 2.4 19.9c1.8 1.4 7.5-.9 12.6-5S22.9 6.6 21.6 5c-.8-1-2.7-.7-5.2.8" /></>,
  cloud: <path d="M7 18.5h10.5a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.6 9.1 4.75 4.75 0 0 0 7 18.5z" />,
  coin: <><circle cx="12" cy="12" r="9" /><path d="M9.5 7.5h4a2.25 2.25 0 0 1 0 4.5h-4zM9.5 12h4.5a2.25 2.25 0 0 1 0 4.5H9.5zM9.5 7.5v9M11 6v1.5M11 16.5V18" /></>,
  trend: <path d="M3.5 20.5h17M5 16l4.5-4.5 3.5 3 6-7M15 7.5h4v4" />,
  euro: <><circle cx="12" cy="12" r="9" /><path d="M15.5 8.2a4.5 4.5 0 1 0 0 7.6M7 10.5h6M7 13.5h6" /></>,
  blocks: <path d="M12 3l7.5 4.25v8.5L12 20l-7.5-4.25v-8.5zM4.5 7.25L12 11.5l7.5-4.25M12 11.5V20" />,
};

const GLYPH: Record<string, string> = {
  vejr: 'thermo', el: 'bolt', vind: 'wind', voxmeter: 'poll', inflation: 'percent', hitlisten: 'note', elbiler: 'car',
  'kongen-groenland': 'crown', 'kongen-ai': 'crown', 'kongen-zelenskyj': 'crown', 'kongen-arktis': 'crown', 'kongen-seere': 'tv',
  'tale-laengst': 'clock', julekalender: 'gift', 'podcast-dr': 'headphones', mrbeast: 'play', 'wiki-groenland': 'book',
  rokade: 'swap', partiskift: 'door', borgerforslag: 'pen', bededag: 'church', maalinger: 'poll',
  'trump-gl': 'plane', 'uk-valg': 'ballot', 'nobel-org': 'medal',
  'mgp-kvinde': 'mic', 'oscar-dk': 'film', 'hitlisten-jul': 'note', roskilde: 'tent', 'netflix-dk': 'tv',
  'lmarena-kina': 'chip', 'lmarena-open': 'chip', steam: 'gamepad', optimus: 'robot',
  dsb: 'train', lufthavn: 'plane', storebaelt: 'bridge', foedsler: 'stroller', femern: 'bridge', tivoli: 'ferris', 'frost-nytaar': 'firework', storm: 'cyclone',
  'varmere-2027': 'sun', havis: 'snow', maane: 'moon', mogensen: 'rocket', exoplaneter: 'planet', 'nobel-dansker': 'medal', co2: 'cloud',
  'btc-eth': 'coin', 'krypto-top': 'coin', 'btc-jan': 'coin', 'novo-maersk': 'trend', 'c25-bedst': 'trend', 'digital-euro': 'euro', halvering: 'blocks', 'dk-bank-krypto': 'columns',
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
  fr: <><rect width="40" height="40" fill="#fff" /><rect width="13.34" height="40" fill="#002654" /><rect x="26.66" width="13.34" height="40" fill="#ce1126" /></>,
  us: <><rect width="40" height="40" fill="#fff" />{Array.from({ length: 7 }, (_, k) => <rect key={k} y={k * 6.154} width="40" height="3.077" fill="#b22234" />)}<rect width="18" height="21.54" fill="#3c3b6e" /></>,
};
const FLAGS: Record<string, string> = { 'esc-dk': 'dk', 'groenland-afst': 'gl', 'dem-2028': 'us', 'fr-valg': 'fr', 'btc-lov': 'us' };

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
