import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  StatusBar,
  Image,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { PanditProfile, Puja } from '../../types';
import { api } from '../../api/client';
import { APP_IMAGES } from '../../theme/culturalAssets';
import { MASTER_PUJAS } from '../../data/pujaCatalogData';

interface PanditDetailScreenProps {
  pandit: PanditProfile;
  onBack: () => void;
  onBookPandit: (
    pandit: PanditProfile,
    selectedPuja?: Puja,
    kitTier?: 'NONE' | 'BASIC' | 'COMPLETE'
  ) => void;
}

// Default puja services with exact approved charges if API is loading or offline
const DEFAULT_PANDIT_PUJAS: Partial<Puja>[] = [
  {
    id: 'p-griha-pravesh',
    title: 'Griha Pravesh Puja',
    description: 'Vastu Shanti, Navgraha Havan, and auspicious new home entry rituals.',
    durationMinutes: 180,
    basePrice: 5100,
    category: { id: 'c1', name: 'Home Pooja', slug: 'home-pooja' },
  },
  {
    id: 'p-satyanarayan',
    title: 'Satyanarayan Katha',
    description: 'Lord Vishnu auspicious Katha, Shodashopachar, and Prasad Vitran.',
    durationMinutes: 120,
    basePrice: 2500,
    category: { id: 'c1', name: 'Home Pooja', slug: 'home-pooja' },
  },
  {
    id: 'p-vastu-shanti',
    title: 'Vastu Shanti Puja',
    description: 'Purification of architectural directions, Vastu Purush worship.',
    durationMinutes: 210,
    basePrice: 7100,
    category: { id: 'c1', name: 'Home Pooja', slug: 'home-pooja' },
  },
  {
    id: 'p-rudrabhishek',
    title: 'Rudrabhishek',
    description: 'Shiva Lingam panchamrit abhishek with Namakam Chamakam chanting.',
    durationMinutes: 90,
    basePrice: 3100,
    category: { id: 'c1', name: 'Home Pooja', slug: 'home-pooja' },
  },
  {
    id: 'p-ganesh-puja',
    title: 'Ganesh Puja',
    description: 'Obstacle remover puja, Atharvashirsha avartan and modak offering.',
    durationMinutes: 60,
    basePrice: 1500,
    category: { id: 'c1', name: 'Home Pooja', slug: 'home-pooja' },
  },
  {
    id: 'p-navgraha-shanti',
    title: 'Navgraha Shanti',
    description: 'Planetary pacification with Navgraha samidha havan and mantras.',
    durationMinutes: 150,
    basePrice: 5100,
    category: { id: 'c1', name: 'Home Pooja', slug: 'home-pooja' },
  },
  {
    id: 'p-lakshmi-puja',
    title: 'Lakshmi Puja',
    description: 'Goddess of wealth worship with Sri Sukta chanting and kamal gatta.',
    durationMinutes: 90,
    basePrice: 2500,
    category: { id: 'c1', name: 'Home Pooja', slug: 'home-pooja' },
  },
  {
    id: 'p-maha-mrityunjaya',
    title: 'Maha Mrityunjaya Jaap',
    description: 'Life protection, health, and negative energy warding jaap vidhi.',
    durationMinutes: 240,
    basePrice: 11000,
    category: { id: 'c2', name: 'Dosha Nivaran', slug: 'dosha-nivaran' },
  },
];

const PUJA_KIT_OPTIONS = [
  {
    id: 'NONE' as const,
    name: 'Without Samagri (सामग्री स्वतः आणणार)',
    price: 0,
    desc: 'Only Vedic Pandit Dakshina. Devotee prepares flowers, fruits, rice & ghee at home.',
    icon: 'hand-left-outline' as const,
  },
  {
    id: 'BASIC' as const,
    name: 'Basic Puja Kit (मूलभूत पूजा किट)',
    price: 1100,
    desc: '21 sacred essentials: Roli, Akshat, Janeu, Kalash, Kapur, Dhoop, Deep, Agarbatti, Supari.',
    icon: 'bag-check-outline' as const,
  },
  {
    id: 'COMPLETE' as const,
    name: 'Complete Vedic Kit (संपूर्ण वैदिक प्रीमियम किट)',
    price: 2100,
    desc: '45 pure items: All Basic items + Navgraha Samidha, Havan Sakalya, Pure Ghee, Peetal Diya.',
    icon: 'sparkles' as const,
  },
];

