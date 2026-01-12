import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Image,
  TextStyle,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Subscription } from '../types';
import { COLORS, SPACING, TYPOGRAPHY, BORDER_RADIUS } from '../theme/colors';

interface SubscriptionItemProps {
  subscription: Subscription;
  onPress?: () => void;
  onLongPress?: () => void;
  onToggleActive?: () => void;
}

const { width } = Dimensions.get('window');
const ITEM_WIDTH = width - SPACING.lg * 2;
const fontWeights = TYPOGRAPHY.weights as Record<
  keyof typeof TYPOGRAPHY.weights,
  TextStyle['fontWeight']
>;

const SubscriptionItem: React.FC<SubscriptionItemProps> = ({
  subscription,
  onPress,
  onLongPress,
  onToggleActive,
}) => {
  // Déterminer la couleur en fonction de la marque ou couleur personnalisée
  const brandColor = useMemo(() => {
    const brandKey = subscription.brand.toLowerCase();
    return (COLORS.brands as any)[brandKey] || subscription.brand || COLORS.accent;
  }, [subscription.brand]);

  // Calculer les jours jusqu'au prochain paiement
  const daysUntilPayment = useMemo(() => {
    const nextDate = new Date(subscription.nextPaymentDate);
    const today = new Date();
    const diff = Math.ceil((nextDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return diff;
  }, [subscription.nextPaymentDate]);

  const paymentLabel = useMemo(() => {
    if (!subscription.isActive) return 'En pause';
    if (daysUntilPayment > 0) return `Dans ${daysUntilPayment}j`;
    return 'Aujourd\'hui';
  }, [subscription.isActive, daysUntilPayment]);

  // Formater le montant mensuel
  const monthlyAmount = useMemo(() => {
    let amount = subscription.amount;
    switch (subscription.frequency) {
      case 'annual':
        amount = amount / 12;
        break;
      case 'quarterly':
        amount = amount / 3;
        break;
      case 'weekly':
        amount = amount * 4.33;
        break;
      default:
        break;
    }
    return amount.toFixed(2);
  }, [subscription.amount, subscription.frequency]);

  const getFrequencyLabel = () => {
    switch (subscription.frequency) {
      case 'monthly':
        return '/mois';
      case 'annual':
        return '/an';
      case 'quarterly':
        return '/trimestre';
      case 'weekly':
        return '/semaine';
      default:
        return '';
    }
  };

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={onPress}
      onLongPress={onLongPress}
      style={styles.container}
    >
      <LinearGradient
        colors={[`${brandColor}20`, `${brandColor}10`]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradientBackground}
      >
        <BlurView intensity={80} style={styles.blurContent}>
          <View style={styles.content}>
            {/* Logo & Name Section */}
            <View style={styles.leftSection}>
              <View
                style={[
                  styles.logoContainer,
                  { backgroundColor: `${brandColor}40` },
                ]}
              >
                <Text style={[styles.logoText, { color: brandColor }]}>
                  {subscription.name.charAt(0).toUpperCase()}
                </Text>
              </View>

              <View style={styles.nameSection}>
                <Text style={styles.name}>{subscription.name}</Text>
                <Text style={styles.category}>{subscription.category}</Text>
                <Text
                  style={
                    subscription.isActive
                      ? styles.statusActive
                      : styles.statusPaused
                  }
                >
                  {subscription.isActive ? 'Actif' : 'En pause'}
                </Text>
              </View>
            </View>

            {/* Price & Payment Info */}
            <View style={styles.rightSection}>
              <View style={styles.priceContainer}>
                <Text style={styles.price}>
                  {subscription.currency} {monthlyAmount}
                </Text>
                <Text style={styles.frequency}>{getFrequencyLabel()}</Text>
              </View>

              {/* Next Payment Badge */}
              <View
                style={[
                  styles.paymentBadge,
                  !subscription.isActive
                    ? { backgroundColor: 'rgba(255, 255, 255, 0.08)' }
                    : daysUntilPayment <= 3
                    ? { backgroundColor: 'rgba(239, 68, 68, 0.2)' }
                    : { backgroundColor: 'rgba(34, 197, 94, 0.2)' },
                ]}
              >
                <Text
                  style={[
                    styles.paymentText,
                    !subscription.isActive
                      ? { color: COLORS.text.secondary }
                      : daysUntilPayment <= 3
                      ? { color: COLORS.status.error }
                      : { color: COLORS.status.success },
                  ]}
                >
                  {paymentLabel}
                </Text>
              </View>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={onToggleActive}
                style={[
                  styles.toggleButton,
                  subscription.isActive ? styles.pauseButton : styles.activateButton,
                ]}
              >
                <Text
                  style={[
                    styles.toggleText,
                    subscription.isActive ? styles.pauseText : styles.activateText,
                  ]}
                >
                  {subscription.isActive ? 'Mettre en pause' : 'Activer'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </BlurView>
      </LinearGradient>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: SPACING.lg,
    marginVertical: SPACING.md,
  },
  gradientBackground: {
    borderRadius: BORDER_RADIUS.lg,
    padding: 1,
    overflow: 'hidden',
  },
  blurContent: {
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  content: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  logoContainer: {
    width: 48,
    height: 48,
    borderRadius: BORDER_RADIUS.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  logoText: {
    fontSize: TYPOGRAPHY.sizes.xxl,
    fontWeight: fontWeights.bold,
  },
  nameSection: {
    flex: 1,
  },
  name: {
    fontSize: TYPOGRAPHY.sizes.md,
    fontWeight: fontWeights.semibold,
    color: COLORS.text.primary,
    marginBottom: SPACING.xs,
  },
  category: {
    fontSize: TYPOGRAPHY.sizes.sm,
    color: COLORS.text.tertiary,
    fontWeight: fontWeights.normal,
  },
  statusActive: {
    fontSize: TYPOGRAPHY.sizes.xs,
    color: COLORS.status.success,
    fontWeight: fontWeights.semibold,
    marginTop: 2,
  },
  statusPaused: {
    fontSize: TYPOGRAPHY.sizes.xs,
    color: COLORS.text.tertiary,
    fontWeight: fontWeights.medium,
    marginTop: 2,
  },
  rightSection: {
    alignItems: 'flex-end',
    gap: SPACING.sm,
  },
  priceContainer: {
    alignItems: 'flex-end',
  },
  price: {
    fontSize: TYPOGRAPHY.sizes.lg,
    fontWeight: fontWeights.bold,
    color: COLORS.text.primary,
  },
  frequency: {
    fontSize: TYPOGRAPHY.sizes.xs,
    color: COLORS.text.tertiary,
    fontWeight: fontWeights.normal,
  },
  paymentBadge: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
  },
  paymentText: {
    fontSize: TYPOGRAPHY.sizes.xs,
    fontWeight: fontWeights.semibold,
  },
  toggleButton: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  toggleText: {
    fontSize: TYPOGRAPHY.sizes.xs,
    fontWeight: fontWeights.semibold,
  },
  pauseButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  pauseText: {
    color: COLORS.text.secondary,
  },
  activateButton: {
    backgroundColor: 'rgba(34, 197, 94, 0.12)',
    borderColor: 'rgba(34, 197, 94, 0.4)',
  },
  activateText: {
    color: COLORS.status.success,
  },
});

export default SubscriptionItem;
