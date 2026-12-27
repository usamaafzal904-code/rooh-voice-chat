import { useColorScheme } from 'react-native';

/**
 * Rooh Voice Chat is a dark, gold-accented app (like the reference voice-chat app).
 * Both schemes return the same dark palette so the look never changes with the phone theme.
 */
const palette = {
  light: {
    primary: '#F5C451',
    onPrimary: '#1A1206',
    background: '#0B0910',
    card: '#17131F',
    cardAlt: '#211B2C',
    text: '#F6F1E7',
    muted: '#9C93A8',
    border: '#2C2438',
    danger: '#FF5C6C',
    gold: '#F5C451',
    goldSoft: '#3A2E14',
    pink: '#FF7FB0',
    purple: '#8B5CF6',
    success: '#4ADE80',
  },
  dark: {
    primary: '#F5C451',
    onPrimary: '#1A1206',
    background: '#0B0910',
    card: '#17131F',
    cardAlt: '#211B2C',
    text: '#F6F1E7',
    muted: '#9C93A8',
    border: '#2C2438',
    danger: '#FF5C6C',
    gold: '#F5C451',
    goldSoft: '#3A2E14',
    pink: '#FF7FB0',
    purple: '#8B5CF6',
    success: '#4ADE80',
  },
};

export type Colors = typeof palette.light;

export function useColors(): Colors {
  // The app is dark-only; keep the hook so screens follow the starter's pattern.
  useColorScheme();
  return palette.dark;
}

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };
export const radius = { sm: 10, md: 14, lg: 20, pill: 999 };