export const PanditDetailScreen: React.FC<PanditDetailScreenProps> = ({
  pandit,
  onBack,
  onBookPandit,
}) => {
  const insets = useSafeAreaInsets();
  const headerPaddingTop =
    Platform.OS === 'android'
      ? (StatusBar.currentHeight || 28) + 8
      : Math.max(insets.top, 20) + 6;

  const panditName =
    pandit.fullName ||
    (pandit.user
      ? `Pt. ${pandit.user.firstName} ${pandit.user.lastName || ''}`.trim()
      : 'Pt. Vedic Scholar');

  const [allPujas, setAllPujas] = useState<Puja[]>(MASTER_PUJAS);
  const [loadingPujas, setLoadingPujas] = useState(false);
  const [selectedPuja, setSelectedPuja] = useState<Puja | null>(
    MASTER_PUJAS.find((p) =>
      pandit.specializations?.some((s) => p.title.toLowerCase().includes(s.toLowerCase()))
    ) || MASTER_PUJAS[0]
  );
  const [selectedKitTier, setSelectedKitTier] = useState<'NONE' | 'BASIC' | 'COMPLETE'>('BASIC');

  // Load backend pujas from PostgreSQL API
  useEffect(() => {
    let isMounted = true;
    const fetchPujas = async () => {
      try {
        setLoadingPujas(true);
        const res = await api.getPujas().catch(() => []);
        if (isMounted) {
          if (Array.isArray(res) && res.length > 0) {
            setAllPujas(res);
            // Pre-select first matching specialization puja or first puja
            const match = res.find((p) =>
              pandit.specializations?.some((s) =>
                p.title.toLowerCase().includes(s.toLowerCase())
              )
            );
            setSelectedPuja(match || res[0]);
          } else {
            setAllPujas(DEFAULT_PANDIT_PUJAS as Puja[]);
            setSelectedPuja(DEFAULT_PANDIT_PUJAS[0] as Puja);
          }
        }
      } catch (e) {
        if (isMounted) {
          setAllPujas(DEFAULT_PANDIT_PUJAS as Puja[]);
          setSelectedPuja(DEFAULT_PANDIT_PUJAS[0] as Puja);
        }
      } finally {
        if (isMounted) setLoadingPujas(false);
      }
    };

    fetchPujas();
    return () => {
      isMounted = false;
    };
  }, [pandit]);

  // Pricing calculations
  const pujaPrice = Number(selectedPuja?.basePrice || pandit.basePrice || 2500);
  const kitOption = PUJA_KIT_OPTIONS.find((k) => k.id === selectedKitTier);
  const kitPrice = kitOption ? kitOption.price : 1100;
  const totalAmount = pujaPrice + kitPrice;

  return (
    <View style={styles.safe}>
      {/* Top Bar */}
      <View style={[styles.topBar, { paddingTop: headerPaddingTop }]}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={24} color={colors.secondary} />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Pandit Profile & Booking</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            {pandit.avatarUrl ? (
              <Image
                source={{ uri: pandit.avatarUrl }}
                style={styles.avatarImg}
                resizeMode="cover"
              />
            ) : (
              <Image
                source={APP_IMAGES.panditAvatar}
                style={styles.avatarImg}
                resizeMode="contain"
              />
            )}
          </View>

          <Text style={styles.name}>{panditName}</Text>

          <View style={styles.verifiedBadge}>
            <Ionicons name="shield-checkmark" size={14} color="#166534" />
            <Text style={styles.verifiedText}>DevSutra Certified Vedic Purohit</Text>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statVal}>{pandit.experienceYears || 15}+ Yrs</Text>
              <Text style={styles.statLabel}>Experience</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                <Ionicons name="star" size={14} color="#D97706" />
                <Text style={styles.statVal}>{pandit.rating || '4.9'}</Text>
              </View>
              <Text style={styles.statLabel}>{pandit.totalReviews || 24}+ Reviews</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <Text style={styles.statVal}>{pandit.city || 'Pune'}</Text>
              <Text style={styles.statLabel}>{pandit.state || 'Maharashtra'}</Text>
            </View>
          </View>
        </View>

        {/* Vedic Qualifications & Lineage Card */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <Ionicons name="ribbon-outline" size={18} color={colors.primary} />
            <Text style={styles.sectionHeading}>Vedic Qualifications & Lineage (गुरुकुल व शिक्षण)</Text>
          </View>
          <Text style={styles.bodyText}>
            {pandit.bio ||
              'वेद मूर्ती • संपूर्ण शुक्ल यजुर्वेद संहिता, कर्मकांड व षोडशोपचार विधी पारंगत. काशी व नाशिक गुरुकुल परंपरेनुसार शुद्ध मंत्रोच्चार व प्रामाणिक पौरोहित्य.'}
          </Text>

          {/* Languages Chanted */}
          <View style={styles.chipsRow}>
            {(pandit.languages || ['मराठी (Marathi)', 'संस्कृत (Sanskrit)', 'हिंदी (Hindi)']).map((lang, idx) => (
              <View key={idx} style={styles.chip}>
                <Ionicons name="chatbubble-ellipses-outline" size={12} color={colors.secondary} />
                <Text style={styles.chipText}>{lang}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Section 1: Choose Puja Performed by this Pandit */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <Ionicons name="flame" size={18} color="#D97706" />
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionHeading}>Pujas Performed & Dakshina</Text>
              <Text style={styles.sectionSub}>या पुरोहितांकडील पूजा निवडा व दक्षिणा पहा</Text>
            </View>
          </View>

          {loadingPujas ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={styles.loadingText}>पंडितजींच्या पूजा लोड होत आहेत...</Text>
            </View>
          ) : (
            <View style={styles.pujasGrid}>
              {allPujas.slice(0, 10).map((puja) => {
                const isSelected = selectedPuja?.id === puja.id;
                return (
                  <TouchableOpacity
                    key={puja.id}
                    style={[styles.pujaOptionCard, isSelected && styles.pujaOptionCardSelected]}
                    onPress={() => setSelectedPuja(puja)}
                    activeOpacity={0.8}
                  >
                    <View style={styles.pujaOptionTop}>
                      <View style={{ flex: 1, paddingRight: 8 }}>
                        <Text style={[styles.pujaOptionTitle, isSelected && styles.pujaOptionTitleSelected]}>
                          {puja.title}
                        </Text>
                        <Text style={styles.pujaOptionDesc} numberOfLines={2}>
                          {puja.description || 'शास्त्रोक्त विधी व वैदिक मंत्रोच्चार'}
                        </Text>
                      </View>
                      <View style={styles.radioCircle}>
                        {isSelected && <View style={styles.radioFill} />}
                      </View>
                    </View>

                    <View style={styles.pujaOptionBottom}>
                      <View style={styles.durationPill}>
                        <Ionicons name="time-outline" size={12} color="#78350F" />
                        <Text style={styles.durationText}>{puja.durationMinutes || 120} mins</Text>
                      </View>
                      <Text style={styles.pujaOptionPrice}>₹{puja.basePrice?.toLocaleString('en-IN')}</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>

        {/* Section 2: Puja Kit Selection */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <Ionicons name="basket-outline" size={18} color="#059669" />
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionHeading}>Select Puja Kit (सामग्री किट निवडा)</Text>
              <Text style={styles.sectionSub}>१००% शुद्ध, प्रमाणित व पॅक केलेली पूजा सामग्री</Text>
            </View>
          </View>

          <View style={styles.kitList}>
            {PUJA_KIT_OPTIONS.map((kit) => {
              const isSelected = selectedKitTier === kit.id;
              return (
                <TouchableOpacity
                  key={kit.id}
                  style={[styles.kitCard, isSelected && styles.kitCardSelected]}
                  onPress={() => setSelectedKitTier(kit.id)}
                  activeOpacity={0.8}
                >
                  <View style={styles.kitHeaderRow}>
                    <View style={styles.kitTitleRow}>
                      <Ionicons
                        name={kit.icon}
                        size={18}
                        color={isSelected ? colors.primary : '#6B584E'}
                      />
                      <Text style={[styles.kitName, isSelected && styles.kitNameSelected]}>
                        {kit.name}
                      </Text>
                    </View>
                    <Text style={[styles.kitPrice, isSelected && styles.kitPriceSelected]}>
                      {kit.price === 0 ? 'मोफत / ₹०' : `+₹${kit.price.toLocaleString('en-IN')}`}
                    </Text>
                  </View>
                  <Text style={styles.kitDesc}>{kit.desc}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Fee Breakdown Summary */}
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Dakshina & Fee Breakdown (दक्षिणा तपशील)</Text>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>
              {selectedPuja ? selectedPuja.title : 'Selected Puja Dakshina'}
            </Text>
            <Text style={styles.summaryValue}>₹{pujaPrice.toLocaleString('en-IN')}</Text>
          </View>

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>
              {kitOption ? kitOption.name : 'Puja Kit'}
            </Text>
            <Text style={styles.summaryValue}>
              {kitPrice === 0 ? '₹० (Devotee Arranging)' : `₹${kitPrice.toLocaleString('en-IN')}`}
            </Text>
          </View>

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>DevSutra Purohit Assurance</Text>
            <Text style={[styles.summaryValue, { color: '#15803D' }]}>FREE (₹०)</Text>
          </View>

          <View style={styles.summaryDivider} />

          <View style={styles.summaryTotalRow}>
            <Text style={styles.summaryTotalLabel}>Total Dakshina (एकूण रक्कम)</Text>
            <Text style={styles.summaryTotalValue}>₹{totalAmount.toLocaleString('en-IN')}</Text>
          </View>
        </View>

        {/* Identity & Vedic Guarantee Banner */}
        <View style={styles.assuranceCard}>
          <Ionicons name="shield-checkmark" size={24} color="#15803D" />
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={styles.assuranceTitle}>DevSutra 100% Gurukul Guarantee</Text>
            <Text style={styles.assuranceSubtitle}>
              Verified Identity, Gurukul Vedic scholar, on-time arrival & complete sacred Shodashopachar rituals.
            </Text>
          </View>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Bottom Sticky Action Bar */}
      <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <View>
          <Text style={styles.bottomLabel}>
            {selectedPuja ? selectedPuja.title : 'Total Dakshina'}
          </Text>
          <Text style={styles.bottomPrice}>₹{totalAmount.toLocaleString('en-IN')}</Text>
        </View>
        <TouchableOpacity
          style={styles.bookCtaBtn}
          activeOpacity={0.88}
          onPress={() => onBookPandit(pandit, selectedPuja || undefined, selectedKitTier)}
        >
          <Text style={styles.bookCtaText}>Book with {panditName.split(' ')[0] || 'Pandit'}</Text>
          <Ionicons name="arrow-forward" size={16} color={colors.textWhite} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#FBF8F3',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#EDE3D5',
  },
  backBtn: {
    padding: 6,
  },
  topBarTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.primary,
  },
  content: {
    padding: 16,
    paddingBottom: 100,
  },
  profileCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#EFE3D3',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#FFF4E5',
    borderWidth: 2,
    borderColor: '#FBD38D',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  name: {
    fontSize: 18,
    fontWeight: '800',
    color: '#26201E',
    marginTop: 10,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F0FDF4',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 20,
    marginTop: 6,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  verifiedText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#15803D',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#F5ECE1',
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statVal: {
    fontSize: 14,
    fontWeight: '700',
    color: '#3B2F2F',
  },
  statLabel: {
    fontSize: 10,
    color: '#8C7A6B',
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 24,
    backgroundColor: '#EBDCCB',
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#EFE3D3',
    marginBottom: 14,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  sectionHeading: {
    fontSize: 14,
    fontWeight: '700',
    color: '#26201E',
  },
  sectionSub: {
    fontSize: 11,
    color: '#8C7A6B',
    marginTop: 1,
  },
  bodyText: {
    fontSize: 13,
    lineHeight: 20,
    color: '#554740',
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FAF5EE',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#EFE3D3',
  },
  chipText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#554740',
  },
  loadingBox: {
    paddingVertical: 20,
    alignItems: 'center',
    gap: 8,
  },
  loadingText: {
    fontSize: 12,
    color: '#8C7A6B',
  },
  pujasGrid: {
    gap: 10,
    marginTop: 6,
  },
  pujaOptionCard: {
    backgroundColor: '#FCFAF7',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#EFE3D3',
  },
  pujaOptionCardSelected: {
    backgroundColor: '#FFFDF9',
    borderColor: colors.primary,
    borderWidth: 1.5,
  },
  pujaOptionTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  pujaOptionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#26201E',
  },
  pujaOptionTitleSelected: {
    color: colors.primary,
  },
  pujaOptionDesc: {
    fontSize: 11,
    color: '#7C6B5E',
    marginTop: 2,
    lineHeight: 16,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  radioFill: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.primary,
  },
  pujaOptionBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F5ECE1',
  },
  durationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  durationText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#78350F',
  },
  pujaOptionPrice: {
    fontSize: 14,
    fontWeight: '800',
    color: '#26201E',
  },
  kitList: {
    gap: 10,
    marginTop: 6,
  },
  kitCard: {
    backgroundColor: '#FCFAF7',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#EFE3D3',
  },
  kitCardSelected: {
    backgroundColor: '#FFFDF9',
    borderColor: '#059669',
    borderWidth: 1.5,
  },
  kitHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  kitTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    paddingRight: 8,
  },
  kitName: {
    fontSize: 12,
    fontWeight: '700',
    color: '#3B2F2F',
  },
  kitNameSelected: {
    color: '#059669',
  },
  kitPrice: {
    fontSize: 13,
    fontWeight: '800',
    color: '#554740',
  },
  kitPriceSelected: {
    color: '#059669',
  },
  kitDesc: {
    fontSize: 11,
    color: '#7C6B5E',
    marginTop: 4,
    lineHeight: 16,
  },
  summaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#EBDCCB',
    marginBottom: 14,
  },
  summaryTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#26201E',
    marginBottom: 10,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  summaryLabel: {
    fontSize: 12,
    color: '#7C6B5E',
    flex: 1,
    paddingRight: 10,
  },
  summaryValue: {
    fontSize: 12,
    fontWeight: '600',
    color: '#3B2F2F',
  },
  summaryDivider: {
    height: 1,
    backgroundColor: '#F5ECE1',
    marginVertical: 8,
  },
  summaryTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 2,
  },
  summaryTotalLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: '#26201E',
  },
  summaryTotalValue: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.primary,
  },
  assuranceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#BBF7D0',
    marginBottom: 14,
  },
  assuranceTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#15803D',
  },
  assuranceSubtitle: {
    fontSize: 11,
    color: '#166534',
    marginTop: 2,
    lineHeight: 16,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#EDE3D5',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 8,
  },
  bottomLabel: {
    fontSize: 11,
    color: '#8C7A6B',
    maxWidth: 160,
  },
  bottomPrice: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.primary,
  },
  bookCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  bookCtaText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
