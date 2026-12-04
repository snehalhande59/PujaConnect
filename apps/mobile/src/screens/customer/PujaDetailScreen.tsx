import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { api } from '../../api/client';
import { useLanguage } from '../../context/LanguageContext';
import { Puja, PujaKit } from '../../types';

interface PujaDetailScreenProps {
  puja: Puja;
  recommendationLogId?: string;
  onBack: () => void;
  onBookNow: (puja: Puja, selectedKitId?: string, recommendationLogId?: string) => void;
}

export const PujaDetailScreen: React.FC<PujaDetailScreenProps> = ({
  puja: initialPuja,
  recommendationLogId,
  onBack,
  onBookNow,
}) => {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const headerPaddingTop =
    Platform.OS === 'android'
      ? (StatusBar.currentHeight || 28) + 8
      : Math.max(insets.top, 20) + 6;

  const [puja, setPuja] = useState<Puja>(initialPuja);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [muhurat, setMuhurat] = useState<any>(null);
  const [selectedKitId, setSelectedKitId] = useState<string | undefined>(() => {
    const kits = initialPuja.kits || [];
    return (kits.find((k) => k.isAvailable && k.kitType === 'BASIC') || kits[0])?.id;
  });

  useEffect(() => {
    const lookupKey = initialPuja.slug || initialPuja.id;
    if (!lookupKey) return;
    let active = true;
    setLoadingDetail(true);
    api
      .getPujaDetails(lookupKey)
      .then((detail) => {
        if (!active || !detail) return;
        setPuja(detail);
        const kits = detail.kits || [];
        if (kits.length > 0 && !selectedKitId) {
          const def = kits.find((k) => k.isAvailable && k.kitType === 'BASIC') || kits[0];
          setSelectedKitId(def?.id);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingDetail(false);
      });
    api
      .getPujaMuhurat('Pune')
      .then((m) => {
        if (active && m) setMuhurat(m);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [initialPuja.id, initialPuja.slug]);

  const kits: PujaKit[] = Array.isArray(puja.kits) ? puja.kits : [];
  const vidhiSteps = (puja.vidhi || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  return (
    <View style={styles.safe}>
      {/* Top Bar */}
      <View style={[styles.topBar, { paddingTop: headerPaddingTop, height: 50 + headerPaddingTop }]}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={24} color={colors.primary} />
        </TouchableOpacity>
        <Text style={styles.topBarTitle} numberOfLines={1}>
          {puja.title}
        </Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Hero Card */}
        <View style={styles.heroCard}>
          <View style={styles.heroIconCircle}>
            <Ionicons name="flame" size={44} color={colors.gold} />
          </View>
          <Text style={styles.heroTitle}>{puja.title}</Text>
          <Text style={styles.categoryName}>
            {puja.category?.name || 'Sacred Vedic Sanskar'}
          </Text>

          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Ionicons name="time-outline" size={16} color={colors.secondary} />
              <Text style={styles.statLabel}>Duration</Text>
              <Text style={styles.statValue}>{puja.durationMinutes || 120} Mins</Text>
            </View>

            <View style={styles.statDivider} />

            <View style={styles.statBox}>
              <Ionicons name="cash-outline" size={16} color={colors.primary} />
              <Text style={styles.statLabel}>Base Charges</Text>
              <Text style={styles.statValue}>₹{Number(puja.basePrice).toLocaleString('en-IN')}</Text>
            </View>

            <View style={styles.statDivider} />

            <View style={styles.statBox}>
              <Ionicons name="shield-checkmark-outline" size={16} color="#166534" />
              <Text style={styles.statLabel}>Vedic Vidhi</Text>
              <Text style={styles.statValue}>Verified</Text>
            </View>
          </View>
        </View>

        {loadingDetail && (
          <View style={styles.syncRow}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={styles.syncText}>Syncing configured kits & Vidhi...</Text>
          </View>
        )}

        {/* Description & Significance */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionHeading}>{t('detail_title')}</Text>
          <Text style={styles.bodyText}>{puja.description}</Text>
          {Array.isArray(puja.availableLocations) && puja.availableLocations.length > 0 && (
            <Text style={styles.locationMeta}>
              {t('detail_locations')}: {puja.availableLocations.join(', ')}
            </Text>
          )}
        </View>

        {/* Live Panchang & Muhurat */}
        {muhurat && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionHeading}>
              🪔 Today&apos;s Panchang &amp; Muhurat ({muhurat.city})
            </Text>
            <Text style={styles.bodyText}>
              Date: {muhurat.date} • {muhurat.timezone}
            </Text>
            <Text style={styles.bodyText}>
              Tithi: {muhurat.tithi} ({muhurat.paksha}) • Nakshatra: {muhurat.nakshatra}
            </Text>
            <Text style={styles.bodyText}>
              Sunrise: {muhurat.sunrise} • Sunset: {muhurat.sunset} • Rahu Kaal: {muhurat.rahuKaal}
            </Text>
            {muhurat.verificationNote && (
              <Text style={[styles.locationMeta, { marginTop: 6 }]}>
                {muhurat.verificationNote}
              </Text>
            )}
          </View>
        )}

        {/* Vidhi */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionHeading}>{t('detail_vidhi')}</Text>
          {vidhiSteps.length > 0 ? (
            <View style={styles.stepsList}>
              {vidhiSteps.map((stepText, idx) => (
                <View key={idx} style={styles.stepItem}>
                  <View style={styles.stepDot}>
                    <Text style={styles.stepNum}>{idx + 1}</Text>
                  </View>
                  <View style={styles.stepContent}>
                    <Text style={styles.stepTitle}>{stepText.replace(/^\d+\.\s*/, '')}</Text>
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.stepsList}>
              {[
                'Sankalpa & Kalash Sthapana',
                'Ganesh & Navgraha Avahanam',
                'Shodashopachara Pujan & Mantra Japa',
                'Sacred Havan & Maha Aarti',
              ].map((stepText, idx) => (
                <View key={idx} style={styles.stepItem}>
                  <View style={styles.stepDot}>
                    <Text style={styles.stepNum}>{idx + 1}</Text>
                  </View>
                  <View style={styles.stepContent}>
                    <Text style={styles.stepTitle}>{stepText}</Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Required Samagri Checklist */}
        {Array.isArray(puja.requiredSamagri) && puja.requiredSamagri.length > 0 && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionHeading}>Required Samagri</Text>
            <View style={styles.chipsWrap}>
              {puja.requiredSamagri.map((item, idx) => (
                <View key={idx} style={styles.samagriChip}>
                  <Text style={styles.samagriChipText}>{item}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Configured Puja Kits */}
        {kits.length > 0 && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionHeading}>
              {t('detail_select_kit')} ({kits.length})
            </Text>
            <Text style={styles.kitSubtext}>
              Only kits configured for {puja.title} in the database are displayed.
            </Text>
            {kits.map((kit) => {
              const active = selectedKitId === kit.id;
              const items = Array.isArray(kit.includedItems) ? kit.includedItems : [];
              return (
                <TouchableOpacity
                  key={kit.id}
                  disabled={!kit.isAvailable}
                  onPress={() => setSelectedKitId(kit.id)}
                  style={[
                    styles.kitOption,
                    active && styles.kitOptionActive,
                    !kit.isAvailable && { opacity: 0.5 },
                  ]}
                  activeOpacity={0.85}
                >
                  <View style={styles.kitHeaderRow}>
                    <Text style={styles.kitName}>{kit.name}</Text>
                    <Text style={styles.kitPrice}>
                      {Number(kit.price) === 0
                        ? '₹0'
                        : `+₹${Number(kit.price).toLocaleString('en-IN')}`}
                    </Text>
                  </View>
                  {kit.description ? (
                    <Text style={styles.kitDesc}>{kit.description}</Text>
                  ) : null}
                  {items.length > 0 && (
                    <Text style={styles.kitItemsText}>
                      Includes:{' '}
                      {items
                        .map((i: any) =>
                          typeof i === 'string' ? i : `${i.name} (${i.quantity || '1'})`,
                        )
                        .join(', ')}
                    </Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Bottom Sticky Action Bar */}
      <View style={styles.bottomBar}>
        <View>
          <Text style={styles.bottomLabel}>Base Puja Charge</Text>
          <Text style={styles.bottomPrice}>
            ₹{Number(puja.basePrice).toLocaleString('en-IN')}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.bookCtaBtn}
          onPress={() => onBookNow(puja, selectedKitId, recommendationLogId)}
        >
          <Text style={styles.bookCtaText}>{t('detail_book_cta')}</Text>
          <Ionicons name="arrow-forward" size={16} color={colors.textWhite} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.backgroundDark,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 8,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  backBtn: {
    padding: 6,
  },
  topBarTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    flex: 1,
    textAlign: 'center',
  },
  content: {
    padding: 16,
    paddingBottom: 95,
  },
  heroCard: {
    backgroundColor: colors.primaryDark,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 14,
  },
  heroIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  heroTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.textWhite,
    textAlign: 'center',
  },
  categoryName: {
    fontSize: 13,
    color: colors.goldLight,
    marginTop: 4,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginTop: 18,
    width: '100%',
    justifyContent: 'space-between',
  },
  statBox: {
    alignItems: 'center',
    flex: 1,
  },
  statLabel: {
    fontSize: 10,
    color: colors.textSecondary,
    marginTop: 2,
  },
  statValue: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: colors.borderLight,
  },
  syncRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
    justifyContent: 'center',
  },
  syncText: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '600',
  },
  sectionCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 8,
  },
  bodyText: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  locationMeta: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
    marginTop: 8,
  },
  stepsList: {
    gap: 10,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.backgroundLight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.primary,
  },
  stepNum: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  stepContent: {
    flex: 1,
    marginLeft: 12,
  },
  stepTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  samagriChip: {
    backgroundColor: '#FBF6EE',
    borderWidth: 1,
    borderColor: '#E5D3B3',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  samagriChipText: {
    fontSize: 11,
    color: '#4B3E37',
    fontWeight: '600',
  },
  kitSubtext: {
    fontSize: 11.5,
    color: colors.textSecondary,
    marginBottom: 10,
  },
  kitOption: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.borderLight,
    backgroundColor: '#FFFFFF',
    marginBottom: 8,
  },
  kitOptionActive: {
    borderColor: colors.primary,
    backgroundColor: '#FFFBEB',
  },
  kitHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  kitName: {
    fontSize: 13.5,
    fontWeight: '800',
    color: colors.primary,
  },
  kitPrice: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#166534',
  },
  kitDesc: {
    fontSize: 11.5,
    color: colors.textSecondary,
    marginTop: 4,
  },
  kitItemsText: {
    fontSize: 11,
    color: '#4E3F37',
    marginTop: 6,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    elevation: 4,
  },
  bottomLabel: {
    fontSize: 11,
    color: colors.textSecondary,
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
    paddingVertical: 10,
    borderRadius: 22,
  },
  bookCtaText: {
    color: colors.textWhite,
    fontSize: 14,
    fontWeight: '700',
  },
});
