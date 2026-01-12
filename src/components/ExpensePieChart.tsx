/**
 * Composant Graphique Camembert (Pie Chart)
 * Affiche la répartition des dépenses par catégorie
 * Design Premium avec animations
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { PieChart } from 'react-native-gifted-charts';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, BORDER_RADIUS } from '../theme/colors';
import statsService, { StatsResponse, CategoryStat } from '../services/statsService';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CHART_SIZE = SCREEN_WIDTH * 0.5;

interface ExpensePieChartProps {
  refreshTrigger?: number;
}

const ExpensePieChart: React.FC<ExpensePieChartProps> = ({ refreshTrigger }) => {
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<CategoryStat | null>(null);

  useEffect(() => {
    loadStats();
  }, [refreshTrigger]);

  const loadStats = async () => {
    try {
      setLoading(true);
      const data = await statsService.getStats();
      setStats(data);
      if (data.categories.length > 0) {
        setSelectedCategory(data.categories[0]);
      }
    } catch (error) {
      console.error('Erreur chargement stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const pieData = stats ? statsService.formatForPieChart(stats) : [];

  const renderCenterLabel = () => (
    <View style={styles.centerLabel}>
      <Text style={styles.centerTitle}>Total</Text>
      <Text style={styles.centerAmount}>
        {stats?.grandTotal?.toLocaleString('fr-MA') || '0'}
      </Text>
      <Text style={styles.centerCurrency}>MAD/mois</Text>
    </View>
  );

  const renderLegendItem = (cat: CategoryStat, index: number) => {
    const isSelected = selectedCategory?.category === cat.category;
    
    return (
      <TouchableOpacity 
        key={cat.category}
        onPress={() => setSelectedCategory(cat)}
        activeOpacity={0.7}
      >
        <View style={[
          styles.legendItem,
          isSelected && styles.legendItemSelected,
        ]}>
          <View style={styles.legendLeft}>
            <View style={[styles.legendDot, { backgroundColor: cat.color }]}>
              {isSelected && (
                <Ionicons name="checkmark" size={10} color="#fff" />
              )}
            </View>
            <View style={styles.legendTextContainer}>
              <Text style={[
                styles.legendCategory,
                isSelected && styles.legendCategorySelected,
              ]} numberOfLines={1}>
                {cat.category}
              </Text>
              <Text style={styles.legendCount}>
                {cat.count} abonnement{cat.count > 1 ? 's' : ''}
              </Text>
            </View>
          </View>
          <View style={styles.legendRight}>
            <Text style={[
              styles.legendAmount,
              isSelected && styles.legendAmountSelected,
            ]}>
              {cat.total.toLocaleString('fr-MA')} MAD
            </Text>
            <View style={[styles.percentageBadge, { backgroundColor: `${cat.color}30` }]}>
              <Text style={[styles.legendPercentage, { color: cat.color }]}>
                {cat.percentage}%
              </Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.card}>
          <LinearGradient
            colors={['rgba(0,212,255,0.1)', 'rgba(0,212,255,0.02)']}
            style={styles.cardGradient}
          >
            <ActivityIndicator size="large" color={COLORS.accent} />
            <Text style={styles.loadingText}>Chargement...</Text>
          </LinearGradient>
        </View>
      </View>
    );
  }

  if (!stats || stats.categories.length === 0) {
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
              <Text style={styles.title}>Répartition</Text>
            </View>
            <TouchableOpacity onPress={loadStats} style={styles.refreshButton}>
              <Ionicons name="refresh" size={18} color={COLORS.text.secondary} />
            </TouchableOpacity>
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
                if (stats?.categories[index]) {
                  setSelectedCategory(stats.categories[index]);
                }
              }}
              showValuesAsLabels={false}
              showText={false}
              strokeWidth={3}
              strokeColor={COLORS.background.primary}
              backgroundColor="transparent"
              shadowColor="#000"
              shadow={true}
            />
          </View>

          {/* Légende */}
          <View style={styles.legendContainer}>
            <Text style={styles.legendTitle}>Par catégorie</Text>
            {stats?.categories.map((cat, index) => renderLegendItem(cat, index))}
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
  refreshButton: {
    padding: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.glass.light,
  },
  chartContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.lg,
  },
  centerLabel: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerTitle: {
    fontSize: 12,
    color: COLORS.text.tertiary,
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  centerAmount: {
    fontSize: 26,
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
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.glass.light,
  },
  legendTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text.tertiary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: SPACING.sm,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.sm + 2,
    paddingHorizontal: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: 4,
  },
  legendItemSelected: {
    backgroundColor: COLORS.glass.medium,
  },
  legendLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  legendDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    marginRight: SPACING.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  legendTextContainer: {
    flex: 1,
  },
  legendCategory: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.text.primary,
  },
  legendCategorySelected: {
    fontWeight: '700',
  },
  legendCount: {
    fontSize: 11,
    color: COLORS.text.tertiary,
    marginTop: 1,
  },
  legendRight: {
    alignItems: 'flex-end',
  },
  legendAmount: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text.secondary,
  },
  legendAmountSelected: {
    color: COLORS.text.primary,
  },
  percentageBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.full,
    marginTop: 4,
  },
  legendPercentage: {
    fontSize: 11,
    fontWeight: '700',
  },
  loadingText: {
    color: COLORS.text.secondary,
    marginTop: SPACING.md,
    fontSize: 14,
  },
  emptyIconContainer: {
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

export default ExpensePieChart;
