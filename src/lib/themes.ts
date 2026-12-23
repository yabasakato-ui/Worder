import type { ThemeId } from '../shared/types.ts';

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  description: string;
  isLight: boolean;
  unlockLevel: number;
  isRainbow?: boolean;
  vars: {
    bg: string;
    surface: string;
    surface2: string;
    border: string;
    borderSubtle: string;
    text: string;
    muted: string;
    accent: string;
    accentBright: string;
    accentFg: string;
    danger: string;
    warning: string;
  };
}

export const THEMES: ThemeDefinition[] = [
  {
    id: 'classic-neon',
    name: 'Classic Neon Green',
    description: 'Signature obsidian canvas with crisp emerald neon accents.',
    isLight: false,
    unlockLevel: 1,
    vars: {
      bg: '#070A08',
      surface: '#0F1511',
      surface2: '#162019',
      border: 'rgba(74, 222, 128, 0.28)',
      borderSubtle: 'rgba(255, 255, 255, 0.08)',
      text: '#F2F7F3',
      muted: '#94A69A',
      accent: '#22C55E',
      accentBright: '#4ADE80',
      accentFg: '#05210F',
      danger: '#F87171',
      warning: '#FBBF24',
    },
  },
  {
    id: 'cyber-purple',
    name: 'Cyber Purple',
    description: 'Deep charcoal indigo with luminous violet action highlights.',
    isLight: false,
    unlockLevel: 1,
    vars: {
      bg: '#09070F',
      surface: '#120E1D',
      surface2: '#1B152A',
      border: 'rgba(192, 132, 252, 0.28)',
      borderSubtle: 'rgba(255, 255, 255, 0.08)',
      text: '#F5F2FB',
      muted: '#A39AB8',
      accent: '#A855F7',
      accentBright: '#C084FC',
      accentFg: '#160726',
      danger: '#FB7185',
      warning: '#FBBF24',
    },
  },
  {
    id: 'ocean-blue',
    name: 'Ocean Blue',
    description: 'Abyssal navy canvas balanced with crisp azure highlights.',
    isLight: false,
    unlockLevel: 1,
    vars: {
      bg: '#060C14',
      surface: '#0C1624',
      surface2: '#132236',
      border: 'rgba(56, 189, 248, 0.28)',
      borderSubtle: 'rgba(255, 255, 255, 0.08)',
      text: '#F0F6FC',
      muted: '#90A7BE',
      accent: '#0EA5E9',
      accentBright: '#38BDF8',
      accentFg: '#041E2E',
      danger: '#F87171',
      warning: '#FBBF24',
    },
  },
  {
    id: 'sunset-orange',
    name: 'Sunset Orange',
    description: 'Warm dark charcoal paired with bold amber-orange energy.',
    isLight: false,
    unlockLevel: 1,
    vars: {
      bg: '#0D0907',
      surface: '#18120E',
      surface2: '#231A14',
      border: 'rgba(251, 146, 60, 0.28)',
      borderSubtle: 'rgba(255, 255, 255, 0.08)',
      text: '#FAF4EF',
      muted: '#B29F92',
      accent: '#F97316',
      accentBright: '#FB923C',
      accentFg: '#220E02',
      danger: '#F87171',
      warning: '#FDE047',
    },
  },
  {
    id: 'rose-pink',
    name: 'Rose Pink',
    description: 'Matte onyx ground accented with sharp rose highlights.',
    isLight: false,
    unlockLevel: 1,
    vars: {
      bg: '#0C070A',
      surface: '#170E14',
      surface2: '#22151E',
      border: 'rgba(244, 114, 182, 0.28)',
      borderSubtle: 'rgba(255, 255, 255, 0.08)',
      text: '#FAF2F6',
      muted: '#B099A6',
      accent: '#EC4899',
      accentBright: '#F472B6',
      accentFg: '#240515',
      danger: '#FB7185',
      warning: '#FBBF24',
    },
  },
  {
    id: 'arctic-white',
    name: 'Arctic White',
    description: 'Crisp high-contrast daylight canvas with clean cobalt accents.',
    isLight: true,
    unlockLevel: 1,
    vars: {
      bg: '#F4F7FA',
      surface: '#FFFFFF',
      surface2: '#E9EEF4',
      border: 'rgba(29, 78, 216, 0.25)',
      borderSubtle: 'rgba(15, 23, 42, 0.11)',
      text: '#0F172A',
      muted: '#52627A',
      accent: '#1D4ED8',
      accentBright: '#1E40AF',
      accentFg: '#FFFFFF',
      danger: '#DC2626',
      warning: '#B45309',
    },
  },
  {
    id: 'midnight-black',
    name: 'Midnight Black',
    description: 'Ultra-minimal pure dark studio surface with silver-ice focus.',
    isLight: false,
    unlockLevel: 1,
    vars: {
      bg: '#040405',
      surface: '#0C0C0F',
      surface2: '#16161B',
      border: 'rgba(226, 232, 240, 0.28)',
      borderSubtle: 'rgba(255, 255, 255, 0.09)',
      text: '#F8FAFC',
      muted: '#9CA3AF',
      accent: '#E2E8F0',
      accentBright: '#FFFFFF',
      accentFg: '#09090B',
      danger: '#F87171',
      warning: '#FBBF24',
    },
  },
  {
    id: 'emerald-forest',
    name: 'Emerald Forest',
    description: 'Rich pine depth with calm jade and mint typography.',
    isLight: false,
    unlockLevel: 1,
    vars: {
      bg: '#050E0B',
      surface: '#0B1A14',
      surface2: '#11261D',
      border: 'rgba(52, 211, 153, 0.26)',
      borderSubtle: 'rgba(255, 255, 255, 0.08)',
      text: '#EFFAF5',
      muted: '#8DAFA1',
      accent: '#10B981',
      accentBright: '#34D399',
      accentFg: '#032016',
      danger: '#F87171',
      warning: '#FBBF24',
    },
  },
  {
    id: 'golden-royal',
    name: 'Golden Royal',
    description: 'Deep obsidian paired with brushed championship gold.',
    isLight: false,
    unlockLevel: 1,
    vars: {
      bg: '#090806',
      surface: '#14110C',
      surface2: '#1F1B12',
      border: 'rgba(250, 204, 21, 0.28)',
      borderSubtle: 'rgba(255, 255, 255, 0.08)',
      text: '#FAF7F0',
      muted: '#B0A68F',
      accent: '#EAB308',
      accentBright: '#FACC15',
      accentFg: '#1F1701',
      danger: '#F87171',
      warning: '#FB923C',
    },
  },
  {
    id: 'cyber-rainbow',
    name: 'Cyber Rainbow',
    description: 'Balanced dark arena with prismatic header and tile spectrum.',
    isLight: false,
    unlockLevel: 1,
    isRainbow: true,
    vars: {
      bg: '#07080D',
      surface: '#10121B',
      surface2: '#181C29',
      border: 'rgba(56, 189, 248, 0.32)',
      borderSubtle: 'rgba(255, 255, 255, 0.09)',
      text: '#F5F7FC',
      muted: '#9AA3B8',
      accent: '#38BDF8',
      accentBright: '#4ADE80',
      accentFg: '#06131D',
      danger: '#FB7185',
      warning: '#FBBF24',
    },
  },
];

