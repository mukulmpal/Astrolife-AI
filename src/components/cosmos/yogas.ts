export type ConfidenceTier = 'AA' | 'AA_A' | 'AA_A_B' | 'ALL';

export type YogaId =
  | 'gajakesari'
  | 'budhaditya'
  | 'ruchaka'
  | 'bhadra'
  | 'hamsa'
  | 'malavya'
  | 'shasha'
  | 'viparita_raj'
  | 'kemadruma';

export interface HighlightArc {
  from: string;
  to: string;
  label: string;
}

export interface ResearchStats {
  total: number;
  datasetTotal: number;
  prevalencePct: number;
  topProfessions: {
    name: string;
    count: number;
    lift: number;
  }[];
}

export interface YogaPreset {
  id: YogaId;
  name: string;
  planets: string[];
  requiresExactTime: boolean;
  summary: string;
}

export const YOGA_PRESETS: YogaPreset[] = [
  {
    id: 'gajakesari',
    name: 'Gajakesari',
    planets: ['Jupiter', 'Moon'],
    requiresExactTime: false,
    summary: 'Jupiter in Kendra (1, 4, 7, 10) from Moon',
  },
  {
    id: 'budhaditya',
    name: 'Budhaditya',
    planets: ['Sun', 'Mercury'],
    requiresExactTime: false,
    summary: 'Sun and Mercury conjunction in the same Rashi',
  },
  {
    id: 'ruchaka',
    name: 'Ruchaka',
    planets: ['Mars'],
    requiresExactTime: true,
    summary: 'Mars exalted/own sign in a Kendra house from Lagna',
  },
  {
    id: 'bhadra',
    name: 'Bhadra',
    planets: ['Mercury'],
    requiresExactTime: true,
    summary: 'Mercury exalted/own sign in a Kendra house from Lagna',
  },
  {
    id: 'hamsa',
    name: 'Hamsa',
    planets: ['Jupiter'],
    requiresExactTime: true,
    summary: 'Jupiter exalted/own sign in a Kendra house from Lagna',
  },
  {
    id: 'malavya',
    name: 'Malavya',
    planets: ['Venus'],
    requiresExactTime: true,
    summary: 'Venus exalted/own sign in a Kendra house from Lagna',
  },
  {
    id: 'shasha',
    name: 'Shasha',
    planets: ['Saturn'],
    requiresExactTime: true,
    summary: 'Saturn exalted/own sign in a Kendra house from Lagna',
  },
  {
    id: 'viparita_raj',
    name: 'Viparita Raj',
    planets: ['Lagna', '6th/8th/12th'],
    requiresExactTime: true,
    summary: 'Dusthana lords placed in Dusthana houses',
  },
  {
    id: 'kemadruma',
    name: 'Kemadruma',
    planets: ['Moon'],
    requiresExactTime: false,
    summary: 'No planets in 2nd or 12th from Moon',
  },
];

export const CONFIDENCE_OPTIONS: {
  id: ConfidenceTier;
  label: string;
  hint: string;
}[] = [
  { id: 'AA', label: 'AA Only', hint: 'Highest accuracy (birth certificate)' },
  { id: 'AA_A', label: 'AA + A', hint: 'Recommended for Lagna & Houses' },
  { id: 'AA_A_B', label: 'AA–B', hint: 'Good balance of accuracy & volume' },
  { id: 'ALL', label: 'All 17k', hint: 'Best for Rashi & slow-planet trends' },
];
