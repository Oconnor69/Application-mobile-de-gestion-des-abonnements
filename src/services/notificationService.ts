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

const REMINDER_OFFSET_DAYS = 2;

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
      ? { seconds: triggerSeconds, channelId: 'payments' }
      : { date: reminderDate };

  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: `Prélèvement bientôt - ${subscription.name}`,
      body: `${subscription.amount.toFixed(2)} ${subscription.currency} le ${nextDate.toLocaleDateString('fr-FR')}`,
      sound: true,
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