export function getTheme(id: ThemeId): ThemeDefinition {
  return THEMES.find((t) => t.id === id) || THEMES[0];
}

export function applyThemeToDom(themeId: ThemeId) {
  const theme = getTheme(themeId);
  const root = document.documentElement;
  if (theme.isLight) {
    root.classList.remove('dark');
  } else {
    root.classList.add('dark');
  }
  root.style.setProperty('--ws-bg', theme.vars.bg);
  root.style.setProperty('--ws-surface', theme.vars.surface);
  root.style.setProperty('--ws-surface-2', theme.vars.surface2);
  root.style.setProperty('--ws-border', theme.vars.border);
  root.style.setProperty('--ws-border-subtle', theme.vars.borderSubtle);
  root.style.setProperty('--ws-text', theme.vars.text);
  root.style.setProperty('--ws-muted', theme.vars.muted);
  root.style.setProperty('--ws-accent', theme.vars.accent);
  root.style.setProperty('--ws-accent-bright', theme.vars.accentBright);
  root.style.setProperty('--ws-accent-fg', theme.vars.accentFg);
  root.style.setProperty('--ws-danger', theme.vars.danger);
  root.style.setProperty('--ws-warning', theme.vars.warning);
}

export const GENERATED_ASSETS = {
  heroBanner: `${import.meta.env.BASE_URL}src/assets/images/word_switch_hero_banner_1798016446372.jpg`,
  tournamentBanner: `${import.meta.env.BASE_URL}src/assets/images/tournament_trophy_banner_1798016448332.jpg`,
  avatarFox: `${import.meta.env.BASE_URL}src/assets/images/avatar_emerald_fox_1798016445346.jpg`,
  avatarOwl: `${import.meta.env.BASE_URL}src/assets/images/avatar_owl_scholar_1798016445920.jpg`,
  avatarFalcon: `${import.meta.env.BASE_URL}src/assets/images/avatar_falcon_ace_1798016446698.jpg`,
};

export interface AvatarOption {
  id: string;
  label: string;
  image?: string;
  bg?: string;
  text?: string;
  initials?: string;
}

export const AVATAR_OPTIONS: AvatarOption[] = [
  { id: 'emerald-fox', label: 'Emerald Fox', image: GENERATED_ASSETS.avatarFox },
  { id: 'owl-scholar', label: 'Owl Scholar', image: GENERATED_ASSETS.avatarOwl },
  { id: 'falcon-ace', label: 'Falcon Ace', image: GENERATED_ASSETS.avatarFalcon },
  { id: 'obsidian-w', label: 'Obsidian W', bg: '#132018', text: '#4ADE80', initials: 'WS' },
  { id: 'amber-crown', label: 'Royal Gold', bg: '#211B09', text: '#FACC15', initials: 'GR' },
  { id: 'azure-wave', label: 'Ocean Crest', bg: '#0B1E30', text: '#38BDF8', initials: 'OB' },
  { id: 'violet-spark', label: 'Cyber Crest', bg: '#1B112B', text: '#C084FC', initials: 'CP' },
  { id: 'rose-mark', label: 'Rose Mark', bg: '#260F1C', text: '#F472B6', initials: 'RP' },
];

export function getAvatarOption(avatarId: string): AvatarOption {
  return AVATAR_OPTIONS.find((a) => a.id === avatarId) || AVATAR_OPTIONS[0];
}
