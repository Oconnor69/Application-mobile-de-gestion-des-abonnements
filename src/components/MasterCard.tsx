import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Platform,
  ColorValue,
  TextStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { COLORS, SPACING, TYPOGRAPHY, BORDER_RADIUS } from '../theme/colors';

interface MasterCardProps {
  totalAmount: number;
  currency?: string;
  title?: string;
}

const { width } = Dimensions.get('window');
const fontWeights = TYPOGRAPHY.weights as Record<
  keyof typeof TYPOGRAPHY.weights,
  TextStyle['fontWeight']
>;

const MasterCard: React.FC<MasterCardProps> = ({
  totalAmount,
  currency = 'EUR',
  title = 'Dépenses ce mois',
}) => {
  // Gradient dynamique basé sur le montant
  const gradientColors = useMemo<[ColorValue, ColorValue]>(() => {
    if (totalAmount > 100) {
      return ['#ef4444', '#dc2626']; // Rouge
    } else if (totalAmount > 50) {
      return ['#f59e0b', '#d97706']; // Ambre
    }
    return ['#00d4ff', '#0891b2']; // Cyan
  }, [totalAmount]);

  const formattedAmount = totalAmount.toFixed(2);

  return (
    <LinearGradient
      colors={gradientColors}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.gradientContainer}
    >
      <BlurView intensity={85} style={styles.blurContainer}>
        <View style={styles.cardContent}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>{title}</Text>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{new Date().toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</Text>
            </View>
          </View>

          {/* Amount Display */}
          <View style={styles.amountContainer}>
            <Text style={styles.currency}>{currency}</Text>
            <Text style={styles.amount}>{formattedAmount}</Text>
          </View>

          {/* Footer Decoration */}
          <View style={styles.footer}>
            <View style={styles.line} />
            <Text style={styles.footerText}>Montant total des abonnements actifs</Text>
          </View>
        </View>
      </BlurView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  gradientContainer: {
    width: width - SPACING.lg * 2,
    height: 240,
    borderRadius: BORDER_RADIUS.xl,
    padding: 2,
    marginHorizontal: SPACING.lg,
    marginVertical: SPACING.lg,
    overflow: 'hidden',
  },
  blurContainer: {
    flex: 1,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.xl,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    justifyContent: 'space-between',
  },
  cardContent: {
    flex: 1,
    justifyContent: 'space-between',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: TYPOGRAPHY.sizes.lg,
    fontWeight: fontWeights.semibold,
    color: COLORS.text.primary,
  },
  badge: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
  },
  badgeText: {
    fontSize: TYPOGRAPHY.sizes.xs,
    color: COLORS.text.primary,
    fontWeight: fontWeights.medium,
    textTransform: 'capitalize',
  },
  amountContainer: {
    alignItems: 'flex-start',
  },
  currency: {
    fontSize: TYPOGRAPHY.sizes.md,
    fontWeight: fontWeights.medium,
    color: 'rgba(255, 255, 255, 0.7)',
    marginBottom: SPACING.xs,
  },
  amount: {
    fontSize: TYPOGRAPHY.sizes.huge,
    fontWeight: fontWeights.bold,
    color: COLORS.text.primary,
  },
  footer: {
    gap: SPACING.md,
  },
  line: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    width: '30%',
  },
  footerText: {
    fontSize: TYPOGRAPHY.sizes.xs,
    color: 'rgba(255, 255, 255, 0.6)',
    fontWeight: fontWeights.normal,
  },
});

export default MasterCard;
