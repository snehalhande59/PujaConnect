import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  ScrollView,
  Image,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { resolveRashiGemstoneImage } from '../../theme/culturalAssets';
import { api } from '../../api/client';
import { Puja } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useCart } from '../../context/CartContext';
import {
  BirthDateCalendarModal,
  BirthTimePickerModal,
} from '../common/BirthDateTimePickers';

interface MyHoroscopeCardProps {
  onSelectRecommendedPuja: (puja: Puja, recommendationLogId?: string) => void;
  onNavigateStore?: () => void;
  onNavigateExplore?: () => void;
  onNavigateCart?: () => void;
  onHoroscopeLoaded?: (data: any) => void;
  refreshSignal?: number;
}

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatFriendlyDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((iso || '').trim());
  if (!m) return '';
  const monthIdx = Number(m[2]) - 1;
  return `${m[3]} ${MONTH_SHORT[monthIdx] || m[2]} ${m[1]}`;
}

function formatFriendlyTime(time24: string): string {
  const m = /^(\d{1,2}):(\d{2})$/.exec((time24 || '').trim());
  if (!m) return '';
  const h = Number(m[1]);
  const min = m[2];
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, '0')}:${min} ${period} (${String(h).padStart(2, '0')}:${min})`;
}

export const MyHoroscopeCard: React.FC<MyHoroscopeCardProps> = ({
  onSelectRecommendedPuja,
  onNavigateStore,
  onNavigateExplore,
  onNavigateCart,
  onHoroscopeLoaded,
  refreshSignal = 0,
}) => {
  const { user, refreshProfile } = useAuth();
  const { t, language } = useLanguage();
  const { addToCart } = useCart();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<any>(null);
  const [editingBirth, setEditingBirth] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState<'today' | 'transits' | 'chart'>('today');
  const [chartStyle, setChartStyle] = useState<'north' | 'south'>('north');
  const [selectedRashi, setSelectedRashi] = useState<string | null>(null);
  const [selectedPlanetKey, setSelectedPlanetKey] = useState<string>('LAGNA');

  const [fullName, setFullName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [birthTime, setBirthTime] = useState('');
  const [birthPlace, setBirthPlace] = useState('');
  const [birthLatitude, setBirthLatitude] = useState<number | undefined>(undefined);
  const [birthLongitude, setBirthLongitude] = useState<number | undefined>(undefined);
  const [placeSuggestions, setPlaceSuggestions] = useState<Array<{ label: string; lat: number; lon: number }>>([]);
  const [searchingPlaces, setSearchingPlaces] = useState(false);
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [showCalendarModal, setShowCalendarModal] = useState(false);
  const [showTimeModal, setShowTimeModal] = useState(false);

  const loadHoroscope = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.getMyHoroscope(language);
      setData(res);
      onHoroscopeLoaded?.(res);
      const apiFullName = (res?.customer?.fullName || '').trim();
      const authFullName = user?.firstName
        ? `${user.firstName} ${user.lastName || ''}`.trim()
        : '';
      const resolvedClean =
        apiFullName && apiFullName.toLowerCase() !== 'devotee'
          ? apiFullName
          : authFullName && authFullName.toLowerCase() !== 'devotee'
          ? authFullName
          : '';
      if (resolvedClean) setFullName(resolvedClean);

      if (res?.birthDetails) {
        setBirthDate(res.birthDetails.birthDate || '');
        setBirthTime(res.birthDetails.birthTime || '');
        setBirthPlace(res.birthDetails.birthPlace || res.customer?.city || '');
        if (res.birthDetails.gender) setGender(res.birthDetails.gender);
      } else if (res?.customer?.city && !birthPlace) {
        setBirthPlace(res.customer.city);
      }
    } catch (e: any) {
      const msg = String(e?.message || '');
      const isDbError = /prisma\.|does not exist in the current database|invocation:/i.test(msg);
      setError(isDbError ? 'Unable to load personalized horoscope right now. Please try again.' : msg || 'Unable to load personalized horoscope.');
    } finally {
      setLoading(false);
    }
  }, [user?.firstName, user?.lastName, language]);

  useEffect(() => {
    loadHoroscope();
  }, [loadHoroscope, refreshSignal]);

  const handleSaveBirthDetails = async () => {
    const cleanName = fullName.trim();
    if (!cleanName || cleanName.length < 2) {
      setError('Please enter your name so your Kundali & Horoscope show your actual name.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate.trim())) {
      setError('Please pick your Birth Date from the calendar.');
      return;
    }
    if (!/^\d{1,2}:\d{2}$/.test(birthTime.trim())) {
      setError('Please select your Birth Time.');
      return;
    }
    if (birthPlace.trim().length < 2) {
      setError('Please enter your Birth Place / City (e.g. Pune, Mumbai, Delhi).');
      return;
    }

    try {
      setSaving(true);
      setError(null);
      const updated = await api.saveBirthDetails(
        {
          birthDate: birthDate.trim(),
          birthTime: birthTime.trim(),
          birthPlace: birthPlace.trim(),
          birthLatitude,
          birthLongitude,
          gender,
          fullName: cleanName,
        },
        language,
      );
      setData(updated);
      onHoroscopeLoaded?.(updated);
      setEditingBirth(false);
      await refreshProfile().catch(() => {});
    } catch (e: any) {
      const msg = String(e?.message || '');
      const isDbError = /prisma\.|does not exist in the current database|invocation:/i.test(msg);
      setError(isDbError ? 'Could not compute Kundali right now. Please try again.' : msg || 'Could not compute Kundali from birth details.');
    } finally {
      setSaving(false);
    }
  };

  const handleOpenRecommendation = async (rec: any) => {
    if (rec.recommendationLogId) {
      api.selectHoroscopeRecommendation(rec.recommendationLogId).catch(() => {});
    }
    const p = rec.puja;
    const pujaObj: Puja = {
      id: p.id,
      categoryId: p.category?.id || '',
      title: p.title,
      slug: p.slug,
      description: p.description,
      vidhi: p.vidhi,
      benefits: p.benefits,
      availableLocations: p.availableLocations,
      basePrice: p.basePrice,
      samagriPrice: p.samagriPrice,
      durationMinutes: p.durationMinutes,
      requiredSamagri: p.requiredSamagri,
      imageUrl: p.imageUrl,
      category: p.category,
      kits: p.kits,
    };
    onSelectRecommendedPuja(pujaObj, rec.recommendationLogId);
  };

  if (loading) {
    return (
      <View style={styles.loadingCard}>
        <ActivityIndicator size="small" color={colors.primary} />
        <Text style={styles.loadingText}>{t('horoscope_loading')}</Text>
      </View>
    );
  }

  const rawApiName = (data?.customer?.fullName || '').trim();
  const rawAuthName = user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : '';
  const customerName =
    rawApiName && rawApiName.toLowerCase() !== 'devotee'
      ? rawApiName
      : rawAuthName && rawAuthName.toLowerCase() !== 'devotee'
      ? rawAuthName
      : fullName.trim() || rawApiName || 'Devotee';
  const showForm = editingBirth || !data?.profileComplete;
  const kundali = data?.kundali;
  const horoscope = data?.horoscope;
  const recommendations: any[] = Array.isArray(data?.recommendations) ? data.recommendations : [];

  return (
    <View style={styles.container}>
      {/* Top Sacred Banner */}
      <View style={styles.headerBanner}>
        <View style={styles.headerTopRow}>
          <View style={styles.badge}>
            <Ionicons name="sparkles" size={12} color="#FFE26B" />
            <Text style={styles.badgeText}>{t('horoscope_badge')}</Text>
          </View>
          {data?.profileComplete && (
            <TouchableOpacity
              style={styles.editBtn}
              onPress={() => {
                setEditingBirth(!editingBirth);
                setExpanded(true);
              }}
              activeOpacity={0.8}
            >
              <Ionicons name="create-outline" size={13} color="#FFF8EC" />
              <Text style={styles.editBtnText}>
                {editingBirth ? t('common_close') : t('horoscope_edit_btn')}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        <Text style={styles.customerName}>{t('horoscope_namaste', { name: customerName })}</Text>

        {data?.profileComplete && data?.birthDetails ? (
          <Text style={styles.birthLine}>
            DOB: {formatFriendlyDate(data.birthDetails.birthDate) || data.birthDetails.birthDate} •{' '}
            {formatFriendlyTime(data.birthDetails.birthTime) || data.birthDetails.birthTime} •{' '}
            {data.birthDetails.birthPlace}
          </Text>
        ) : (
          <Text style={styles.birthLine}>{t('horoscope_incomplete_sub')}</Text>
        )}

        {data?.profileComplete && kundali && (
          <View style={styles.identityGrid}>
            <View style={styles.identityBox}>
              <Text style={styles.identityLabel}>{t('horoscope_rashi')}</Text>
              <Text style={styles.identityValue} numberOfLines={1}>
                {kundali.moonSign}
              </Text>
            </View>
            <View style={styles.identityBox}>
              <Text style={styles.identityLabel}>{t('horoscope_nakshatra')}</Text>
              <Text style={styles.identityValue} numberOfLines={1}>
                {kundali.nakshatra} (P{kundali.nakshatraPada})
              </Text>
            </View>
            <View style={styles.identityBox}>
              <Text style={styles.identityLabel}>{t('horoscope_lagna')}</Text>
              <Text style={styles.identityValue} numberOfLines={1}>
                {kundali.ascendant}
              </Text>
            </View>
            <View style={styles.identityBox}>
              <Text style={styles.identityLabel}>{t('horoscope_dasha')}</Text>
              <Text style={styles.identityValue} numberOfLines={1}>
                {kundali.currentMahadasha}
              </Text>
            </View>
          </View>
        )}
      </View>

      {error && (
        <View style={styles.errorBox}>
          <Ionicons name="alert-circle" size={16} color={colors.error} />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity
            onPress={() => setExpanded(false)}
            activeOpacity={0.85}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#F8FAFC',
              borderWidth: 1,
              borderColor: '#E2E8F0',
              borderRadius: 10,
              paddingVertical: 8,
              marginTop: 12,
              gap: 6,
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#475569' }}>
              {language === 'mr' ? 'कमी दाखवा' : language === 'hi' ? 'कम दिखाएं' : language === 'gu' ? 'ઓછું બતાવો' : 'Show Less'}
            </Text>
            <Ionicons name="chevron-up" size={15} color="#475569" />
          </TouchableOpacity>
        </View>
      )}

      {/* Compact Preview + Expand Toggle */}
      {!expanded && (
        <View style={{ paddingHorizontal: 14, paddingVertical: 10 }}>
          {data?.profileComplete && horoscope ? (
            <>
              <Text style={{ fontSize: 13, fontWeight: '700', color: '#0F172A', marginBottom: 4 }} numberOfLines={2}>
                {horoscope.headline}
              </Text>
              {(data as any)?.panchang && (
                <Text style={{ fontSize: 11, color: '#64748B', marginBottom: 8 }} numberOfLines={1}>
                  🪔 {(data as any).panchang.vara} • {(data as any).panchang.tithi} • {(data as any).panchang.nakshatra}
                </Text>
              )}
            </>
          ) : (
            <Text style={{ fontSize: 12, color: '#475569', marginBottom: 8 }}>
              {t('horoscope_incomplete_sub')}
            </Text>
          )}
          <TouchableOpacity
            onPress={() => setExpanded(true)}
            activeOpacity={0.85}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#FEF3C7',
              borderWidth: 1,
              borderColor: '#FDE68A',
              borderRadius: 10,
              paddingVertical: 8,
              gap: 6,
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: '800', color: '#92400E' }}>
              {language === 'mr'
                ? 'संपूर्ण कुंडली व राशिभविष्य पहा'
                : language === 'hi'
                ? 'पूरा राशिफल और कुंडली देखें'
                : language === 'gu'
                ? 'સંપૂર્ણ કુંડળી અને રાશિફળ જુઓ'
                : 'View Full Horoscope & Kundali'}
            </Text>
            <Ionicons name="chevron-down" size={15} color="#92400E" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setExpanded(false)}
            activeOpacity={0.85}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#F8FAFC',
              borderWidth: 1,
              borderColor: '#E2E8F0',
              borderRadius: 10,
              paddingVertical: 8,
              marginTop: 12,
              gap: 6,
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#475569' }}>
              {language === 'mr' ? 'कमी दाखवा' : language === 'hi' ? 'कम दिखाएं' : language === 'gu' ? 'ઓછું બતાવો' : 'Show Less'}
            </Text>
            <Ionicons name="chevron-up" size={15} color="#475569" />
          </TouchableOpacity>
        </View>
      )}

      {/* Birth Details Form (when incomplete or editing) */}
      {expanded && showForm && (
        <View style={styles.formSection}>
          <Text style={styles.formTitle}>
            {data?.profileComplete ? t('horoscope_form_title_edit') : t('horoscope_form_title_new')}
          </Text>
          <Text style={styles.formSubtitle}>{t('horoscope_form_sub')}</Text>

          <Text style={styles.inputLabel}>{t('horoscope_fullname_label')}</Text>
          <TextInput
            style={styles.input}
            placeholder={t('horoscope_fullname_placeholder')}
            placeholderTextColor="#9CA3AF"
            value={fullName}
            onChangeText={setFullName}
          />

          <Text style={styles.inputLabel}>{t('horoscope_dob_label')}</Text>
          <TouchableOpacity
            style={styles.pickerBtn}
            onPress={() => setShowCalendarModal(true)}
            activeOpacity={0.8}
          >
            <Ionicons name="calendar-outline" size={18} color={colors.primary} />
            <Text style={[styles.pickerBtnText, !birthDate && { color: '#9CA3AF' }]}>
              {birthDate
                ? `${formatFriendlyDate(birthDate)} (${birthDate})`
                : t('horoscope_dob_pick')}
            </Text>
            <Ionicons name="chevron-down" size={16} color={colors.textLight} />
          </TouchableOpacity>

          <View style={styles.row}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={styles.inputLabel}>{t('horoscope_time_label')}</Text>
              <TouchableOpacity
                style={styles.pickerBtn}
                onPress={() => setShowTimeModal(true)}
                activeOpacity={0.8}
              >
                <Ionicons name="time-outline" size={18} color={colors.primary} />
                <Text
                  style={[styles.pickerBtnText, !birthTime && { color: '#9CA3AF' }]}
                  numberOfLines={1}
                >
                  {birthTime ? formatFriendlyTime(birthTime) : t('horoscope_time_pick')}
                </Text>
              </TouchableOpacity>
            </View>
            <View style={{ flex: 1.2 }}>
              <Text style={styles.inputLabel}>{t('horoscope_place_label')}</Text>
              <TextInput
                style={styles.input}
                placeholder={t('horoscope_place_placeholder')}
                placeholderTextColor="#9CA3AF"
                value={birthPlace}
                onChangeText={(val) => {
                  setBirthPlace(val);
                  setBirthLatitude(undefined);
                  setBirthLongitude(undefined);
                  const q = val.trim();
                  if (q.length < 2) {
                    setPlaceSuggestions([]);
                    return;
                  }
                  setSearchingPlaces(true);
                  fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=5&addressdetails=1&q=${encodeURIComponent(q)}`, {
                    headers: { 'User-Agent': 'DevSutraApp/1.0' },
                  })
                    .then((r) => (r.ok ? r.json() : []))
                    .then((rows: any[]) => {
                      if (Array.isArray(rows)) {
                        setPlaceSuggestions(
                          rows.map((item) => ({
                            label: String(item.display_name || '').split(',').slice(0, 3).join(', '),
                            lat: Number(parseFloat(item.lat).toFixed(4)),
                            lon: Number(parseFloat(item.lon).toFixed(4)),
                          })),
                        );
                      }
                    })
                    .catch(() => {})
                    .finally(() => setSearchingPlaces(false));
                }}
              />
              {searchingPlaces && (
                <Text style={{ fontSize: 10, color: '#64748B', marginTop: 2 }}>Searching map...</Text>
              )}
              {placeSuggestions.length > 0 && (
                <View style={{ backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 8, marginTop: 4, maxHeight: 140 }}>
                  {placeSuggestions.map((sug, i) => (
                    <TouchableOpacity
                      key={`${sug.lat}-${sug.lon}-${i}`}
                      onPress={() => {
                        setBirthPlace(sug.label);
                        setBirthLatitude(sug.lat);
                        setBirthLongitude(sug.lon);
                        setPlaceSuggestions([]);
                      }}
                      style={{ paddingHorizontal: 10, paddingVertical: 8, borderBottomWidth: i < placeSuggestions.length - 1 ? 1 : 0, borderBottomColor: '#F1F5F9' }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: '600', color: '#0F172A' }} numberOfLines={1}>
                        📍 {sug.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
          </View>

          <View style={styles.genderRow}>
            {(['Male', 'Female', 'Other'] as const).map((g) => (
              <TouchableOpacity
                key={g}
                onPress={() => setGender(g)}
                style={[styles.genderChip, gender === g && styles.genderChipActive]}
              >
                <Text
                  style={[
                    styles.genderChipText,
                    gender === g && styles.genderChipTextActive,
                  ]}
                >
                  {g === 'Male'
                    ? t('horoscope_gender_male')
                    : g === 'Female'
                    ? t('horoscope_gender_female')
                    : t('horoscope_gender_other')}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity
            style={styles.saveBtn}
            onPress={handleSaveBirthDetails}
            disabled={saving}
            activeOpacity={0.85}
          >
            {saving ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="sparkles" size={16} color="#FFE26B" />
                <Text style={styles.saveBtnText}>{t('horoscope_save_btn')}</Text>
              </>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setExpanded(false)}
            activeOpacity={0.85}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#F8FAFC',
              borderWidth: 1,
              borderColor: '#E2E8F0',
              borderRadius: 10,
              paddingVertical: 8,
              marginTop: 12,
              gap: 6,
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#475569' }}>
              {language === 'mr' ? 'कमी दाखवा' : language === 'hi' ? 'कम दिखाएं' : language === 'gu' ? 'ઓછું બતાવો' : 'Show Less'}
            </Text>
            <Ionicons name="chevron-up" size={15} color="#475569" />
          </TouchableOpacity>
        </View>
      )}

      {/* Personalized Daily Horoscope & Chart Body */}
      {expanded && data?.profileComplete && horoscope && kundali && (
        <View style={styles.bodySection}>
          {/* Tabs */}
          <View style={styles.tabRow}>
            {[
              { id: 'today', label: t('horoscope_tab_today') },
              { id: 'transits', label: t('horoscope_tab_transits') },
              { id: 'chart', label: t('horoscope_tab_chart') },
            ].map((tab) => (
              <TouchableOpacity
                key={tab.id}
                onPress={() => setActiveTab(tab.id as any)}
                style={[styles.tabPill, activeTab === tab.id && styles.tabPillActive]}
              >
                <Text
                  style={[
                    styles.tabPillText,
                    activeTab === tab.id && styles.tabPillTextActive,
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {activeTab === 'today' && (
            <View style={styles.block}>
              <View style={styles.toneRow}>
                <View style={styles.toneBadge}>
                  <Text style={styles.toneBadgeText}>
                    {horoscope.overallTone} • {horoscope.date}
                  </Text>
                </View>
                <Text style={styles.chandraMeta}>
                  {t('horoscope_chandra_house', { n: String(horoscope.chandraBala?.houseFromNatalMoon || '') })}
                </Text>
              </View>

              <Text style={styles.headline}>{horoscope.headline}</Text>

              {(data as any)?.panchang && (
                <View style={{ backgroundColor: '#FFFBEB', borderRadius: 10, padding: 10, marginVertical: 8, borderWidth: 1, borderColor: '#FDE68A' }}>
                  <Text style={{ fontSize: 12, fontWeight: '800', color: '#92400E', marginBottom: 4 }}>
                    🪔 {t('horoscope_panchang_title')}
                  </Text>
                  <Text style={{ fontSize: 12, color: '#1E293B', fontWeight: '600' }}>
                    {(data as any).panchang.vara} • {(data as any).panchang.tithi} • {(data as any).panchang.nakshatra}
                  </Text>
                  <Text style={{ fontSize: 11, color: '#475569', marginTop: 2 }}>
                    Yoga #{(data as any).panchang.yogaIndex} • Karana #{(data as any).panchang.karanaIndex} • {(data as any).panchang.convention}
                  </Text>
                </View>
              )}
              <Text style={styles.bodyText}>{horoscope.generalOverview}</Text>

              <View style={styles.aspectCard}>
                <Text style={styles.aspectLabel}>{t('horoscope_career_title')}</Text>
                <Text style={styles.aspectText}>{horoscope.careerAnalysis}</Text>
              </View>
              <View style={styles.aspectCard}>
                <Text style={styles.aspectLabel}>{t('horoscope_finance_title')}</Text>
                <Text style={styles.aspectText}>{horoscope.financeAnalysis}</Text>
              </View>
              <View style={styles.aspectCard}>
                <Text style={styles.aspectLabel}>{t('horoscope_relationships_title')}</Text>
                <Text style={styles.aspectText}>{horoscope.relationshipsAnalysis}</Text>
              </View>
              <View style={styles.aspectCard}>
                <Text style={styles.aspectLabel}>{t('horoscope_health_title')}</Text>
                <Text style={styles.aspectText}>{horoscope.healthAnalysis}</Text>
              </View>

              <View style={styles.windowBox}>
                <Ionicons name="time-outline" size={14} color="#166534" />
                <Text style={styles.windowText}>{horoscope.favorableWindow}</Text>
              </View>
            </View>
          )}

          {activeTab === 'transits' && (
            <View style={styles.block}>
              {(horoscope.transits || []).map((tr: any) => {
                const effectLabel =
                  language === 'mr'
                    ? tr.effect === 'FAVORABLE'
                      ? 'शुभ'
                      : tr.effect === 'SENSITIVE'
                      ? 'संवेदनशील'
                      : 'सामान्य'
                    : language === 'hi'
                    ? tr.effect === 'FAVORABLE'
                      ? 'शुभ'
                      : tr.effect === 'SENSITIVE'
                      ? 'संवेदनशील'
                      : 'सामान्य'
                    : language === 'gu'
                    ? tr.effect === 'FAVORABLE'
                      ? 'શુભ'
                      : tr.effect === 'SENSITIVE'
                      ? 'સંવેદનશીલ'
                      : 'સામાન્ય'
                    : tr.effect;
                const houseLabel =
                  language === 'mr'
                    ? `राशीपासून ${tr.houseFromMoon} वे स्थान`
                    : language === 'hi'
                    ? `राशि से ${tr.houseFromMoon}वां भाव`
                    : language === 'gu'
                    ? `રાશિથી ${tr.houseFromMoon}મું સ્થાન`
                    : `House ${tr.houseFromMoon} from Rashi`;
                const localizedNote = (() => {
                  const n = String(tr.note || '');
                  if (language === 'mr') {
                    return n
                      .replace(/Moon transits your (\d+)(?:st|nd|rd|th) house from ([^,]+), supporting emotional clarity\./i, 'चंद्र तुमच्या $2 राशीपासून $1 व्या स्थानातून गोचर करत आहे, ज्यामुळे मानसिक स्पष्टता मिळते.')
                      .replace(/Sun in ([^ ]+ \([^)]+\)) activates your (\d+)(?:st|nd|rd|th) Lagna house \(House (\d+) from Rashi\)\./i, 'सूर्य $1 मध्ये असून तुमच्या लग्नाच्या $2 व्या स्थानाला (राशीपासून $3 वे स्थान) सक्रिय करत आहे.')
                      .replace(/Jupiter in ([^ ]+ \([^)]+\)) works from your (\d+)(?:st|nd|rd|th) house, encouraging steady planning\./i, 'गुरू $1 मध्ये तुमच्या $2 व्या स्थानातून कार्यरत असून स्थिर नियोजनास प्रोत्साहन देत आहे.')
                      .replace(/Venus transits ([^ ]+ \([^)]+\)) \(House (\d+) from Rashi, House (\d+) from Lagna\)\./i, 'शुक्र $1 मधून गोचर करत आहे (राशीपासून $2 वे, लग्नापासून $3 वे स्थान).')
                      .replace(/Transit Shani in ([^ ]+ \([^)]+\)) \(House (\d+) from Natal Moon\) is outside Sade Sati\./i, '$1 मधील शनि गोचर (जन्मराशीपासून $2 वे स्थान) सध्या साडेसातीच्या बाहेर आहे.')
                      .replace(/Mars in ([^ ]+ \([^)]+\)) energizes your (\d+)(?:st|nd|rd|th) house from Lagna\./i, 'मंगळ $1 मध्ये तुमच्या लग्नापासून $2 व्या स्थानाला ऊर्जा देत आहे.');
                  }
                  if (language === 'hi') {
                    return n
                      .replace(/Moon transits your (\d+)(?:st|nd|rd|th) house from ([^,]+), supporting emotional clarity\./i, 'चंद्रमा आपकी $2 राशि से $1वें भाव में गोचर कर रहा है, जिससे मानसिक स्पष्टता मिलती है।')
                      .replace(/Sun in ([^ ]+ \([^)]+\)) activates your (\d+)(?:st|nd|rd|th) Lagna house \(House (\d+) from Rashi\)\./i, 'सूर्य $1 में आपके लग्न के $2वें भाव (राशि से $3वां भाव) को सक्रिय कर रहा है।')
                      .replace(/Jupiter in ([^ ]+ \([^)]+\)) works from your (\d+)(?:st|nd|rd|th) house, encouraging steady planning\./i, 'गुरु $1 में आपके $2वें भाव से स्थिर योजना को प्रोत्साहित कर रहा है।')
                      .replace(/Venus transits ([^ ]+ \([^)]+\)) \(House (\d+) from Rashi, House (\d+) from Lagna\)\./i, 'शुक्र $1 में गोचर कर रहा है (राशि से $2वां, लग्न से $3वां भाव)।')
                      .replace(/Transit Shani in ([^ ]+ \([^)]+\)) \(House (\d+) from Natal Moon\) is outside Sade Sati\./i, '$1 में शनि गोचर (जन्म राशि से $2वां भाव) साढ़ेसाती से बाहर है।')
                      .replace(/Mars in ([^ ]+ \([^)]+\)) energizes your (\d+)(?:st|nd|rd|th) house from Lagna\./i, 'मंगल $1 में आपके लग्न से $2वें भाव को ऊर्जा दे रहा है।');
                  }
                  if (language === 'gu') {
                    return n
                      .replace(/Moon transits your (\d+)(?:st|nd|rd|th) house from ([^,]+), supporting emotional clarity\./i, 'ચંદ્ર તમારી $2 રાશિથી $1મા સ્થાનમાં ગોચર કરી રહ્યો છે, જેનાથી માનસિક સ્પષ્ટતા મળે છે.')
                      .replace(/Sun in ([^ ]+ \([^)]+\)) activates your (\d+)(?:st|nd|rd|th) Lagna house \(House (\d+) from Rashi\)\./i, 'સૂર્ય $1 માં તમારા લગ્નના $2મા સ્થાનને (રાશિથી $3મું સ્થાન) સક્રિય કરે છે.')
                      .replace(/Jupiter in ([^ ]+ \([^)]+\)) works from your (\d+)(?:st|nd|rd|th) house, encouraging steady planning\./i, 'ગુરુ $1 માં તમારા $2મા સ્થાનથી સ્થિર આયોજનને પ્રોત્સાહન આપે છે.')
                      .replace(/Venus transits ([^ ]+ \([^)]+\)) \(House (\d+) from Rashi, House (\d+) from Lagna\)\./i, 'શુક્ર $1 માં ગોચર કરી રહ્યો છે (રાશિથી $2મું, લગ્નથી $3મું સ્થાન).')
                      .replace(/Transit Shani in ([^ ]+ \([^)]+\)) \(House (\d+) from Natal Moon\) is outside Sade Sati\./i, '$1 માં શનિ ગોચર (જન્મ રાશિથી $2મું સ્થાન) સાડાસાતીની બહાર છે.')
                      .replace(/Mars in ([^ ]+ \([^)]+\)) energizes your (\d+)(?:st|nd|rd|th) house from Lagna\./i, 'મંગળ $1 માં તમારા લગ્નથી $2મા સ્થાનને ઊર્જા આપે છે.');
                  }
                  return n;
                })();
                return (
                <View key={tr.planet} style={styles.transitRow}>
                  <View style={styles.transitTop}>
                    <Text style={styles.transitPlanet}>{tr.label}</Text>
                    <Text
                      style={[
                        styles.transitEffect,
                        tr.effect === 'SENSITIVE'
                          ? { color: '#B45309' }
                          : tr.effect === 'FAVORABLE'
                          ? { color: '#15803D' }
                          : { color: '#57534E' },
                      ]}
                    >
                      {effectLabel}
                    </Text>
                  </View>
                  <Text style={styles.transitSign}>
                    {tr.transitSign} • {houseLabel}
                  </Text>
                  <Text style={styles.aspectText}>{localizedNote}</Text>
                </View>
                );
              })}
            </View>
          )}

          {activeTab === 'chart' && (
            <View style={styles.block}>
              <Text style={styles.chartMetaLine}>
                Manglik: {kundali.manglikDosh?.status} • Sade Sati: {kundali.sadeSati?.phase}
              </Text>

              {(data as any)?.dasha && (
                <View style={{ backgroundColor: '#FFFBEB', borderRadius: 10, padding: 10, marginBottom: 10, borderWidth: 1, borderColor: '#FDE68A' }}>
                  <Text style={{ fontSize: 12, fontWeight: '800', color: '#92400E', marginBottom: 4 }}>
                    ⏳ Vimshottari Dasha ({(data as any).dasha.birthNakshatra})
                  </Text>
                  <Text style={{ fontSize: 12, color: '#1E293B', fontWeight: '600' }}>
                    Mahadasha: {(data as any).dasha.currentMahadasha?.lord} ({(data as any).dasha.currentMahadasha?.startDate} → {(data as any).dasha.currentMahadasha?.endDate})
                  </Text>
                  <Text style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>
                    Antardasha: {(data as any).dasha.currentAntardasha?.lord} • Pratyantardasha: {(data as any).dasha.currentPratyantardasha?.lord}
                  </Text>
                  <Text style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}>
                    Birth Balance: {(data as any).dasha.balanceYearsAtBirth} yrs ({(data as any).dasha.nakshatraLord})
                  </Text>
                  <Image
                    source={require('../../../assets/images/vedic/vimshottari-dasha.jpg')}
                    style={{ width: '100%', height: 160, borderRadius: 8, marginTop: 8 }}
                    resizeMode="contain"
                  />
                </View>
              )}

              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#1E293B' }}>
                  {chartStyle === 'north' ? 'North Indian (Bhava) Chart' : 'South Indian (Rashi) Chart'}
                </Text>
                <View style={{ flexDirection: 'row', backgroundColor: '#F1F5F9', borderRadius: 8, padding: 2 }}>
                  <TouchableOpacity
                    onPress={() => setChartStyle('north')}
                    style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, backgroundColor: chartStyle === 'north' ? colors.primary : 'transparent' }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '700', color: chartStyle === 'north' ? '#FFFFFF' : '#475569' }}>North</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setChartStyle('south')}
                    style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, backgroundColor: chartStyle === 'south' ? colors.primary : 'transparent' }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '700', color: chartStyle === 'south' ? '#FFFFFF' : '#475569' }}>South</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                {Array.from({ length: 12 }, (_, idx) => idx + 1).map((hNum) => {
                  const housePlanets = (kundali.planets || []).filter((p: any) =>
                    chartStyle === 'north' ? p.house === hNum : p.signIndex === hNum - 1,
                  );
                  return (
                    <View
                      key={hNum}
                      style={{
                        width: '23%',
                        backgroundColor: hNum === 1 ? '#FEF2F2' : '#F8FAFC',
                        borderWidth: 1,
                        borderColor: hNum === 1 ? '#FECACA' : '#E2E8F0',
                        borderRadius: 8,
                        padding: 6,
                        minHeight: 52,
                      }}
                    >
                      <Text style={{ fontSize: 10, fontWeight: '800', color: hNum === 1 ? '#991B1B' : '#64748B' }}>
                        {chartStyle === 'north'
                          ? hNum === 1
                            ? 'H1 (Lagna)'
                            : `H${hNum}`
                          : `R${hNum}`}
                      </Text>
                      <Text style={{ fontSize: 10, color: '#0F172A', fontWeight: '600', marginTop: 2 }}>
                        {housePlanets.length > 0
                          ? housePlanets.map((p: any) => p.planet.slice(0, 2)).join(', ')
                          : '—'}
                      </Text>
                    </View>
                  );
                })}
              </View>

              {Array.isArray((data as any)?.doshasAndYogas) && (data as any).doshasAndYogas.length > 0 && (
                <View style={{ marginBottom: 10, gap: 6 }}>
                  <Text style={{ fontSize: 12, fontWeight: '800', color: '#1E293B' }}>
                    ⚖️ Dosha & Yoga Analysis
                  </Text>
                  {(data as any).doshasAndYogas.map((dy: any) => (
                    <View
                      key={dy.name}
                      style={{
                        backgroundColor: '#F8FAFC',
                        borderRadius: 8,
                        padding: 8,
                        borderWidth: 1,
                        borderColor: '#E2E8F0',
                      }}
                    >
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Text style={{ fontSize: 12, fontWeight: '700', color: '#0F172A' }}>{dy.name}</Text>
                        <Text
                          style={{
                            fontSize: 10,
                            fontWeight: '800',
                            color: dy.status === 'CONFIRMED' ? '#B45309' : dy.status === 'INCONCLUSIVE' ? '#64748B' : '#15803D',
                          }}
                        >
                          {dy.status}
                        </Text>
                      </View>
                      <Text style={{ fontSize: 11, color: '#475569', marginTop: 2 }}>{dy.summary}</Text>
                    </View>
                  ))}
                </View>
              )}

              {(kundali.planets || []).length > 0 && (
                <View style={{ marginBottom: 10 }}>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
                    {[{ planet: 'LAGNA', label: 'Lagna' }, ...(kundali.planets || [])].map((item: any) => {
                      const active = selectedPlanetKey === item.planet;
                      return (
                        <TouchableOpacity
                          key={item.planet}
                          onPress={() => setSelectedPlanetKey(item.planet)}
                          style={{
                            paddingHorizontal: 10,
                            paddingVertical: 5,
                            borderRadius: 14,
                            marginRight: 6,
                            backgroundColor: active ? colors.primary : '#F1F5F9',
                          }}
                        >
                          <Text style={{ fontSize: 11, fontWeight: '700', color: active ? '#FFFFFF' : '#334155' }}>
                            {item.label?.split(' ')[0] || item.planet}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                  {(() => {
                    if (selectedPlanetKey === 'LAGNA') {
                      return (
                        <View style={{ backgroundColor: '#FFFBEB', borderRadius: 8, padding: 10, borderWidth: 1, borderColor: '#FDE68A' }}>
                          <Text style={{ fontSize: 12, fontWeight: '800', color: '#92400E' }}>
                            Lagna (Ascendant): {kundali.ascendant}
                          </Text>
                          <Text style={{ fontSize: 11, color: '#475569', marginTop: 2 }}>
                            Janma Rashi: {kundali.moonSign} • Nakshatra: {kundali.nakshatra} (Pada {kundali.nakshatraPada})
                          </Text>
                        </View>
                      );
                    }
                    const sel = (kundali.planets || []).find((p: any) => p.planet === selectedPlanetKey);
                    if (!sel) return null;
                    return (
                      <View style={{ backgroundColor: '#FFFBEB', borderRadius: 8, padding: 10, borderWidth: 1, borderColor: '#FDE68A' }}>
                        <Text style={{ fontSize: 12, fontWeight: '800', color: '#92400E' }}>
                          {sel.label} — {sel.signName} ({Number(sel.longitude || 0).toFixed(2)}°)
                        </Text>
                        <Text style={{ fontSize: 11, color: '#475569', marginTop: 2 }}>
                          House {sel.house} • {sel.nakshatra ? `${sel.nakshatra} (Pada ${sel.pada || 1}) • ` : ''}{sel.isRetrograde ? 'Vakri (Retrograde)' : 'Margi (Direct)'} • {sel.dignity}
                        </Text>
                      </View>
                    );
                  })()}
                </View>
              )}

              <View style={{ marginBottom: 10 }}>
                <Text style={{ fontSize: 12, fontWeight: '800', color: '#1E293B', marginBottom: 6 }}>
                  ♈ १२ राशी (12 Vedic Rashis — Tap for Gemstone & Puja)
                </Text>
                {(() => {
                  const RASHIS = [
                    { sym: '♈', sa: 'मेष', en: 'Mesha', lord: 'Mars (Mangal)', gemstone: 'Red Coral (Moonga)', puja: 'Mangal Shanti & Hanuman Puja' },
                    { sym: '♉', sa: 'वृषभ', en: 'Vrishabh', lord: 'Venus (Shukra)', gemstone: 'Diamond / White Opal', puja: 'Shukra Shanti & Mahalakshmi Puja' },
                    { sym: '♊', sa: 'मिथुन', en: 'Mithun', lord: 'Mercury (Budha)', gemstone: 'Emerald (Panna)', puja: 'Budha Shanti & Ganesh Puja' },
                    { sym: '♋', sa: 'कर्क', en: 'Kark', lord: 'Moon (Chandra)', gemstone: 'Natural Pearl (Moti)', puja: 'Chandra Shanti & Rudrabhishek' },
                    { sym: '♌', sa: 'सिंह', en: 'Simha', lord: 'Sun (Surya)', gemstone: 'Ruby (Manik)', puja: 'Surya Shanti & Aditya Hridaya Puja' },
                    { sym: '♍', sa: 'कन्या', en: 'Kanya', lord: 'Mercury (Budha)', gemstone: 'Emerald (Panna)', puja: 'Budha Shanti & Vishnu Sahasranama' },
                    { sym: '♎', sa: 'तुळ', en: 'Tula', lord: 'Venus (Shukra)', gemstone: 'White Sapphire / Opal', puja: 'Shukra Shanti & Durga Saptashati' },
                    { sym: '♏', sa: 'वृश्चिक', en: 'Vrishchik', lord: 'Mars (Mangal)', gemstone: 'Red Coral (Moonga)', puja: 'Mangal Shanti & Kartikeya Puja' },
                    { sym: '♐', sa: 'धनु', en: 'Dhanu', lord: 'Jupiter (Guru)', gemstone: 'Yellow Sapphire (Pukhraj)', puja: 'Guru Brihaspati & Satyanarayan Puja' },
                    { sym: '♑', sa: 'मकर', en: 'Makar', lord: 'Saturn (Shani)', gemstone: 'Blue Sapphire (Neelam)', puja: 'Shani Shanti & Navgraha Puja' },
                    { sym: '♒', sa: 'कुंभ', en: 'Kumbh', lord: 'Saturn (Shani)', gemstone: 'Blue Sapphire (Neelam)', puja: 'Shani Shanti & Maha Mrityunjaya Jaap' },
                    { sym: '♓', sa: 'मीन', en: 'Meen', lord: 'Jupiter (Guru)', gemstone: 'Yellow Sapphire (Pukhraj)', puja: 'Guru Shanti & Vishnu Puja' },
                  ];
                  const activeRashi =
                    RASHIS.find((r) => r.en === selectedRashi) ||
                    RASHIS.find((r) => String(kundali.moonSign || '').toLowerCase().includes(r.en.toLowerCase())) ||
                    RASHIS[0];

                  return (
                    <>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                        {RASHIS.map((r) => {
                          const isMine = String(kundali.moonSign || '').toLowerCase().includes(r.en.toLowerCase());
                          const isActive = activeRashi.en === r.en;
                          return (
                            <TouchableOpacity
                              key={r.en}
                              onPress={() => setSelectedRashi(r.en)}
                              activeOpacity={0.8}
                              style={{
                                width: '23%',
                                backgroundColor: isActive ? '#FEF2F2' : '#F8FAFC',
                                borderWidth: isActive ? 1.5 : 1,
                                borderColor: isActive ? colors.primary : isMine ? '#FCA5A5' : '#E2E8F0',
                                borderRadius: 8,
                                paddingVertical: 6,
                                alignItems: 'center',
                              }}
                            >
                              <Text style={{ fontSize: 14 }}>{r.sym}</Text>
                              <Text style={{ fontSize: 10, fontWeight: '700', color: isActive ? colors.primary : '#0F172A' }}>
                                {r.sa}
                              </Text>
                              <Text style={{ fontSize: 9, color: '#64748B' }}>{r.en}</Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                      <View
                        style={{
                          marginTop: 8,
                          backgroundColor: '#FFFBEB',
                          borderWidth: 1,
                          borderColor: '#FDE68A',
                          borderRadius: 10,
                          padding: 10,
                        }}
                      >
                        <Text style={{ fontSize: 12, fontWeight: '800', color: '#78350F' }}>
                          {activeRashi.sym} {activeRashi.sa} ({activeRashi.en}) • Lord: {activeRashi.lord}
                        </Text>
                        <Text style={{ fontSize: 11, color: '#92400E', marginTop: 4 }}>
                          💎 <Text style={{ fontWeight: '700' }}>Suggested Gemstone:</Text> {activeRashi.gemstone}
                        </Text>
                        <Text style={{ fontSize: 11, color: '#92400E', marginTop: 2 }}>
                          🙏 <Text style={{ fontWeight: '700' }}>Suggested Puja:</Text> {activeRashi.puja}
                        </Text>
                        <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                          {onNavigateStore && (
                            <TouchableOpacity
                              onPress={onNavigateStore}
                              activeOpacity={0.85}
                              style={{
                                flex: 1,
                                backgroundColor: '#B45309',
                                borderRadius: 8,
                                paddingVertical: 8,
                                alignItems: 'center',
                              }}
                            >
                              <Text style={{ fontSize: 11, fontWeight: '800', color: '#FFFFFF' }}>
                                💎 Buy Gemstone
                              </Text>
                            </TouchableOpacity>
                          )}
                          {onNavigateExplore && (
                            <TouchableOpacity
                              onPress={onNavigateExplore}
                              activeOpacity={0.85}
                              style={{
                                flex: 1,
                                backgroundColor: colors.primary,
                                borderRadius: 8,
                                paddingVertical: 8,
                                alignItems: 'center',
                              }}
                            >
                              <Text style={{ fontSize: 11, fontWeight: '800', color: '#FFFFFF' }}>
                                🙏 Book Puja
                              </Text>
                            </TouchableOpacity>
                          )}
                        </View>
                      </View>
                      <Image
                        source={require('../../../assets/images/vedic/twelve-rashis.jpg')}
                        style={{ width: '100%', height: 180, borderRadius: 10, marginTop: 8 }}
                        resizeMode="contain"
                      />
                    </>
                  );
                })()}
              </View>

              {(kundali.planets || []).map((pl: any) => (
                <View key={pl.planet} style={styles.planetRow}>
                  <Text style={styles.planetName}>{pl.label}</Text>
                  <Text style={styles.planetDetail}>
                    {pl.signName} ({Number(pl.longitude || 0).toFixed(2)}°) • H{pl.house} • {pl.isRetrograde ? 'Vakri' : 'Margi'} • {pl.dignity}
                  </Text>
                </View>
              ))}
            </View>
          )}

          {/* DEDICATED SECTION: RECOMMENDED POOJA FOR YOU */}
          <View style={styles.recDivider} />
          <View style={styles.recHeader}>
            <Text style={styles.recSuper}>CHART-VERIFIED VEDIC REMEDY</Text>
            <Text style={styles.recTitle}>{t('horoscope_rec_title')}</Text>
          </View>

          {recommendations.length === 0 ? (
            <View style={styles.noRecBox}>
              <Ionicons name="checkmark-circle" size={18} color="#166534" />
              <Text style={styles.noRecText}>
                No specific remedial pooja is triggered by your Kundali or today&apos;s transits. Explore Pooja On Demand anytime below.
              </Text>
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingRight: 8 }}
            >
            {recommendations.map((rec) => {
              const puja = rec.puja;
              return (
                <View key={rec.recommendationLogId || puja.id} style={[styles.recCard, { width: 280, marginRight: 12 }]}>
                  <View style={styles.recTopRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.recPlanetTag}>
                        {rec.planet} GUIDANCE • {puja.category?.name || 'Vedic Ritual'}
                      </Text>
                      <Text style={styles.recPujaTitle}>{puja.title}</Text>
                    </View>
                    <View style={styles.recPriceBox}>
                      <Text style={styles.recPriceLabel}>From</Text>
                      <Text style={styles.recPriceValue}>
                        ₹{Number(puja.basePrice).toLocaleString('en-IN')}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.reasonBox}>
                    <Text style={styles.reasonHeading}>{t('horoscope_rec_why')}:</Text>
                    <Text style={styles.reasonText}>{rec.whyRecommended}</Text>
                    {(rec.planetaryFactors || []).map((f: string, idx: number) => (
                      <Text key={idx} style={styles.factorBullet}>
                        • {f}
                      </Text>
                    ))}
                  </View>

                  <Text style={styles.recExplain}>{rec.astrologicalExplanation}</Text>
                  <Text style={styles.recMeta}>
                    Duration: {puja.durationMinutes} mins • Locations:{' '}
                    {(puja.availableLocations || ['Pan India']).join(', ')}
                  </Text>

                  <TouchableOpacity
                    style={styles.recCtaBtn}
                    onPress={() => handleOpenRecommendation(rec)}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.recCtaText}>{t('horoscope_rec_book')}</Text>
                    <Ionicons name="arrow-forward" size={15} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              );
            })}
            </ScrollView>
          )}

          {(data as any)?.kundaliGemstoneAdvice && (
            <View
              style={{
                marginTop: 14,
                backgroundColor: '#FFFBEB',
                borderWidth: 1,
                borderColor: '#FDE68A',
                borderRadius: 14,
                padding: 12,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Image
                  source={resolveRashiGemstoneImage((data as any).kundaliGemstoneAdvice.rashiKey || (data as any).kundaliGemstoneAdvice.moonSign || (data as any).kundaliGemstoneAdvice.suggestedGemstoneEn)}
                  style={{ width: 52, height: 52, borderRadius: 10, backgroundColor: '#FFFFFF' }}
                  resizeMode="cover"
                />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 13, fontWeight: '800', color: '#78350F' }}>
                    💎 {language === 'mr' ? 'तुमच्या कुंडलीनुसार सुचवलेले रत्न' : language === 'hi' ? 'आपकी कुंडली के अनुसार रत्न सुझाव' : 'Your Kundali-Suggested Gemstone'}:{' '}
                    {language === 'mr'
                      ? (data as any).kundaliGemstoneAdvice.suggestedGemstoneMr
                      : (data as any).kundaliGemstoneAdvice.suggestedGemstoneEn}
                  </Text>
                </View>
              </View>
              <Text style={{ fontSize: 11, color: '#92400E', marginTop: 4, lineHeight: 16 }}>
                {(data as any).kundaliGemstoneAdvice.reason}
              </Text>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                {(data as any).kundaliGemstoneAdvice.matchedProduct ? (
                  <TouchableOpacity
                    style={[styles.recCtaBtn, { flex: 1, backgroundColor: '#B45309' }]}
                    onPress={async () => {
                      const prod = (data as any).kundaliGemstoneAdvice.matchedProduct;
                      try {
                        await addToCart(prod.id, 1, prod.variants?.[0]?.id);
                        if (onNavigateCart) {
                          onNavigateCart();
                        } else {
                          Alert.alert('Added to Cart', `${prod.name} added to your cart.`);
                        }
                      } catch (err: any) {
                        Alert.alert('Cart Error', err?.message || 'Could not add gemstone to cart.');
                      }
                    }}
                  >
                    <Text style={styles.recCtaText}>
                      {t('home_buy_gemstone')} • ₹{Number((data as any).kundaliGemstoneAdvice.matchedProduct.discountPrice || (data as any).kundaliGemstoneAdvice.matchedProduct.price).toLocaleString('en-IN')}
                    </Text>
                    <Ionicons name="cart-outline" size={14} color="#FFFFFF" />
                  </TouchableOpacity>
                ) : null}
                {onNavigateStore && (
                  <TouchableOpacity
                    style={[styles.recCtaBtn, { flex: 1, backgroundColor: colors.primary }]}
                    onPress={onNavigateStore}
                  >
                    <Text style={styles.recCtaText}>All 12 Rashi Gems</Text>
                    <Ionicons name="diamond-outline" size={14} color="#FFFFFF" />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}

          {Array.isArray((data as any)?.recommendedProducts) && (data as any).recommendedProducts.length > 0 && (
            <View style={{ marginTop: 14 }}>
              <Text style={{ fontSize: 15, fontWeight: '700', color: '#1E293B', marginBottom: 8 }}>
                💎 Recommended Gemstones & Rudraksha For You
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingRight: 8 }}
              >
                {(data as any).recommendedProducts.map((item: any) => {
                  const prod = item.product;
                  return (
                    <View key={prod.id} style={[styles.recCard, { width: 250, marginRight: 12 }]}>
                      <Text style={styles.recPlanetTag}>
                        {item.planet} • {prod.productType || prod.category}
                      </Text>
                      <Text style={styles.recPujaTitle} numberOfLines={2}>
                        {prod.name}
                      </Text>
                      <Text style={{ fontSize: 12, color: '#475569', marginTop: 4 }} numberOfLines={2}>
                        {item.reason}
                      </Text>
                      <Text style={[styles.recPriceValue, { marginTop: 6 }]}>
                        ₹{Number(prod.discountPrice || prod.price).toLocaleString('en-IN')}
                      </Text>
                      <TouchableOpacity
                        style={[styles.recCtaBtn, { marginTop: 8 }]}
                        onPress={async () => {
                          try {
                            await addToCart(prod.id, 1, prod.variants?.[0]?.id);
                            setError(null);
                            if (onNavigateCart) {
                              onNavigateCart();
                            } else {
                              Alert.alert('Added to Cart', `${prod.name} added to cart.`);
                            }
                          } catch (err: any) {
                            setError(err?.message || 'Could not add to cart');
                          }
                        }}
                      >
                        <Text style={styles.recCtaText}>Buy / Add to Cart</Text>
                        <Ionicons name="cart-outline" size={15} color="#FFFFFF" />
                      </TouchableOpacity>
                    </View>
                  );
                })}
              </ScrollView>
            </View>
          )}

          <Text style={styles.disclaimerText}>{horoscope.guidanceNote}</Text>
          <TouchableOpacity
            onPress={() => setExpanded(false)}
            activeOpacity={0.85}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#F8FAFC',
              borderWidth: 1,
              borderColor: '#E2E8F0',
              borderRadius: 10,
              paddingVertical: 8,
              marginTop: 12,
              gap: 6,
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#475569' }}>
              {language === 'mr' ? 'कमी दाखवा' : language === 'hi' ? 'कम दिखाएं' : language === 'gu' ? 'ઓછું બતાવો' : 'Show Less'}
            </Text>
            <Ionicons name="chevron-up" size={15} color="#475569" />
          </TouchableOpacity>
        </View>
      )}

      {/* Calendar Date Picker & Birth Time Picker Modals */}
      <BirthDateCalendarModal
        visible={showCalendarModal}
        value={birthDate}
        onSelect={(d) => setBirthDate(d)}
        onClose={() => setShowCalendarModal(false)}
      />
      <BirthTimePickerModal
        visible={showTimeModal}
        value={birthTime}
        onSelect={(tm) => setBirthTime(tm)}
        onClose={() => setShowTimeModal(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 14,
    marginTop: 12,
    marginBottom: 14,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#EAB308',
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  loadingCard: {
    margin: 14,
    padding: 20,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FDE68A',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },
  headerBanner: {
    backgroundColor: '#58111A',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(234,179,8,0.4)',
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,226,107,0.16)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: 'rgba(255,226,107,0.4)',
  },
  badgeText: {
    color: '#FFE26B',
    fontSize: 10,
    fontWeight: '800',
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  editBtnText: {
    color: '#FFF8EC',
    fontSize: 11,
    fontWeight: '600',
  },
  customerName: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
  },
  birthLine: {
    color: '#FDE68A',
    fontSize: 12,
    marginTop: 2,
  },
  identityGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  identityBox: {
    width: '48%',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 10,
    padding: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,226,107,0.25)',
  },
  identityLabel: {
    color: '#FDE68A',
    fontSize: 10,
    fontWeight: '600',
  },
  identityValue: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
    marginTop: 2,
  },
  errorBox: {
    margin: 12,
    padding: 10,
    borderRadius: 10,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    color: '#991B1B',
  },
  formSection: {
    padding: 16,
    backgroundColor: '#FFFDF7',
    borderBottomWidth: 1,
    borderBottomColor: '#F3E8D2',
  },
  formTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.primary,
  },
  formSubtitle: {
    fontSize: 12,
    color: '#6B5E57',
    marginTop: 4,
    marginBottom: 12,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4B3E37',
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E2D4BC',
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: '#2B1B17',
    marginBottom: 10,
  },
  row: {
    flexDirection: 'row',
  },
  genderRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  genderChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2D4BC',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  genderChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  genderChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4B3E37',
  },
  genderChipTextActive: {
    color: '#FFFFFF',
  },
  saveBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 12,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  bodySection: {
    padding: 16,
  },
  tabRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  tabPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#FBF6EE',
    borderWidth: 1,
    borderColor: '#E7D8BE',
    alignItems: 'center',
  },
  tabPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  tabPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#5C4A42',
  },
  tabPillTextActive: {
    color: '#FFFFFF',
  },
  block: {
    gap: 8,
  },
  toneRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  toneBadge: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 99,
  },
  toneBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#065F46',
  },
  chandraMeta: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  headline: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.primary,
  },
  bodyText: {
    fontSize: 12.5,
    lineHeight: 18,
    color: '#3D2E27',
  },
  aspectCard: {
    backgroundColor: '#FBF8F3',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#EFE4D1',
  },
  aspectLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.primary,
    marginBottom: 2,
  },
  aspectText: {
    fontSize: 12,
    lineHeight: 17,
    color: '#4E3F37',
  },
  windowBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F0FDF4',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  windowText: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: '700',
    color: '#166534',
  },
  transitRow: {
    padding: 10,
    borderRadius: 10,
    backgroundColor: '#FBF8F3',
    borderWidth: 1,
    borderColor: '#EFE4D1',
  },
  transitTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  transitPlanet: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.primary,
  },
  transitEffect: {
    fontSize: 10,
    fontWeight: '800',
  },
  transitSign: {
    fontSize: 11,
    fontWeight: '700',
    color: '#3D2E27',
    marginVertical: 2,
  },
  chartMetaLine: {
    fontSize: 11.5,
    fontWeight: '700',
    color: colors.primary,
    marginBottom: 4,
  },
  planetRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F3E8D2',
  },
  planetName: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2B1B17',
  },
  planetDetail: {
    fontSize: 11.5,
    color: '#5C4A42',
  },
  recDivider: {
    height: 1.5,
    backgroundColor: '#FDE68A',
    marginVertical: 14,
  },
  recHeader: {
    marginBottom: 8,
  },
  recSuper: {
    fontSize: 10,
    fontWeight: '800',
    color: '#C2410C',
  },
  recTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.primary,
  },
  noRecBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  noRecText: {
    flex: 1,
    fontSize: 12,
    color: '#166534',
  },
  recCard: {
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#F59E0B',
    backgroundColor: '#FFFBEB',
    padding: 14,
    marginBottom: 10,
  },
  recTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  recPlanetTag: {
    fontSize: 10,
    fontWeight: '800',
    color: '#B45309',
  },
  recPujaTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.primary,
    marginTop: 2,
  },
  recPriceBox: {
    alignItems: 'flex-end',
  },
  recPriceLabel: {
    fontSize: 10,
    color: '#6B5E57',
  },
  recPriceValue: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.primary,
  },
  reasonBox: {
    marginTop: 10,
    padding: 10,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  reasonHeading: {
    fontSize: 11,
    fontWeight: '800',
    color: '#92400E',
    marginBottom: 2,
  },
  reasonText: {
    fontSize: 12,
    color: '#451A03',
    marginBottom: 4,
  },
  factorBullet: {
    fontSize: 11,
    fontWeight: '600',
    color: '#78350F',
  },
  recExplain: {
    fontSize: 12,
    lineHeight: 17,
    color: '#4E3F37',
    marginTop: 8,
  },
  recMeta: {
    fontSize: 11,
    color: '#6B5E57',
    marginTop: 6,
  },
  recCtaBtn: {
    marginTop: 12,
    backgroundColor: colors.primary,
    paddingVertical: 11,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  recCtaText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  disclaimerText: {
    fontSize: 10.5,
    color: '#78716C',
    fontStyle: 'italic',
    marginTop: 8,
  },
  pickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#E2D4BC',
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 10,
    marginBottom: 10,
  },
  pickerBtnText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
    color: '#2B1B17',
  },
});
