import { useColorScheme } from 'react-native';

import { usePersistentState } from '@/hooks/use-persistent-state';

export type ThemeId = 'saaky' | 'pink' | 'ocean' | 'sunset' | 'mint' | 'midnight';

export type Colors = {
  primary: string;
  primarySoft: string;
  onPrimary: string;
  background: string;
  card: string;
  text: string;
  muted: string;
  border: string;
  danger: string;
  gold: string;
  success: string;
};

const lightBase = {
  onPrimary: '#FFFFFF',
  danger: '#D93F3F',
  gold: '#C9A227',
  success: '#1F9D6B',
};

const darkBase = {
  onPrimary: '#1A0E14',
  danger: '#FF6B6B',
  gold: '#E8C766',
  success: '#4ED9A4',
};

export const THEMES: { id: ThemeId; label: string; emoji: string; light: Colors; dark: Colors }[] = [
  {
    id: 'saaky',
    label: 'Saaky Gold',
    emoji: '\ud83d\udc51',
    light: { ...lightBase, primary: '#8B5CF6', primarySoft: '#3A2154', background: '#1B0F2B', card: '#2A1740', text: '#FFF6E5', muted: '#B9A6C9', border: '#3D2456', gold: '#F5C451' },
    dark: { ...darkBase, primary: '#8B5CF6', primarySoft: '#3A2154', background: '#1B0F2B', card: '#2A1740', text: '#FFF6E5', muted: '#B9A6C9', border: '#3D2456', gold: '#F5C451' },
  },
  {
    id: 'pink',
    label: 'Pink',
    emoji: '🌸',
    light: { ...lightBase, primary: '#FF4D94', primarySoft: '#FFE4EF', background: '#FFF7FA', card: '#FFFFFF', text: '#2B1B24', muted: '#8A6B78', border: '#F6DCE7' },
    dark: { ...darkBase, primary: '#FF7AB0', primarySoft: '#3A1F2C', background: '#140D11', card: '#1F151B', text: '#FBEDF3', muted: '#B79AA7', border: '#33222C' },
  },
  {
    id: 'ocean',
    label: 'Ocean',
    emoji: '🌊',
    light: { ...lightBase, primary: '#1E88E5', primarySoft: '#DCEBFA', background: '#F5FAFF', card: '#FFFFFF', text: '#10202E', muted: '#5C7A91', border: '#D3E4F2' },
    dark: { ...darkBase, primary: '#5AA9F0', primarySoft: '#16304A', background: '#0B1620', card: '#12212E', text: '#E8F3FB', muted: '#8FAEC4', border: '#1E3446' },
  },
  {
    id: 'sunset',
    label: 'Sunset',
    emoji: '🌇',
    light: { ...lightBase, primary: '#F4511E', primarySoft: '#FDE3D8', background: '#FFF8F4', card: '#FFFFFF', text: '#2E1A12', muted: '#8C6A5C', border: '#F6DACD' },
    dark: { ...darkBase, primary: '#FF7A4D', primarySoft: '#3A2118', background: '#150E0A', card: '#211610', text: '#FBEDE6', muted: '#B79A8C', border: '#33231A' },
  },
  {
    id: 'mint',
    label: 'Mint',
    emoji: '🍀',
    light: { ...lightBase, primary: '#12A67A', primarySoft: '#D6F2E8', background: '#F4FCF9', card: '#FFFFFF', text: '#0F2A22', muted: '#5C8578', border: '#CDE9DF' },
    dark: { ...darkBase, primary: '#3FD3A6', primarySoft: '#12332A', background: '#0A1714', card: '#10231E', text: '#E6F7F1', muted: '#8CB3A6', border: '#1C3A32' },
  },
  {
    id: 'midnight',
    label: 'Midnight',
    emoji: '🌙',
    light: { ...lightBase, primary: '#5B5BD6', primarySoft: '#E2E2FA', background: '#F7F7FF', card: '#FFFFFF', text: '#1A1A2E', muted: '#6B6B8A', border: '#DCDCF2' },
    dark: { ...darkBase, primary: '#8B8BF0', primarySoft: '#232347', background: '#0C0C18', card: '#15152A', text: '#ECECFB', muted: '#9A9AB8', border: '#26264A' },
  },
];

export function useColors(): Colors {
  const scheme = useColorScheme();
  const [themeId] = usePersistentState<ThemeId>('theme', 'saaky');
  const theme = THEMES.find((t) => t.id === themeId) ?? THEMES[0];
  return scheme === 'dark' ? theme.dark : theme.light;
}

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };
export const radius = { sm: 10, md: 14, lg: 20, pill: 999 };
