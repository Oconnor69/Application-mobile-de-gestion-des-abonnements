import React, { useState, useMemo } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  TextStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { useSubscriptions } from '../hooks/useSubscriptions';
import { COLORS, SPACING, TYPOGRAPHY, BORDER_RADIUS } from '../theme/colors';
import { Subscription, Frequency } from '../types';

// UUID v4 from the uuid package requires a native crypto polyfill in React Native.
// Use a tiny, collision-resistant id generator compatible with Expo Go instead.
const generateId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

interface AddSubscriptionScreenProps {
  navigation?: any;
  route?: any;
}

// Marques populaires avec catégorie, prix suggéré et couleur
const POPULAR_BRANDS = [
  // Téléphonie Maroc
  { name: 'Maroc Telecom', color: '#00A651', category: 'Téléphonie', price: 350, currency: 'MAD' },
  { name: 'Inwi', color: '#6B2D83', category: 'Téléphonie', price: 200, currency: 'MAD' },
  { name: 'Orange Maroc', color: '#FF6600', category: 'Téléphonie', price: 150, currency: 'MAD' },
  
  // Streaming
  { name: 'Netflix', color: '#E50914', category: 'Streaming', price: 95, currency: 'MAD' },
  { name: 'Spotify', color: '#1DB954', category: 'Streaming', price: 50, currency: 'MAD' },
  { name: 'Disney+', color: '#113CCF', category: 'Streaming', price: 35, currency: 'MAD' },
  { name: 'YouTube Premium', color: '#FF0000', category: 'Streaming', price: 60, currency: 'MAD' },
  { name: 'Amazon Prime', color: '#00A8E1', category: 'Streaming', price: 40, currency: 'MAD' },
  { name: 'Apple Music', color: '#FC3C44', category: 'Streaming', price: 50, currency: 'MAD' },
  
  // Utilitaires
  { name: 'Lydec', color: '#0066B3', category: 'Utilitaires', price: 100, currency: 'MAD' },
  { name: 'Internet Fibre', color: '#00A651', category: 'Utilitaires', price: 250, currency: 'MAD' },
  
  // Divertissement
  { name: 'Xbox Game Pass', color: '#107C10', category: 'Divertissement', price: 110, currency: 'MAD' },
  { name: 'PlayStation Plus', color: '#003791', category: 'Divertissement', price: 90, currency: 'MAD' },
  
  // Productivité
  { name: 'Microsoft 365', color: '#D83B01', category: 'Productivité', price: 70, currency: 'MAD' },
  { name: 'Notion', color: '#000000', category: 'Productivité', price: 45, currency: 'MAD' },
  { name: 'Adobe Creative', color: '#FF0000', category: 'Productivité', price: 200, currency: 'MAD' },
  { name: 'Figma', color: '#F24E1E', category: 'Productivité', price: 80, currency: 'MAD' },
  
  // Outils
  { name: 'iCloud+', color: '#3693F3', category: 'Outils', price: 30, currency: 'MAD' },
  { name: 'Google One', color: '#4285F4', category: 'Outils', price: 20, currency: 'MAD' },
  { name: 'Dropbox', color: '#0061FF', category: 'Outils', price: 100, currency: 'MAD' },
  
  // Autre
  { name: 'Autre', color: '#6B7280', category: 'Autre', price: 0, currency: 'MAD' },
];

const CATEGORIES = [
  'Téléphonie',
  'Streaming', 
  'Utilitaires',
  'Divertissement',
  'Productivité',
  'Santé',
  'Outils',
  'Autre',
];
const fontWeights = TYPOGRAPHY.weights as Record<
  keyof typeof TYPOGRAPHY.weights,
  TextStyle['fontWeight']
>;

