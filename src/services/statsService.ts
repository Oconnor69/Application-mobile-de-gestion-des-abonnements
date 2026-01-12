/**
 * Service de statistiques pour les graphiques
 * Récupère les données agrégées depuis l'API
 */

import apiClient from '../api/client';

// Types pour les statistiques
export interface CategoryStat {
  category: string;
  total: number;
  count: number;
  color: string;
  percentage: number;
  subscriptions: {
    name: string;
    price: number;
    brand: string;
    logoUrl: string;
  }[];
}

export interface StatsResponse {
  categories: CategoryStat[];
  grandTotal: number;
  currency: string;
  period: string;
}

export interface SummaryResponse {
  totalMonthly: number;
  activeCount: number;
  inactiveCount: number;
  averagePrice: number;
  annualProjection: number;
  currency: string;
}

export interface TrendPoint {
  month: string;
  total: number;
}

export interface TrendResponse {
  trend: TrendPoint[];
  currentTotal: number;
  currency: string;
}

// Couleurs par catégorie (fallback côté client)
export const CATEGORY_COLORS: Record<string, string> = {
  'Téléphonie': '#FF6B6B',
  'Streaming': '#A855F7',
  'Utilitaires': '#3B82F6',
  'Divertissement': '#EC4899',
  'Productivité': '#F59E0B',
  'Santé': '#10B981',
  'Outils': '#6366F1',
  'Autre': '#6B7280',
};

/**
 * Service de statistiques
 */
export const statsService = {
  /**
   * Récupère les statistiques par catégorie pour le Pie Chart
   */
  getStats: async (): Promise<StatsResponse> => {
    try {
      const response = await apiClient.get<StatsResponse>('/stats');
      return response;
    } catch (error) {
      console.error('Erreur récupération stats:', error);
      // Retourner des données vides en cas d'erreur
      return {
        categories: [],
        grandTotal: 0,
        currency: 'MAD',
        period: 'monthly',
      };
    }
  },

  /**
   * Récupère un résumé des dépenses
   */
  getSummary: async (): Promise<SummaryResponse> => {
    try {
      const response = await apiClient.get<SummaryResponse>('/stats/summary');
      return response;
    } catch (error) {
      console.error('Erreur récupération summary:', error);
      return {
        totalMonthly: 0,
        activeCount: 0,
        inactiveCount: 0,
        averagePrice: 0,
        annualProjection: 0,
        currency: 'MAD',
      };
    }
  },

  /**
   * Récupère les tendances de dépenses
   */
  getTrend: async (): Promise<TrendResponse> => {
    try {
      const response = await apiClient.get<TrendResponse>('/stats/trend');
      return response;
    } catch (error) {
      console.error('Erreur récupération trend:', error);
      return {
        trend: [],
        currentTotal: 0,
        currency: 'MAD',
      };
    }
  },

  /**
   * Formate les données pour react-native-gifted-charts (Pie Chart)
   */
  formatForPieChart: (stats: StatsResponse) => {
    if (!stats.categories || stats.categories.length === 0) {
      return [];
    }

    return stats.categories.map((cat, index) => ({
      value: cat.total,
      color: cat.color || CATEGORY_COLORS[cat.category] || '#95A5A6',
      text: `${cat.percentage}%`,
      label: cat.category,
      count: cat.count,
      focused: index === 0, // Premier segment mis en évidence
    }));
  },

  /**
   * Formate les données pour le graphique en barres
   */
  formatForBarChart: (stats: StatsResponse) => {
    if (!stats.categories || stats.categories.length === 0) {
      return [];
    }

    return stats.categories.map(cat => ({
      value: cat.total,
      label: cat.category.substring(0, 4),
      frontColor: cat.color || CATEGORY_COLORS[cat.category] || '#95A5A6',
      topLabelComponent: () => null,
    }));
  },

  /**
   * Formate les données pour le graphique de tendance
   */
  formatForLineChart: (trend: TrendResponse) => {
    if (!trend.trend || trend.trend.length === 0) {
      return [];
    }

    return trend.trend.map(point => ({
      value: point.total,
      label: point.month.substring(5), // Afficher seulement le mois
    }));
  },
};

export default statsService;
