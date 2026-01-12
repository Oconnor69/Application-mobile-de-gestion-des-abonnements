import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { Subscription } from '../types';

// Configure foreground behavior
if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

export const initNotifications = async () => {
  if (Platform.OS === 'web') return false; // Notifications non supportées sur web
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    console.warn('Notifications non autorisées par l’utilisateur');
    return false;
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('payments', {
      name: 'Paiements à venir',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#00d4ff',
    });
  }
  return true;
};

const REMINDER_OFFSET_DAYS = 1; // Notifier 1 jour avant l'expiration

const computeReminderDate = (nextPaymentDate: Date) => {
  const reminderDate = new Date(nextPaymentDate);
  reminderDate.setDate(reminderDate.getDate() - REMINDER_OFFSET_DAYS);

  if (reminderDate.getTime() <= Date.now() + 30 * 1000) {
    // If the computed reminder is already passed, nudge a few seconds ahead
    return new Date(Date.now() + 10 * 1000);
  }

  return reminderDate;
};

const toTriggerSeconds = (reminderDate: Date) => {
  const diffMs = reminderDate.getTime() - Date.now();
  // Minimum 5s delay to avoid immediate fire; clamp to integer seconds
  return Math.max(5, Math.round(diffMs / 1000));
};

export const schedulePaymentReminder = async (subscription: Subscription) => {
  if (Platform.OS === 'web') return undefined;
  if (!subscription.nextPaymentDate) return undefined;

  const nextDate = new Date(subscription.nextPaymentDate);
  const reminderDate = computeReminderDate(nextDate);
  const triggerSeconds = toTriggerSeconds(reminderDate);

  const trigger: Notifications.NotificationTriggerInput =
    Platform.OS === 'android'
      ? { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: triggerSeconds, channelId: 'payments' }
      : { type: Notifications.SchedulableTriggerInputTypes.DATE, date: reminderDate };

  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: `⚠️ ${subscription.name} expire demain !`,
      body: `Paiement de ${subscription.amount.toFixed(2)} ${subscription.currency} le ${nextDate.toLocaleDateString('fr-FR')}`,
      sound: true,
      data: {
        subscriptionId: subscription.id,
        subscriptionName: subscription.name,
        amount: subscription.amount,
        currency: subscription.currency,
        nextPaymentDate: subscription.nextPaymentDate,
      },
    },
    trigger,
  });

  return id;
};

export const cancelNotification = async (notificationId?: string) => {
  if (Platform.OS === 'web') return;
  if (!notificationId) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch (err) {
    console.warn('Annulation notification échouée', err);
  }
};

export const rescheduleForSubscription = async (subscription: Subscription) => {
  if (Platform.OS === 'web') return undefined;
  await cancelNotification(subscription.notificationId);
  return schedulePaymentReminder(subscription);
};

/**
 * Planifier les notifications pour tous les abonnements actifs
 * À appeler au démarrage et périodiquement
 */
export const scheduleAllNotifications = async (subscriptions: Subscription[]) => {
  if (Platform.OS === 'web') return;
  
  console.log(`[Notifications] Planification pour ${subscriptions.length} abonnements`);
  
  const now = new Date();
  const oneDayFromNow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  
  for (const sub of subscriptions) {
    if (!sub.nextPaymentDate) continue;
    
    const nextDate = new Date(sub.nextPaymentDate);
    const daysUntilExpiry = Math.ceil((nextDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    
    // Planifier notification si expire dans 1 jour ou moins (et pas déjà expiré)
    if (daysUntilExpiry === 1) {
      console.log(`[Notifications] ${sub.name} expire dans ${daysUntilExpiry} jour(s) - planification`);
      
      // Annuler l'ancienne notification si elle existe
      if (sub.notificationId) {
        await cancelNotification(sub.notificationId);
      }
      
      // Planifier nouvelle notification
      await schedulePaymentReminder(sub);
    } else if (daysUntilExpiry > 1) {
      console.log(`[Notifications] ${sub.name} expire dans ${daysUntilExpiry} jours - pas encore`);
    } else {
      console.log(`[Notifications] ${sub.name} déjà expiré - ignoré`);
    }
  }
};

/**
 * Envoyer une notification de test immédiatement
 */
export const sendTestNotification = async (subscription: Subscription) => {
  if (Platform.OS === 'web') return;
  
  const trigger: Notifications.NotificationTriggerInput =
    Platform.OS === 'android'
      ? { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 2, channelId: 'payments' }
      : { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 2 };

  await Notifications.scheduleNotificationAsync({
    content: {
      title: `🔔 Test - ${subscription.name}`,
      body: `Notification de test pour ${subscription.amount.toFixed(2)} ${subscription.currency}`,
      sound: true,
      data: {
        subscriptionId: subscription.id,
        test: true,
      },
    },
    trigger,
  });
  
  console.log('[Notifications] Notification de test envoyée dans 2 secondes');
};