const AddSubscriptionScreen: React.FC<AddSubscriptionScreenProps> = ({
  navigation,
  route,
}) => {
  const { addSubscription, updateSubscription } = useSubscriptions();
  const editingSubscription = route?.params?.subscription;

  // Form state
  const [name, setName] = useState(editingSubscription?.name || '');
  const [amount, setAmount] = useState(editingSubscription?.amount?.toString() || '');
  const [currency, setCurrency] = useState(editingSubscription?.currency || 'MAD');
  const [frequency, setFrequency] = useState<Frequency>(
    editingSubscription?.frequency || 'monthly'
  );
  const [selectedBrand, setSelectedBrand] = useState(editingSubscription?.brand || '');
  const [category, setCategory] = useState(editingSubscription?.category || 'Streaming');
  const [nextPaymentDate, setNextPaymentDate] = useState<Date>(
    editingSubscription ? new Date(editingSubscription.nextPaymentDate) : new Date()
  );
  const [showDatePicker, setShowDatePicker] = useState(false);

  const selectedBrandColor = useMemo(() => {
    const brand = POPULAR_BRANDS.find((b) => b.name === selectedBrand);
    return brand?.color || '#6B7280';
  }, [selectedBrand]);

  // Quand on sélectionne une marque, on remplit automatiquement les champs
  const handleBrandSelect = (brandName: string) => {
    const brand = POPULAR_BRANDS.find((b) => b.name === brandName);
    if (brand) {
      setSelectedBrand(brand.name);
      setName(brand.name);
      setCategory(brand.category);
      setCurrency(brand.currency);
      if (brand.price > 0) {
        setAmount(brand.price.toString());
      }
    }
  };

  const handleDateChange = (event: any, date?: Date) => {
    if (date) {
      setNextPaymentDate(date);
    }
    setShowDatePicker(false);
  };

  const handleSaveSubscription = async () => {
    if (!name || !amount) {
      alert('Veuillez remplir tous les champs');
      return;
    }

    const parsedAmount = parseFloat(amount.replace(',', '.'));
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      alert('Montant invalide');
      return;
    }

    const subscription: Subscription = {
      id: editingSubscription?.id || generateId(),
      name,
      amount: parsedAmount,
      currency,
      frequency,
      nextPaymentDate,
      startDate: editingSubscription?.startDate || new Date(),
      brand: selectedBrand,
      category,
      isActive: true,
    };

    try {
      if (editingSubscription) {
        await updateSubscription(editingSubscription.id, subscription);
      } else {
        await addSubscription(subscription);
      }
      navigation?.goBack();
    } catch (error) {
      console.error('Erreur lors de la sauvegarde:', error);
      alert('Erreur lors de la sauvegarde');
    }
  };

  return (
    <LinearGradient
      colors={[COLORS.background.primary, COLORS.background.secondary]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={() => navigation?.goBack()}>
              <Ionicons
                name="chevron-back"
                size={28}
                color={COLORS.text.primary}
              />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>
              {editingSubscription ? 'Modifier' : 'Ajouter'} un abonnement
            </Text>
            <View style={{ width: 28 }} />
          </View>

          <ScrollView
            style={styles.scrollView}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {/* Brand Preview Card */}
            <LinearGradient
              colors={[`${selectedBrandColor}30`, `${selectedBrandColor}10`]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.previewCard}
            >
              <BlurView intensity={85} style={styles.previewBlur}>
                <View style={styles.previewContent}>
                  <View
                    style={[
                      styles.previewLogo,
                      { backgroundColor: `${selectedBrandColor}50` },
                    ]}
                  >
                    <Text style={[styles.previewText, { color: selectedBrandColor }]}>
                      {selectedBrand.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.previewName}>{name || 'Nom du service'}</Text>
                    <Text style={styles.previewCategory}>{category}</Text>
                  </View>
                </View>
              </BlurView>
            </LinearGradient>

            {/* Form Fields */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Informations</Text>

              {/* Name */}
              <BlurView intensity={80} style={styles.inputContainer}>
                <Text style={styles.label}>Nom du service *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="ex: Netflix, Spotify..."
                  placeholderTextColor={COLORS.text.muted}
                  value={name}
                  onChangeText={setName}
                  selectionColor={COLORS.accent}
                />
              </BlurView>

              {/* Amount */}
              <BlurView intensity={80} style={styles.inputContainer}>
                <Text style={styles.label}>Montant *</Text>
                <View style={styles.amountRow}>
                  <TextInput
                    style={[styles.input, styles.amountInput]}
                    placeholder="0.00"
                    placeholderTextColor={COLORS.text.muted}
                    value={amount}
                    onChangeText={setAmount}
                    keyboardType="decimal-pad"
                    selectionColor={COLORS.accent}
                  />
                  <View style={styles.currencySelector}>
                    <Text style={styles.currencyText}>{currency}</Text>
                  </View>
                </View>
              </BlurView>

              {/* Frequency */}
              <BlurView intensity={80} style={styles.inputContainer}>
                <Text style={styles.label}>Périodicité</Text>
                <View style={styles.frequencyGrid}>
                  {(['monthly', 'quarterly', 'annual', 'weekly'] as Frequency[]).map((freq) => (
                    <TouchableOpacity
                      key={freq}
                      onPress={() => setFrequency(freq)}
                      style={[
                        styles.frequencyButton,
                        frequency === freq && styles.frequencyButtonActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.frequencyText,
                          frequency === freq && styles.frequencyTextActive,
                        ]}
                      >
                        {freq === 'monthly'
                          ? 'Mensuel'
                          : freq === 'quarterly'
                          ? 'Trimestriel'
                          : freq === 'annual'
                          ? 'Annuel'
                          : 'Hebdo'}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </BlurView>

              {/* Date Picker */}
              <BlurView intensity={80} style={styles.inputContainer}>
                <Text style={styles.label}>Prochain prélèvement</Text>
                <TouchableOpacity
                  onPress={() => setShowDatePicker(true)}
                  style={styles.dateButton}
                >
                  <Ionicons
                    name="calendar"
                    size={18}
                    color={COLORS.accent}
                    style={{ marginRight: SPACING.md }}
                  />
                  <Text style={styles.dateText}>
                    {nextPaymentDate.toLocaleDateString('fr-FR')}
                  </Text>
                </TouchableOpacity>
              </BlurView>

              {showDatePicker && (
                <DateTimePicker
                  value={nextPaymentDate}
                  mode="date"
                  display="spinner"
                  onChange={handleDateChange}
                />
              )}
            </View>

            {/* Brand Selection */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Choisir un service</Text>
              <FlatList
                data={POPULAR_BRANDS}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    onPress={() => handleBrandSelect(item.name)}
                    style={[
                      styles.brandItem,
                      selectedBrand === item.name && styles.brandItemActive,
                    ]}
                  >
                    <View
                      style={[
                        styles.brandDot,
                        { backgroundColor: item.color },
                        selectedBrand === item.name && styles.brandDotActive,
                      ]}
                    />
                    <View style={styles.brandInfo}>
                      <Text style={styles.brandName}>{item.name}</Text>
                      <Text style={styles.brandCategory}>{item.category} • {item.price > 0 ? `${item.price} MAD` : 'Prix libre'}</Text>
                    </View>
                    {selectedBrand === item.name && (
                      <Ionicons
                        name="checkmark-circle"
                        size={22}
                        color={COLORS.accent}
                        style={{ marginLeft: 'auto' }}
                      />
                    )}
                  </TouchableOpacity>
                )}
                keyExtractor={(item) => item.name}
                scrollEnabled={false}
              />
            </View>

            {/* Category */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Catégorie</Text>
              <View style={styles.categoryGrid}>
                {CATEGORIES.map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    onPress={() => setCategory(cat)}
                    style={[
                      styles.categoryButton,
                      category === cat && styles.categoryButtonActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.categoryText,
                        category === cat && styles.categoryTextActive,
                      ]}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </ScrollView>

          {/* Save Button */}
          <BlurView intensity={90} style={styles.buttonContainer}>
            <TouchableOpacity
              onPress={handleSaveSubscription}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={[COLORS.accent, '#0891b2']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.saveButton}
              >
                <Text style={styles.saveButtonText}>
                  {editingSubscription ? 'Mettre à jour' : 'Ajouter'}
                </Text>
              </LinearGradient>
            </TouchableOpacity>
          </BlurView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
  },
  headerTitle: {
    fontSize: TYPOGRAPHY.sizes.xl,
    fontWeight: fontWeights.semibold,
    color: COLORS.text.primary,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    paddingBottom: 120,
  },
  previewCard: {
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.xl,
    overflow: 'hidden',
  },
  previewBlur: {
    padding: SPACING.xl,
  },
  previewContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  previewLogo: {
    width: 56,
    height: 56,
    borderRadius: BORDER_RADIUS.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.lg,
  },
  previewText: {
    fontSize: TYPOGRAPHY.sizes.xxl,
    fontWeight: fontWeights.bold,
  },
  previewName: {
    fontSize: TYPOGRAPHY.sizes.lg,
    fontWeight: fontWeights.semibold,
    color: COLORS.text.primary,
  },
  previewCategory: {
    fontSize: TYPOGRAPHY.sizes.sm,
    color: COLORS.text.tertiary,
    marginTop: SPACING.xs,
  },
  section: {
    marginBottom: SPACING.xl,
  },
  sectionTitle: {
    fontSize: TYPOGRAPHY.sizes.md,
    fontWeight: fontWeights.semibold,
    color: COLORS.text.primary,
    marginBottom: SPACING.md,
  },
  inputContainer: {
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  label: {
    fontSize: TYPOGRAPHY.sizes.sm,
    color: COLORS.text.secondary,
    marginBottom: SPACING.sm,
    fontWeight: fontWeights.medium,
  },
  input: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.md,
    fontWeight: fontWeights.normal,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  amountInput: {
    flex: 1,
  },
  currencySelector: {
    marginLeft: SPACING.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: 'rgba(0, 212, 255, 0.2)',
    borderRadius: BORDER_RADIUS.md,
  },
  currencyText: {
    color: COLORS.accent,
    fontWeight: fontWeights.semibold,
  },
  frequencyGrid: {
    flexDirection: 'row',
    gap: SPACING.md,
    flexWrap: 'wrap',
  },
  frequencyButton: {
    flex: 1,
    minWidth: '45%',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    alignItems: 'center',
  },
  frequencyButtonActive: {
    backgroundColor: 'rgba(0, 212, 255, 0.2)',
  },
  frequencyText: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.sm,
    fontWeight: fontWeights.medium,
  },
  frequencyTextActive: {
    color: COLORS.accent,
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.md,
  },
  dateText: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.md,
  },
  brandItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  brandItemActive: {
    backgroundColor: 'rgba(0, 212, 255, 0.15)',
  },
  brandDot: {
    width: 14,
    height: 14,
    borderRadius: BORDER_RADIUS.full,
    marginRight: SPACING.md,
  },
  brandDotActive: {
    width: 18,
    height: 18,
  },
  brandInfo: {
    flex: 1,
  },
  brandName: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.md,
    fontWeight: fontWeights.medium,
  },
  brandCategory: {
    color: COLORS.text.tertiary,
    fontSize: TYPOGRAPHY.sizes.sm,
    marginTop: 2,
  },
  categoryGrid: {
    flexDirection: 'row',
    gap: SPACING.md,
    flexWrap: 'wrap',
  },
  categoryButton: {
    flex: 1,
    minWidth: '43%',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    alignItems: 'center',
  },
  categoryButtonActive: {
    backgroundColor: 'rgba(0, 212, 255, 0.2)',
  },
  categoryText: {
    color: COLORS.text.secondary,
    fontSize: TYPOGRAPHY.sizes.sm,
    fontWeight: fontWeights.medium,
  },
  categoryTextActive: {
    color: COLORS.accent,
  },
  buttonContainer: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  saveButton: {
    paddingVertical: SPACING.lg,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonText: {
    color: COLORS.text.primary,
    fontSize: TYPOGRAPHY.sizes.md,
    fontWeight: fontWeights.semibold,
  },
});

export default AddSubscriptionScreen;
