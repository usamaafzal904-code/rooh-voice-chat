import { useColorScheme } from 'react-native';

// Rooh Voice Chat uses one dark, gold-accented theme (like the reference app).
const palette = {
  light: {
    primary: '#F2C14E',
    onPrimary: '#1A1206',
    background: '#0B0910',
    card: '#17131F',
    cardAlt: '#211B2C',
    text: '#F6F1E4',
    muted: '#9C93AC',
    border: '#2C2438',
    danger: '#FF5D5D',
    success: '#4ADE80',
    accent: '#A855F7',
  },
  dark: {
    primary: '#F2C14E',
    onPrimary: '#1A1206',
    background: '#0B0910',
    card: '#17131F',
    cardAlt: '#211B2C',
    text: '#F6F1E4',
    muted: '#9C93AC',
    border: '#2C2438',
    danger: '#FF5D5D',
    success: '#4ADE80',
    accent: '#A855F7',
  },
};

export type Colors = typeof palette.light;

export function useColors(): Colors {
  return useColorScheme() === 'light' ? palette.light : palette.dark;
}

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };
export const radius = { sm: 10, md: 14, lg: 20, pill: 999 };
