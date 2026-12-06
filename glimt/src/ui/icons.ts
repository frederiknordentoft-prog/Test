// Stroke icons on a 24-unit grid. currentColor carries the skill colour.
const svg = (d: string) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;

export const SKILL_ICONS = [
  // Klatrer: hands going up a wall
  svg('<path d="M19 3v18"/><path d="M12 19V6"/><path d="M8 10l4-4 4 4"/><path d="M15 9h4M15 14h4"/>'),
  // Svæver: a leaf canopy
  svg('<path d="M3 11c1.6-4.4 5-6.6 9-6.6s7.4 2.2 9 6.6c-3-1.5-6-1.5-9 0-3-1.5-6-1.5-9 0z"/><path d="M12 11v6"/><circle cx="12" cy="19.5" r="2"/>'),
  // Springer: an arc over a gap
  svg('<path d="M2 19h6M16 19h6"/><path d="M5 16c1.5-8.5 12.5-8.5 14 0"/><path d="M15.5 14.5l3.5 1.8 1-3.8"/>'),
  // Stopper: arms out
  svg('<circle cx="12" cy="5.5" r="2.5"/><path d="M12 9v6.5M3.5 11.5h17M8.5 21l3.5-5.5 3.5 5.5"/>'),
  // Bygger: stairs of light bricks
  svg('<path d="M3 20h5v-4h5v-4h5V8h3"/><path d="M3 20v-1M8 16v-1M13 12v-1M18 8V7"/>'),
  // Borer: a pick driving forward
  svg('<path d="M3 12h10"/><path d="M12.5 5.5c3.2 2.2 3.2 10.8 0 13"/><path d="M17.5 8.5l3.5 3.5-3.5 3.5"/>'),
  // Skråborer: diagonal down through ground
  svg('<path d="M3 7h6"/><path d="M5 5l12 12"/><path d="M18 9.5V18H9.5"/>'),
  // Graver: straight down
  svg('<path d="M12 3v13"/><path d="M7 11.5l5 5 5-5"/><path d="M4 21h16"/>'),
];

export const ICON = {
  pause: svg('<path d="M9 5v14M15 5v14"/>'),
  play: svg('<path d="M7 4.5v15l12-7.5z"/>'),
  fast: svg('<path d="M4 6l7 6-7 6zM13 6l7 6-7 6z"/>'),
  rewind: svg('<path d="M3.5 12a8.5 8.5 0 1 0 2.5-6"/><path d="M3 4v5h5"/><path d="M12 8v4.5l3 2"/>'),
  restart: svg('<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v5h-5"/>'),
  menu: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  back: svg('<path d="M15 5l-7 7 7 7"/>'),
  lock: svg('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
  unlock: svg('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.7-1.6"/><path d="M12 14.5v2"/>'),
  sound: svg('<path d="M4 9.5h4l5-4v13l-5-4H4z"/><path d="M16.5 9a4.5 4.5 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/>'),
  flag: svg('<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>'),
};

export const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.2l-5.9 3.2 1.3-6.5L2.5 9.4l6.6-.8z"/></svg>';
