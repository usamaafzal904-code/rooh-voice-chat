import { useColorScheme } from 'react-native';

const palette = {
  light: {
    primary: '#FF4D94',
    primarySoft: '#FFE4EF',
    onPrimary: '#FFFFFF',
    background: '#FFF7FA',
    card: '#FFFFFF',
    text: '#2B1B24',
    muted: '#8A6B78',
    border: '#F6DCE7',
    danger: '#D93F3F',
    gold: '#C9A227',
    success: '#1F9D6B',
  },
  dark: {
    primary: '#FF7AB0',
    primarySoft: '#3A1F2C',
    onPrimary: '#1A0E14',
    background: '#140D11',
    card: '#1F151B',
    text: '#FBEDF3',
    muted: '#B79AA7',
    border: '#33222C',
    danger: '#FF6B6B',
    gold: '#E8C766',
    success: '#4ED9A4',
  },
};

export type Colors = typeof palette.light;

export function useColors(): Colors {
  return useColorScheme() === 'dark' ? palette.dark : palette.light;
}

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };
export const radius = { sm: 10, md: 14, lg: 20, pill: 999 };
