/**
 * Composant Graphique Dynamique (Pie Chart)
 * Affiche la répartition des dépenses basée sur les abonnements locaux de l'utilisateur
 */

import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { PieChart } from 'react-native-gifted-charts';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, BORDER_RADIUS } from '../theme/colors';
import { Subscription } from '../types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CHART_SIZE = SCREEN_WIDTH * 0.45;

// Couleurs par catégorie
const CATEGORY_COLORS: Record<string, string> = {
  'Téléphonie': '#FF6B6B',
  'Streaming': '#A855F7',
  'Utilitaires': '#3B82F6',
  'Divertissement': '#EC4899',
  'Productivité': '#F59E0B',
  'Santé': '#10B981',
  'Outils': '#6366F1',
  'Autre': '#6B7280',
};

interface CategoryStat {
  category: string;
  total: number;
  count: number;
  color: string;
  percentage: number;
}

interface DynamicPieChartProps {
  subscriptions: Subscription[];
  onCategoryPress?: (category: string | null) => void;
  selectedCategory?: string | null;
}

const DynamicPieChart: React.FC<DynamicPieChartProps> = ({ 
  subscriptions, 
  onCategoryPress,
  selectedCategory 
}) => {
  const [focusedCategory, setFocusedCategory] = useState<string | null>(null);

  // Calculer les stats par catégorie depuis les abonnements
  const stats = useMemo(() => {
    const activeSubscriptions = subscriptions.filter(sub => sub.isActive);
    
    // Grouper par catégorie
    const categoryMap = new Map<string, { total: number; count: number }>();
    
    activeSubscriptions.forEach(sub => {
      const cat = sub.category || 'Autre';
      const existing = categoryMap.get(cat) || { total: 0, count: 0 };
      categoryMap.set(cat, {
        total: existing.total + sub.amount,
        count: existing.count + 1,
      });
    });

    // Calculer le total global
    const grandTotal = Array.from(categoryMap.values()).reduce((acc, v) => acc + v.total, 0);

    // Transformer en tableau avec couleurs et pourcentages
    const categories: CategoryStat[] = Array.from(categoryMap.entries())
      .map(([category, data]) => ({
        category,
        total: data.total,
        count: data.count,
        color: CATEGORY_COLORS[category] || CATEGORY_COLORS['Autre'],
        percentage: grandTotal > 0 ? Math.round((data.total / grandTotal) * 100) : 0,
      }))
      .sort((a, b) => b.total - a.total);

    return { categories, grandTotal };
  }, [subscriptions]);

  // Données pour le PieChart
  const pieData = useMemo(() => {
    return stats.categories.map((cat, index) => ({
      value: cat.total,
      color: cat.color,
      text: `${cat.percentage}%`,
      focused: selectedCategory === cat.category || focusedCategory === cat.category,
    }));
  }, [stats.categories, selectedCategory, focusedCategory]);

  const handleCategoryPress = (category: string) => {
    if (selectedCategory === category) {
      onCategoryPress?.(null); // Désélectionner
    } else {
      onCategoryPress?.(category);
    }
  };

  const renderCenterLabel = () => (
    <View style={styles.centerLabel}>
      <Text style={styles.centerTitle}>Total</Text>
      <Text style={styles.centerAmount}>
        {stats.grandTotal.toLocaleString('fr-MA')}
      </Text>
      <Text style={styles.centerCurrency}>MAD/mois</Text>
    </View>
  );

  if (subscriptions.length === 0 || stats.categories.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.card}>
          <LinearGradient
            colors={['rgba(0,212,255,0.1)', 'rgba(0,212,255,0.02)']}
            style={styles.cardGradient}
          >
            <View style={styles.emptyIconContainer}>
              <Ionicons name="pie-chart-outline" size={48} color={COLORS.text.tertiary} />
            </View>
            <Text style={styles.emptyTitle}>Aucune donnée</Text>
            <Text style={styles.emptySubtitle}>
              Ajoutez des abonnements pour voir vos statistiques
            </Text>
          </LinearGradient>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <LinearGradient
          colors={['rgba(0,212,255,0.08)', 'rgba(0,0,0,0)']}
          style={styles.cardGradient}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <Ionicons name="pie-chart" size={20} color={COLORS.accent} />
              <Text style={styles.title}>Mes dépenses</Text>
            </View>
            {selectedCategory && (
              <TouchableOpacity 
                onPress={() => onCategoryPress?.(null)} 
                style={styles.clearFilterButton}
              >
                <Text style={styles.clearFilterText}>Tout afficher</Text>
                <Ionicons name="close-circle" size={16} color={COLORS.accent} />
              </TouchableOpacity>
            )}
          </View>
          
          {/* Chart */}
          <View style={styles.chartContainer}>
            <PieChart
              data={pieData}
              donut
              radius={CHART_SIZE / 2}
              innerRadius={CHART_SIZE / 2.8}
              centerLabelComponent={renderCenterLabel}
              focusOnPress
              onPress={(item: any, index: number) => {
                const cat = stats.categories[index];
                if (cat) {
                  setFocusedCategory(cat.category);
                  handleCategoryPress(cat.category);
                }
              }}
              showValuesAsLabels={false}
              showText={false}
              strokeWidth={3}
              strokeColor={COLORS.background.primary}
              backgroundColor="transparent"
            />
          </View>

          {/* Légende cliquable */}
          <View style={styles.legendContainer}>
            <Text style={styles.legendTitle}>
              {selectedCategory ? `Filtre: ${selectedCategory}` : 'Cliquez pour filtrer'}
            </Text>
            <ScrollView 
              horizontal 
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.legendScroll}
            >
              {stats.categories.map((cat) => (
                <TouchableOpacity
                  key={cat.category}
                  onPress={() => handleCategoryPress(cat.category)}
                  activeOpacity={0.7}
                  style={[
                    styles.legendItem,
                    selectedCategory === cat.category && styles.legendItemSelected,
                  ]}
                >
                  <View style={[styles.legendDot, { backgroundColor: cat.color }]} />
                  <View style={styles.legendTextContainer}>
                    <Text style={[
                      styles.legendCategory,
                      selectedCategory === cat.category && styles.legendCategorySelected,
                    ]}>
                      {cat.category}
                    </Text>
                    <Text style={styles.legendAmount}>{cat.total} MAD</Text>
                  </View>
                  <View style={[styles.percentageBadge, { backgroundColor: `${cat.color}30` }]}>
                    <Text style={[styles.legendPercentage, { color: cat.color }]}>
                      {cat.percentage}%
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </LinearGradient>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
  },
  card: {
    borderRadius: BORDER_RADIUS.xxl,
    backgroundColor: COLORS.glass.dark,
    borderWidth: 1,
    borderColor: 'rgba(0,212,255,0.2)',
    overflow: 'hidden',
  },
  cardGradient: {
    padding: SPACING.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text.primary,
  },
  clearFilterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: 'rgba(0,212,255,0.15)',
  },
  clearFilterText: {
    fontSize: 12,
    color: COLORS.accent,
    fontWeight: '600',
  },
  chartContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.md,
  },
  centerLabel: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerTitle: {
    fontSize: 11,
    color: COLORS.text.tertiary,
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  centerAmount: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.text.primary,
    marginTop: 2,
  },
  centerCurrency: {
    fontSize: 11,
    color: COLORS.accent,
    fontWeight: '600',
    marginTop: 2,
  },
  legendContainer: {
    marginTop: SPACING.sm,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.glass.light,
  },
  legendTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.text.tertiary,
    marginBottom: SPACING.sm,
    textAlign: 'center',
  },
  legendScroll: {
    paddingHorizontal: SPACING.xs,
    gap: SPACING.sm,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.glass.medium,
    marginRight: SPACING.sm,
    minWidth: 140,
  },
  legendItemSelected: {
    backgroundColor: 'rgba(0,212,255,0.2)',
    borderWidth: 1,
    borderColor: COLORS.accent,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: SPACING.sm,
  },
  legendTextContainer: {
    flex: 1,
  },
  legendCategory: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.text.primary,
  },
  legendCategorySelected: {
    fontWeight: '700',
    color: COLORS.accent,
  },
  legendAmount: {
    fontSize: 11,
    color: COLORS.text.tertiary,
    marginTop: 1,
  },
  percentageBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BORDER_RADIUS.full,
    marginLeft: SPACING.sm,
  },
  legendPercentage: {
    fontSize: 11,
    fontWeight: '700',
  },
  emptyIconContainer: {
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text.primary,
    marginBottom: SPACING.xs,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 13,
    color: COLORS.text.tertiary,
    textAlign: 'center',
    maxWidth: 250,
  },
});

export default DynamicPieChart;
