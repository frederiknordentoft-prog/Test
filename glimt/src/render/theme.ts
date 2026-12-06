// One palette per world. Values are linear-ish RGB in 0..1 (the composite pass tonemaps).
export interface Theme {
  name: string;
  bgTop: number[];
  bgBot: number[];
  far: number[]; // distant rock silhouettes
  fog: number[];
  ambient: number[]; // light on terrain with no glimt nearby
  rim: number[]; // light on top surfaces (moss, frost, ash)
  earthA: number[]; // dark
  earthB: number[]; // mid
  earthC: number[]; // light bands / pebbles
  vein: number[]; // emissive veins in the rock
  veinAmt: number;
  steelA: number[];
  steelB: number[];
  steelEdge: number[];
  brick: number[];
  portal: number[];
  portalRim: number[];
  entrance: number[];
  lamp: number[][]; // lamp colours by index
  grade: number[]; // colour grade multiplier
  mote: number[];
  /** Mine timber (posts and cap beams) in the background parallax, in this colour. Absent: none. */
  timber?: number[];
  /** Draw lamps as hanging lanterns instead of crystal clusters. */
  lantern?: boolean;
  /** Level-select card gradient (top, bottom). Absent: derived from bgBot and bgTop. */
  card?: number[][];
}

const hex = (h: string): number[] => {
  const n = parseInt(h.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

export const THEMES: Theme[] = [
  {
    name: 'Grotten',
    bgTop: hex('#06141c'),
    bgBot: hex('#0d2a33'),
    far: hex('#123a44'),
    fog: hex('#1d5560'),
    ambient: [0.42, 0.5, 0.52],
    rim: hex('#58e0c0'),
    earthA: hex('#2b1c16'),
    earthB: hex('#5c3e2c'),
    earthC: hex('#9a7150'),
    vein: hex('#5ff2d2'),
    veinAmt: 0.25,
    steelA: hex('#141b26'),
    steelB: hex('#2c3b52'),
    steelEdge: hex('#86b6e8'),
    brick: hex('#ffc46b'),
    portal: hex('#fff1c2'),
    portalRim: hex('#4fe3c8'),
    entrance: hex('#b7a8ff'),
    lamp: [hex('#ffd27a'), hex('#5ff2d2'), hex('#c58bff'), hex('#ff8a3d')],
    grade: [1.0, 1.0, 1.02],
    mote: hex('#9ff5e0'),
  },
  {
    name: 'Krystalhallerne',
    bgTop: hex('#0b0820'),
    bgBot: hex('#1c1240'),
    far: hex('#2a1e5c'),
    fog: hex('#3d2c80'),
    ambient: [0.46, 0.44, 0.58],
    rim: hex('#8fe8ff'),
    earthA: hex('#1d1833'),
    earthB: hex('#3f3566'),
    earthC: hex('#7466a6'),
    vein: hex('#ff7ae0'),
    veinAmt: 0.85,
    steelA: hex('#0f1424'),
    steelB: hex('#283a63'),
    steelEdge: hex('#9fd4ff'),
    brick: hex('#ffd48a'),
    portal: hex('#fff6dc'),
    portalRim: hex('#7af0ff'),
    entrance: hex('#ff9ae8'),
    lamp: [hex('#ffd27a'), hex('#7af0ff'), hex('#ff7ae0'), hex('#a98bff')],
    grade: [1.0, 0.98, 1.05],
    mote: hex('#d7c4ff'),
  },
  {
    name: 'Dybet',
    bgTop: hex('#100605'),
    bgBot: hex('#2a0d08'),
    far: hex('#3a140c'),
    fog: hex('#5a1e0e'),
    ambient: [0.52, 0.4, 0.36],
    rim: hex('#ffb070'),
    earthA: hex('#1a1312'),
    earthB: hex('#3a2a26'),
    earthC: hex('#63473d'),
    vein: hex('#ff6a1f'),
    veinAmt: 1.0,
    steelA: hex('#0e0f14'),
    steelB: hex('#272a36'),
    steelEdge: hex('#ff9a5a'),
    brick: hex('#ffcf7a'),
    portal: hex('#fff0d0'),
    portalRim: hex('#ffd04f'),
    entrance: hex('#ff9e7a'),
    lamp: [hex('#ffd27a'), hex('#ffa64f'), hex('#ff6a1f'), hex('#ff4a2a')],
    grade: [1.05, 0.98, 0.95],
    mote: hex('#ffb38a'),
  },
];
// Guldminen: a warm, lantern-lit gold mine. Deep rust-brown rock shot through with glinting gold veins, lit
// timber sets in the background and lanterns hanging on chains. The rock is kept dark and red-brown, not golden,
// on purpose: the plates are thin and every dig spot sits under a lantern, so golden rock lit there matched the
// cream glimts almost exactly, and a Graver vanished into its own hole. The top-surface rim is dim for the same
// reason (a hole's floor is a top surface). A high ambient keeps unlit rock from going black. The air is a smoky
// slate rather than another warm brown, so the timber reads as wood and the world stays apart from Dybet's reds.
// Bedrock is cold blue-black slate with bright facets, so it never reads as earth. Portals are a cool sky blue.
THEMES.push({
  name: 'Guldminen',
  bgTop: hex('#0a0b0f'),
  bgBot: hex('#171a22'),
  far: hex('#1f222c'),
  fog: hex('#2b2f3c'),
  ambient: [1.0, 0.84, 0.66],
  rim: hex('#5a2a18'),
  earthA: hex('#160905'),
  earthB: hex('#2c1208'),
  earthC: hex('#4a2210'),
  vein: hex('#ffd040'),
  veinAmt: 0.85,
  steelA: hex('#121a26'),
  steelB: hex('#33465e'),
  steelEdge: hex('#9adcff'),
  brick: hex('#ffd48a'),
  portal: hex('#f0fcff'),
  portalRim: hex('#5ccfff'),
  entrance: hex('#c4a8ff'),
  lamp: [hex('#d0a878'), hex('#ffe6c0'), hex('#c87038'), hex('#8fe6ff')],
  grade: [1.02, 1.0, 0.97],
  mote: hex('#ffe08a'),
  timber: hex('#2e1d10'),
  lantern: true,
  card: [hex('#4d3816'), hex('#121419')],
});

// Skill accent colours (HUD and effects), in skill-bar order.
export const SKILL_COLORS = ['#7ee081', '#8fd3ff', '#b8f36b', '#ff7a6b', '#ffc46b', '#ffa25a', '#e79bff', '#ffe08a'];
export const skillRGB = (i: number): number[] => hex(SKILL_COLORS[i]);
