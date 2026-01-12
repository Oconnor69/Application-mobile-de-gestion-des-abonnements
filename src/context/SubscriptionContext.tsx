/**
 * SubscriptionContext - Gestion des abonnements avec MongoDB
 * Toutes les données sont stockées en base de données via l'API
 */

import React, { createContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { Subscription, SubscriptionContextType } from '../types';
import { useAuth } from '../hooks/useAuth';
import { API_URL } from '../api/client';
import {
  initNotifications,
  schedulePaymentReminder,
  cancelNotification,
  rescheduleForSubscription,
  scheduleAllNotifications,
} from '../services/notificationService';

export const SubscriptionContext = createContext<SubscriptionContextType | undefined>(undefined);

export const SubscriptionProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();

  // Charger les abonnements depuis MongoDB quand l'utilisateur change
  useEffect(() => {
    initNotifications();
    if (user) {
      loadSubscriptions();
      
      // Vérifier les notifications toutes les heures
      const notificationInterval = setInterval(() => {
        console.log('[Subz] Vérification périodique des notifications');
        if (subscriptions.length > 0) {
          scheduleAllNotifications(subscriptions.filter(sub => sub.isActive));
        }
      }, 60 * 60 * 1000); // 1 heure
      
      return () => clearInterval(notificationInterval);
    } else {
      // Nettoyer les abonnements quand l'utilisateur se déconnecte
      setSubscriptions([]);
    }
  }, [user?.id]);

  /**
   * Charger les abonnements depuis l'API MongoDB
   */
  const loadSubscriptions = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      console.log('[Subz] Loading subscriptions from MongoDB for user:', user.id);
      const response = await fetch(`${API_URL}/subscriptions`, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const json = await response.json();
      const subs: Subscription[] = (json.data || []).map((sub: any) => ({
        ...sub,
        id: sub.id || sub._id,
        amount: sub.amount || sub.price,
      }));

      console.log('[Subz] Loaded', subs.length, 'subscriptions from MongoDB');

      setSubscriptions(subs);
      
      // Planifier les notifications pour tous les abonnements actifs
      await scheduleAllNotifications(subs.filter(sub => sub.isActive));
    } catch (error) {
      console.error('[Subz] Error loading subscriptions:', error);
      setSubscriptions([]);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Ajouter un abonnement via l'API MongoDB
   */
  const addSubscription = useCallback(
    async (subscription: Subscription) => {
      if (!user) {
        console.error('[Subz] Cannot add subscription: user not logged in');
        return;
      }

      try {
        console.log('[Subz] Adding subscription to MongoDB:', subscription.name);
        
        const response = await fetch(`${API_URL}/subscriptions`, {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify({
            name: subscription.name,
            amount: subscription.amount,
            price: subscription.amount,
            currency: subscription.currency || 'MAD',
            frequency: subscription.frequency || 'monthly',
            nextPaymentDate: subscription.nextPaymentDate,
            category: subscription.category || 'Autre',
            brand: subscription.brand || subscription.name,
            logoUrl: subscription.logoUrl || '',
          }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || `HTTP ${response.status}`);
        }

        const json = await response.json();
        const newSub: Subscription = {
          ...json.data,
          id: json.data.id || json.data._id,
          amount: json.data.amount || json.data.price,
        };

        // Planifier la notification
        let notificationId: string | undefined;
        if (newSub.isActive && newSub.nextPaymentDate) {
          try {
            notificationId = await schedulePaymentReminder(newSub);
          } catch (err) {
            console.warn('Notification scheduling failed:', err);
          }
        }

        const subWithNotification = { ...newSub, notificationId };
        setSubscriptions(prev => [subWithNotification, ...prev]);
        console.log('[Subz] Subscription added successfully:', newSub.id);
      } catch (error) {
        console.error('[Subz] Error adding subscription:', error);
        throw error;
      }
    },
    [user]
  );

  /**
   * Mettre à jour un abonnement via l'API MongoDB
   */
  const updateSubscription = useCallback(
    async (id: string, updates: Partial<Subscription>) => {
      if (!user) return;

      try {
        console.log('[Subz] Updating subscription in MongoDB:', id);
        
        const response = await fetch(`${API_URL}/subscriptions/${id}`, {
          method: 'PUT',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify(updates),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || `HTTP ${response.status}`);
        }

        const json = await response.json();
        const updatedSub: Subscription = {
          ...json.data,
          id: json.data.id || json.data._id,
          amount: json.data.amount || json.data.price,
        };

        // Replanifier la notification si nécessaire
        if (updatedSub.isActive && updatedSub.nextPaymentDate) {
          try {
            updatedSub.notificationId = await rescheduleForSubscription(updatedSub);
          } catch (err) {
            console.warn('Notification rescheduling failed:', err);
          }
        } else {
          const oldSub = subscriptions.find(s => s.id === id);
          if (oldSub?.notificationId) {
            await cancelNotification(oldSub.notificationId);
          }
        }

        setSubscriptions(prev =>
          prev.map(sub => (sub.id === id ? updatedSub : sub))
        );
        console.log('[Subz] Subscription updated successfully');
      } catch (error) {
        console.error('[Subz] Error updating subscription:', error);
        throw error;
      }
    },
    [user, subscriptions]
  );

  /**
   * Supprimer un abonnement via l'API MongoDB
   */
  const deleteSubscription = useCallback(
    async (id: string) => {
      if (!user) return;

      try {
        console.log('[Subz] Deleting subscription from MongoDB:', id);
        
        // Annuler la notification
        const target = subscriptions.find(sub => sub.id === id);
        if (target?.notificationId) {
          await cancelNotification(target.notificationId);
        }

        const response = await fetch(`${API_URL}/subscriptions/${id}`, {
          method: 'DELETE',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
          },
          credentials: 'include',
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || `HTTP ${response.status}`);
        }

        setSubscriptions(prev => prev.filter(sub => sub.id !== id));
        console.log('[Subz] Subscription deleted successfully');
      } catch (error) {
        console.error('[Subz] Error deleting subscription:', error);
        throw error;
      }
    },
    [user, subscriptions]
  );

  /**
   * Activer/Désactiver un abonnement via l'API MongoDB
   */
  const toggleSubscriptionActive = useCallback(
    async (id: string) => {
      const target = subscriptions.find(sub => sub.id === id);
      if (!target || !user) return;

      const newIsActive = !target.isActive;
      
      try {
        console.log('[Subz] Toggling subscription active:', id, '->', newIsActive);
        
        const response = await fetch(`${API_URL}/subscriptions/${id}`, {
          method: 'PUT',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify({ isActive: newIsActive }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || `HTTP ${response.status}`);
        }

        const json = await response.json();
        const updatedSub: Subscription = {
          ...json.data,
          id: json.data.id || json.data._id,
          amount: json.data.amount || json.data.price,
        };

        // Gérer la notification
        if (updatedSub.isActive && updatedSub.nextPaymentDate) {
          try {
            updatedSub.notificationId = await rescheduleForSubscription(updatedSub);
          } catch (err) {
            console.warn('Notification scheduling failed:', err);
          }
        } else if (target.notificationId) {
          await cancelNotification(target.notificationId);
          updatedSub.notificationId = undefined;
        }

        setSubscriptions(prev =>
          prev.map(sub => (sub.id === id ? updatedSub : sub))
        );
        console.log('[Subz] Subscription toggle successful');
      } catch (error) {
        console.error('[Subz] Error toggling subscription:', error);
      }
    },
    [user, subscriptions]
  );

  /**
   * Calculer le total des dépenses mensuelles
   */
  const getTotalMonthlyExpense = useCallback((): number => {
    return subscriptions.reduce((total, sub) => {
      if (!sub.isActive) return total;

      switch (sub.frequency) {
        case 'monthly':
          return total + sub.amount;
        case 'annual':
          return total + sub.amount / 12;
        case 'quarterly':
          return total + sub.amount / 3;
        case 'weekly':
          return total + sub.amount * 4.33;
        default:
          return total + sub.amount;
      }
    }, 0);
  }, [subscriptions]);

  /**
   * Obtenir les totaux par catégorie
   */
  const getTotalByCategory = useCallback((): Record<string, number> => {
    const totals: Record<string, number> = {};
    
    subscriptions.forEach((sub) => {
      if (!sub.isActive) return;
      
      const category = sub.category || 'Autre';
      const monthlyAmount = 
        sub.frequency === 'monthly' 
          ? sub.amount 
          : sub.frequency === 'annual'
          ? sub.amount / 12
          : sub.frequency === 'quarterly'
          ? sub.amount / 3
          : sub.amount * 4.33;
      
      totals[category] = (totals[category] || 0) + monthlyAmount;
    });
    
    return totals;
  }, [subscriptions]);

  const value: SubscriptionContextType = {
    subscriptions,
    addSubscription,
    updateSubscription,
    deleteSubscription,
    toggleSubscriptionActive,
    getTotalMonthlyExpense,
    getTotalByCategory,
    loading,
  };

  return (
    <SubscriptionContext.Provider value={value}>
      {children}
    </SubscriptionContext.Provider>
  );
};
