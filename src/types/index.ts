/**
 * Types globaux pour Subz
 */

export type Frequency = 'monthly' | 'annual' | 'quarterly' | 'weekly';

export interface Subscription {
  id: string;
  name: string;
  amount: number;
  currency: string;
  frequency: Frequency;
  nextPaymentDate: Date | string;
  startDate: Date | string;
  brand: string; // ex: 'netflix', 'spotify' ou hex color '#FF0000'
  category: string; // 'Entertainment', 'Productivity', etc.
  notes?: string;
  isActive: boolean;
  notificationId?: string; // id de notif planifiée pour le prochain prélèvement
  logoUrl?: string; // URL du logo de la marque
}

export interface SubscriptionContextType {
  subscriptions: Subscription[];
  addSubscription: (subscription: Subscription) => Promise<void>;
  updateSubscription: (id: string, subscription: Partial<Subscription>) => Promise<void>;
  deleteSubscription: (id: string) => Promise<void>;
  toggleSubscriptionActive: (id: string) => Promise<void>;
  getTotalMonthlyExpense: () => number;
  getTotalByCategory: () => Record<string, number>;
  loading?: boolean;
}

export interface GradientConfig {
  colors: string[];
  start: { x: number; y: number };
  end: { x: number; y: number };
}

export interface AuthUser {
  id: string;
  email: string;
  createdAt: number;
}

export interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}
