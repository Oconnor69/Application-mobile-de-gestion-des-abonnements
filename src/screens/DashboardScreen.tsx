import React, { useMemo, useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  Text,
  RefreshControl,
  Dimensions,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import MasterCard from '../components/MasterCard';
import SubscriptionItem from '../components/SubscriptionItem';
import DynamicPieChart from '../components/DynamicPieChart';
import FAB from '../components/FloatingActionButton';
import { useSubscriptions } from '../hooks/useSubscriptions';
import { useAuth } from '../hooks/useAuth';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '../theme/colors';
import { Subscription } from '../types';
import { sendTestNotification, scheduleAllNotifications } from '../services/notificationService';
import { Alert } from 'react-native';

interface DashboardScreenProps {
  navigation?: any;
}

const DashboardScreen: React.FC<DashboardScreenProps> = ({ navigation }) => {
  const {
    subscriptions,
    getTotalMonthlyExpense,
    deleteSubscription,
    toggleSubscriptionActive,
  } = useSubscriptions();
  const { logout, user } = useAuth();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const totalMonthlyExpense = useMemo(() => {
    return getTotalMonthlyExpense();
  }, [subscriptions, getTotalMonthlyExpense]);

  const activeSubscriptions = useMemo(() => {
    return subscriptions.filter((sub) => sub.isActive);
  }, [subscriptions]);

  const inactiveSubscriptions = useMemo(() => {
    return subscriptions.filter((sub) => !sub.isActive);
  }, [subscriptions]);

  // Filtrer par catégorie si une catégorie est sélectionnée
  const filteredSubscriptions = useMemo(() => {
    const ordered = [...subscriptions].sort((a, b) => Number(b.isActive) - Number(a.isActive));
    if (!selectedCategory) {
      return ordered;
    }
    return ordered.filter((sub) => sub.category === selectedCategory);
  }, [subscriptions, selectedCategory]);

  // Stats pour la catégorie sélectionnée
  const filteredStats = useMemo(() => {
    const active = filteredSubscriptions.filter(sub => sub.isActive);
    const inactive = filteredSubscriptions.filter(sub => !sub.isActive);
    const total = active.reduce((sum, sub) => sum + sub.amount, 0);
    return { active: active.length, inactive: inactive.length, total };
  }, [filteredSubscriptions]);

  const handleCategoryPress = useCallback((category: string | null) => {
    setSelectedCategory(category);
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    // Simulate refresh delay
    setTimeout(() => {
      setRefreshing(false);
    }, 1000);
  }, []);

  const handleAddSubscription = () => {
    navigation?.navigate('AddSubscription');
  };

  const handleSubscriptionPress = (subscription: Subscription) => {
    navigation?.navigate('AddSubscription', { subscription });
  };

  const handleToggleActive = (id: string) => {
    toggleSubscriptionActive(id);
  };

  const handleDeleteSubscription = (id: string) => {
    deleteSubscription(id);
  };

  const handleTestNotifications = async () => {
    if (activeSubscriptions.length === 0) {
      Alert.alert('Aucun abonnement', 'Ajoutez un abonnement actif pour tester les notifications');
      return;
    }
    
    // Envoyer une notification de test avec le premier abonnement
    await sendTestNotification(activeSubscriptions[0]);
    Alert.alert('✅ Notification de test', 'Une notification sera envoyée dans 2 secondes');
  };

  const handleCheckNotifications = async () => {
    await scheduleAllNotifications(activeSubscriptions);
    Alert.alert('✅ Vérification', 'Notifications planifiées pour les abonnements expirant dans 1 jour');
  };

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyIcon}>📋</Text>
      <Text style={styles.emptyTitle}>Aucun abonnement</Text>
      <Text style={styles.emptySubtitle}>
        Commencez par ajouter votre premier abonnement
      </Text>
    </View>
  );

  return (
    <LinearGradient
      colors={['#0B0D1A', '#1A1F3A', '#2D1B69']}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={[styles.container, { paddingTop: insets.top }]}
    >
      <SafeAreaView style={{ flex: 1 }}>
        {/* Header Premium */}
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <View style={styles.logoContainer}>
              <LinearGradient
                colors={COLORS.gradients.purple}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.logoGradient}
              >
                <Ionicons name="wallet" size={24} color="#FFF" />
              </LinearGradient>
            </View>
            <View style={styles.headerText}>
              <Text style={styles.headerTitle}>Subz</Text>
              <Text style={styles.headerSubtitle}>Tableau de bord</Text>
            </View>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity onPress={handleCheckNotifications} style={styles.notifButton}>
              <Ionicons name="notifications-outline" size={20} color={COLORS.accent} />
            </TouchableOpacity>
            <TouchableOpacity onPress={logout} style={styles.logoutButton}>
              <LinearGradient
                colors={['rgba(139, 92, 246, 0.2)', 'rgba(139, 92, 246, 0.1)']}
                style={styles.logoutGradient}
              >
                <Ionicons name="exit-outline" size={20} color={COLORS.accent} />
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>

        {user?.email && (
          <View style={styles.welcomeCard}>
            <LinearGradient
              colors={['rgba(139, 92, 246, 0.15)', 'rgba(59, 130, 246, 0.1)']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.welcomeGradient}
            >
              <Ionicons name="person-circle-outline" size={24} color={COLORS.accentLight} />
              <Text style={styles.welcomeText}>{user.email}</Text>
            </LinearGradient>
          </View>
        )}

        {/* Content */}
        <FlatList
          data={filteredSubscriptions}
          renderItem={({ item }) => (
            <SubscriptionItem
              subscription={item}
              onPress={() => handleSubscriptionPress(item)}
              onLongPress={() => handleDeleteSubscription(item.id)}
              onToggleActive={() => handleToggleActive(item.id)}
            />
          )}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={
            <>
              {/* Graphique Camembert Dynamique */}
              <DynamicPieChart 
                subscriptions={subscriptions}
                onCategoryPress={handleCategoryPress}
                selectedCategory={selectedCategory}
              />
              
              {/* Carte résumé */}
              <MasterCard
                totalAmount={selectedCategory ? filteredStats.total : totalMonthlyExpense}
                currency="MAD"
                title={selectedCategory ? `Dépenses ${selectedCategory}` : "Dépenses ce mois"}
              />
              {filteredSubscriptions.length > 0 && (
                <View style={styles.sectionHeader}>
                  <View style={styles.sectionTitleRow}>
                    <Text style={styles.sectionTitle}>
                      {selectedCategory ? `Catégorie: ${selectedCategory}` : 'Gestion des abonnements'}
                    </Text>
                    {selectedCategory && (
                      <TouchableOpacity 
                        onPress={() => setSelectedCategory(null)}
                        style={styles.clearCategoryButton}
                      >
                        <Text style={styles.clearCategoryText}>Voir tout</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                  <Text style={styles.sectionSubtitle}>
                    {filteredStats.active} actif{filteredStats.active > 1 ? 's' : ''} · {filteredStats.inactive} en pause
                  </Text>
                </View>
              )}
            </>
          }
          ListEmptyComponent={renderEmptyState}
          scrollEnabled={true}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={COLORS.accent}
            />
          }
        />

        {/* FAB */}
        <FAB onPress={handleAddSubscription} icon="add" />
      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  logoContainer: {
    width: 56,
    height: 56,
    borderRadius: BORDER_RADIUS.lg,
    overflow: 'hidden',
    ...SHADOWS.md,
  },
  logoGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: COLORS.text.primary,
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 13,
    color: COLORS.text.tertiary,
    fontWeight: '500',
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  notifButton: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.3)',
  },
  logoutButton: {
    borderRadius: BORDER_RADIUS.md,
    overflow: 'hidden',
  },
  logoutGradient: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.3)',
  },
  welcomeCard: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
    borderRadius: BORDER_RADIUS.xl,
    overflow: 'hidden',
  },
  welcomeGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.2)',
  },
  welcomeText: {
    fontSize: 14,
    color: COLORS.text.secondary,
    fontWeight: '600',
  },
  sectionHeader: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    marginTop: SPACING.md,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text.primary,
  },
  clearCategoryButton: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: 'rgba(139, 92, 246, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.3)',
  },
  clearCategoryText: {
    fontSize: 12,
    color: COLORS.accentLight,
    fontWeight: '700',
  },
  sectionSubtitle: {
    fontSize: 13,
    color: COLORS.text.tertiary,
    marginTop: SPACING.xs,
    fontWeight: '500',
  },
  listContent: {
    paddingBottom: 120,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
    paddingHorizontal: SPACING.xl,
  },
  emptyIcon: {
    fontSize: 80,
    marginBottom: SPACING.xl,
    opacity: 0.8,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.text.primary,
    marginBottom: SPACING.md,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 15,
    color: COLORS.text.tertiary,
    textAlign: 'center',
    maxWidth: 280,
    lineHeight: 22,
  },
});

export default DashboardScreen;
