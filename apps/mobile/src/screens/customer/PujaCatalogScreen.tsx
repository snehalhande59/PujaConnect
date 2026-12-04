import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  Dimensions,
  Platform,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { Puja, PujaCategory } from '../../types';
import { api } from '../../api/client';
import { useLanguage } from '../../context/LanguageContext';
import { MASTER_CATEGORIES, MASTER_PUJAS } from '../../data/pujaCatalogData';

interface PujaCatalogScreenProps {
  onOpenDrawer?: () => void;
  onOpenNotifications?: () => void;
  onSelectCity?: () => void;
  selectedCity?: string;
  onSelectPuja: (puja: Puja) => void;
  initialCategory?: string;
}

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 44) / 2;

const DEFAULT_CATEGORIES = [
  'All Pujas',
  'Home Pooja',
  'Dosha Nivaran',
  'Vivah & Sanskar',
  'Havan & Special Pooja',
  'Festival & Daily Pooja',
];

export const PujaCatalogScreen: React.FC<PujaCatalogScreenProps> = ({
  onOpenDrawer,
  onOpenNotifications,
  onSelectCity,
  selectedCity = 'Pune',
  onSelectPuja,
  initialCategory = 'All Pujas',
}) => {
  const { t } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [categoriesList, setCategoriesList] = useState<PujaCategory[]>(MASTER_CATEGORIES);
  const [pujas, setPujas] = useState<Puja[]>(MASTER_PUJAS);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const insets = useSafeAreaInsets();
  const headerPaddingTop = Platform.OS === 'android'
    ? (StatusBar.currentHeight || 28) + 8
    : Math.max(insets.top, 20) + 6;

  // Load Categories & Pujas from Database via API
  const loadCatalogData = async () => {
    try {
      setLoading(true);
      const [catsRes, pujasRes] = await Promise.all([
        api.getCategories().catch(() => []),
        api.getPujas().catch(() => []),
      ]);

      if (catsRes && catsRes.length > 0) {
        setCategoriesList(catsRes);
      }
      if (pujasRes && pujasRes.length > 0) {
        setPujas(pujasRes);
      }
    } catch (err) {
      console.warn('Error loading puja catalog:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadCatalogData();
  }, []);

  useEffect(() => {
    if (initialCategory) {
      setSelectedCategory(initialCategory);
    }
  }, [initialCategory]);

  // Filter pujas based on selected category & search query
  const filteredPujas = pujas.filter((item) => {
    const q = searchQuery.trim().toLowerCase();
    const titleMatch = (item.title || '').toLowerCase().includes(q);
    const marathiMatch = String((item as any).titleMr || '').toLowerCase().includes(q);
    const descMatch = (item.description || '').toLowerCase().includes(q);
    const matchesSearch = !q || titleMatch || marathiMatch || descMatch;

    if (!matchesSearch) return false;

    if (selectedCategory === 'All Pujas') return true;

    const categoryName = item.category?.name || '';
    if (categoryName.toLowerCase() === selectedCategory.toLowerCase()) {
      return true;
    }

    const normalizedCat = selectedCategory.toLowerCase().replace(/[^a-z0-9]/g, '');
    const itemCatNorm = categoryName.toLowerCase().replace(/[^a-z0-9]/g, '');
    return itemCatNorm.includes(normalizedCat) || normalizedCat.includes(itemCatNorm);
  });

  const dynamicCategoryPills = [
    'All Pujas',
    ...Array.from(
      new Set([
        ...categoriesList.map((c) => c.name).filter(Boolean),
        ...pujas.map((p) => p.category?.name).filter((n): n is string => Boolean(n)),
      ]),
    ),
  ];

  return (
    <View style={styles.safe}>
      {/* Top App Header */}
      <View style={[styles.header, { paddingTop: headerPaddingTop }]}>
        <TouchableOpacity style={styles.menuBtn} onPress={onOpenDrawer} activeOpacity={0.7}>
          <View style={styles.hamburgerContainer}>
            <View style={styles.hamburgerBar} />
            <View style={styles.hamburgerBar} />
            <View style={styles.hamburgerBar} />
          </View>
        </TouchableOpacity>

        <TouchableOpacity style={styles.locationSelector} onPress={onSelectCity} activeOpacity={0.7}>
          <Ionicons name="location" size={17} color={colors.primary} />
          <Text style={styles.locationText}>{selectedCity}</Text>
          <Ionicons name="chevron-down" size={14} color={colors.primary} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.bellBtn} onPress={onOpenNotifications} activeOpacity={0.7}>
          <Ionicons name="notifications-outline" size={24} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Marketplace Banner */}
        <View style={styles.marketBanner}>
          <View style={{ flex: 1 }}>
            <View style={styles.marketTag}>
              <Ionicons name="shield-checkmark" size={12} color="#B45309" />
              <Text style={styles.marketTagText}>100% Shastric Vidhi</Text>
            </View>
            <Text style={styles.marketTitle}>Pooja Services</Text>
            <Text style={styles.marketSub}>
              {pujas.length} Authentic Maharashtra Vedic &amp; Traditional Pujas
            </Text>
          </View>
          <View style={styles.marketIconCircle}>
            <Ionicons name="flame" size={26} color="#EA580C" />
          </View>
        </View>

        {/* Search Bar */}
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color="#8C7A70" style={{ marginRight: 8 }} />
          <TextInput
            style={styles.searchInput}
            placeholder={t('catalog_search_placeholder')}
            placeholderTextColor="#8C7A70"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color="#8C7A70" />
            </TouchableOpacity>
          )}
        </View>

        {/* Category Filter Pills (All Pujas + DB Categories) */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryPillsScroll}
        >
          {dynamicCategoryPills.map((cat) => {
            const isSelected = selectedCategory === cat;
            return (
              <TouchableOpacity
                key={cat}
                style={[styles.categoryPill, isSelected && styles.categoryPillActive]}
                onPress={() => setSelectedCategory(cat)}
                activeOpacity={0.8}
              >
                <Text style={[styles.categoryPillText, isSelected && styles.categoryPillTextActive]}>
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Loading Indicator */}
        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={styles.loadingText}>Loading sacred rituals from PostgreSQL...</Text>
          </View>
        )}

        {/* Empty State */}
        {!loading && filteredPujas.length === 0 && (
          <View style={styles.emptyContainer}>
            <Ionicons name="search" size={40} color="#D1C7BD" />
            <Text style={styles.emptyTitle}>No Pujas Found</Text>
            <Text style={styles.emptySub}>Try searching with a different name or select "All Pujas"</Text>
            <TouchableOpacity
              style={styles.resetFilterBtn}
              onPress={() => {
                setSelectedCategory('All Pujas');
                setSearchQuery('');
              }}
            >
              <Text style={styles.resetFilterBtnText}>Show All Pujas</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* 2-Column Responsive Grid of Puja Cards */}
        {!loading && filteredPujas.length > 0 && (
          <View style={styles.gridContainer}>
            {filteredPujas.map((item) => {
              const basePriceNum = Number(item.basePrice) || 2500;
              const formattedPrice = `₹${basePriceNum.toLocaleString('en-IN')}`;
              const durationHrs = Math.round((item.durationMinutes || 120) / 60);

              return (
                <TouchableOpacity
                  key={item.id}
                  style={styles.card}
                  activeOpacity={0.88}
                  onPress={() => onSelectPuja(item)}
                >
                  {/* Puja Thumbnail / Visual Header */}
                  <View style={styles.cardHeaderBox}>
                    <View style={styles.pujaSymbolCircle}>
                      <Ionicons name="flame" size={20} color="#EA580C" />
                    </View>
                    <View style={styles.durationBadge}>
                      <Ionicons name="time-outline" size={11} color="#B45309" />
                      <Text style={styles.durationBadgeText}>{durationHrs} hrs</Text>
                    </View>
                  </View>

                  {/* Category Tag */}
                  {item.category?.name && (
                    <View style={styles.cardCategoryBadge}>
                      <Text style={styles.cardCategoryText} numberOfLines={1}>
                        {item.category.name}
                      </Text>
                    </View>
                  )}

                  {/* Title & Description */}
                  <View style={styles.cardInfo}>
                    <Text style={styles.pujaName} numberOfLines={2}>
                      {item.title}
                    </Text>

                    <Text style={styles.pujaDesc} numberOfLines={2}>
                      {item.description}
                    </Text>

                    {/* Features row */}
                    <View style={styles.featuresRow}>
                      <View style={styles.featureItem}>
                        <Ionicons name="bag-check" size={12} color="#059669" />
                        <Text style={styles.featureText}>Kit Available</Text>
                      </View>
                      <View style={styles.featureItem}>
                        <Ionicons name="checkmark-circle" size={12} color="#2563EB" />
                        <Text style={styles.featureText}>Vedic Pandit</Text>
                      </View>
                    </View>

                    {/* Price and Book CTA */}
                    <View style={styles.priceRow}>
                      <View>
                        <Text style={styles.priceLabel}>Starting from</Text>
                        <Text style={styles.currentPrice}>{formattedPrice}</Text>
                      </View>
                      <View style={styles.bookBtn}>
                        <Text style={styles.bookBtnText}>Book</Text>
                        <Ionicons name="chevron-forward" size={13} color="#FFFFFF" />
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#FFF8EC',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 10,
    backgroundColor: '#FFF8EC',
    borderBottomWidth: 1,
    borderBottomColor: '#F0E2D0',
  },
  menuBtn: {
    padding: 6,
    justifyContent: 'center',
    alignItems: 'center',
    height: 36,
    width: 36,
  },
  hamburgerContainer: {
    justifyContent: 'space-between',
    height: 16,
    width: 22,
  },
  hamburgerBar: {
    width: 22,
    height: 2.5,
    backgroundColor: colors.primary,
    borderRadius: 2,
  },
  locationSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  locationText: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.primary,
  },
  bellBtn: {
    padding: 6,
    height: 36,
    width: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 14,
    paddingBottom: 40,
  },
  marketBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    borderRadius: 14,
    padding: 14,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  marketTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
    marginBottom: 4,
  },
  marketTagText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#B45309',
  },
  marketTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.primary,
  },
  marketSub: {
    fontSize: 11,
    color: '#7C6B5E',
    marginTop: 2,
  },
  marketIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFEDD5',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#EBDCCB',
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#382820',
    padding: 0,
  },
  categoryPillsScroll: {
    paddingVertical: 12,
    gap: 8,
  },
  categoryPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8DAC8',
  },
  categoryPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  categoryPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B584E',
  },
  categoryPillTextActive: {
    color: '#FFFFFF',
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    gap: 8,
  },
  loadingText: {
    fontSize: 12,
    color: '#8A7A70',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#4A3B32',
    marginTop: 8,
  },
  emptySub: {
    fontSize: 12,
    color: '#8A7A70',
    marginTop: 4,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  resetFilterBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
    marginTop: 14,
  },
  resetFilterBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 4,
  },
  card: {
    width: CARD_WIDTH,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#EDE0CB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
  },
  cardHeaderBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 6,
    backgroundColor: '#FFFDF9',
  },
  pujaSymbolCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFF7ED',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#FED7AA',
  },
  durationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
  },
  durationBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#B45309',
  },
  cardCategoryBadge: {
    paddingHorizontal: 12,
    paddingTop: 2,
  },
  cardCategoryText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#9C2A2A',
    textTransform: 'uppercase',
  },
  cardInfo: {
    padding: 12,
    flex: 1,
    justifyContent: 'space-between',
  },
  pujaName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#26201E',
    lineHeight: 18,
    minHeight: 36,
  },
  pujaDesc: {
    fontSize: 10,
    color: '#7C6B5E',
    lineHeight: 14,
    marginTop: 4,
    minHeight: 28,
  },
  featuresRow: {
    flexDirection: 'column',
    gap: 3,
    marginTop: 8,
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: '#F5ECE1',
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  featureText: {
    fontSize: 9,
    fontWeight: '600',
    color: '#554740',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#EDE0CB',
  },
  priceLabel: {
    fontSize: 8,
    color: '#8A7A70',
    fontWeight: '600',
  },
  currentPrice: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.primary,
  },
  bookBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  bookBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
