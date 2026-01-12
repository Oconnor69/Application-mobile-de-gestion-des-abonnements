/**
 * Thème Glassmorphism - Subz App
 * Design Premium avec Dark Mode uniquement
 */
import type { TextStyle } from 'react-native';

export const COLORS = {
  // Palette Primaire - Dark Premium
  background: {
    primary: '#0B0D1A',
    secondary: '#12152B',
    tertiary: '#1A1F3A',
  },

  // Palette Verre (Glassmorphism Premium)
  glass: {
    light: 'rgba(255, 255, 255, 0.08)',
    medium: 'rgba(255, 255, 255, 0.12)',
    lighter: 'rgba(255, 255, 255, 0.06)',
    dark: 'rgba(0, 0, 0, 0.3)',
    premium: 'rgba(139, 92, 246, 0.1)',
  },

  // Texte avec Nuances
  text: {
    primary: '#FFFFFF',
    secondary: '#E5E7EB',
    tertiary: '#9CA3AF',
    muted: '#6B7280',
  },

  // Marques populaires (couleurs dynamiques)
  brands: {
    netflix: '#e50914',
    spotify: '#1db954',
    apple: '#555555',
    prime: '#146eb4',
    disneyplus: '#113ccf',
    xbox: '#107c10',
    adobe: '#ff0000',
    figma: '#f24e1e',
    notion: '#000000',
    slack: '#e01e5a',
  },

  // Statuts avec Couleurs Vibrantes
  status: {
    success: '#10B981',
    successLight: '#34D399',
    warning: '#F59E0B',
    warningLight: '#FBBF24',
    error: '#EF4444',
    errorLight: '#F87171',
    info: '#3B82F6',
    infoLight: '#60A5FA',
  },

  // Accents Purple Premium
  accent: '#8B5CF6',
  accentLight: '#A78BFA',
  accentDark: '#6D28D9',
  secondary: '#3B82F6',
  secondaryLight: '#60A5FA',

  // Gradients Magnifiques
  gradients: {
    purple: ['#8B5CF6', '#6D28D9', '#5B21B6'],
    blue: ['#3B82F6', '#2563EB', '#1D4ED8'],
    pink: ['#EC4899', '#DB2777', '#BE185D'],
    cyan: ['#06B6D4', '#0891B2', '#0E7490'],
    gold: ['#FBBF24', '#F59E0B', '#D97706'],
    green: ['#34D399', '#10B981', '#059669'],
    sunset: ['#F59E0B', '#EF4444', '#BE185D'],
    ocean: ['#06B6D4', '#3B82F6', '#6366F1'],
    magic: ['#8B5CF6', '#EC4899', '#F59E0B'],
  },

  // Cartes Premium
  card: {
    background: 'rgba(26, 31, 58, 0.6)',
    border: 'rgba(139, 92, 246, 0.2)',
    borderHover: 'rgba(139, 92, 246, 0.4)',
  },
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const BORDER_RADIUS = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  xxl: 32,
  full: 9999,
} as const;

export const TYPOGRAPHY = {
  sizes: {
    xs: 10,
    sm: 12,
    md: 14,
    lg: 16,
    xl: 18,
    xxl: 20,
    xxxl: 28,
    huge: 36,
  },
  weights: {
    light: '300',
    normal: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
    extrabold: '800',
  } as const,
} as const;

export const SHADOWS = {
  sm: {
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  lg: {
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
  },
  xl: {
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.3,
    shadowRadius: 24,
    elevation: 12,
  },
} as const;

export const ANIMATIONS = {
  fast: 150,
  normal: 250,
  slow: 400,
} as const;

export const FONT_WEIGHTS: Record<keyof typeof TYPOGRAPHY.weights, TextStyle['fontWeight']> =
  TYPOGRAPHY.weights;

export default {
  COLORS,
  SPACING,
  BORDER_RADIUS,
  TYPOGRAPHY,
  FONT_WEIGHTS,
  SHADOWS,
};
