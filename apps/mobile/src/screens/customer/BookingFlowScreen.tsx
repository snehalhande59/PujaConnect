import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  Platform,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { api, storage } from '../../api/client';
import { useLanguage } from '../../context/LanguageContext';
import { Puja, PanditProfile, Booking } from '../../types';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import {
  PaymentGatewayModal,
  PaymentSuccessDetails,
} from '../../components/common/PaymentGatewayModal';
import { generateMonthWeeks, getAuspiciousDaysForMonth } from '../../utils/muhurathUtils';
import { MASTER_PUJAS } from '../../data/pujaCatalogData';

interface BookingFlowScreenProps {
  initialPuja?: Puja;
  initialPandit?: PanditProfile;
  initialKitTier?: 'NONE' | 'BASIC' | 'COMPLETE';
  initialKitId?: string;
  recommendationLogId?: string;
  onBack: () => void;
  onBookingSuccess: (booking: Booking) => void;
}

const VEDIC_MUHURAT_SLOTS = [
  { id: 'BRAHMA', label: 'Brahma Muhurat (06:00 AM - 07:30 AM)', time: '06:30 AM', desc: 'Brahma oblation, Hawan & Gayatri' },
  { id: 'SHUBH_AM', label: 'Shubh Choghadiya (08:00 AM - 09:30 AM)', time: '08:30 AM', desc: 'Auspicious for Satyanarayan & Griha Pravesh' },
  { id: 'AMRIT', label: 'Amrit Choghadiya (09:30 AM - 11:00 AM)', time: '10:00 AM', desc: 'Supreme health, peace & prosperity' },
  { id: 'ABHIJIT', label: 'Abhijit Muhurat (11:45 AM - 12:35 PM)', time: '11:45 AM', desc: 'Lord Vishnu blessed most auspicious window' },
  { id: 'LABH', label: 'Labh Choghadiya (02:00 PM - 03:30 PM)', time: '02:30 PM', desc: 'Business growth & Lakshmi sankalp' },
  { id: 'GODHULI', label: 'Sandhya Godhuli (05:30 PM - 07:00 PM)', time: '05:30 PM', desc: 'Evening sacred lamp & kuldevi aradhana' },
  { id: 'PRADOSH', label: 'Pradosh Kaal (07:15 PM - 08:45 PM)', time: '07:15 PM', desc: 'Shiva Rudrabhishek & Mahamrityunjaya' },
];

const QUICK_HOURS = ['06', '07', '08', '09', '10', '11', '12', '01', '02', '03', '04', '05', '06', '07', '08', '09'];
const QUICK_MINUTES = ['00', '15', '30', '45'];

const LANGUAGES = ['Hindi', 'Sanskrit', 'Marathi', 'Gujarati', 'Telugu', 'Tamil', 'English'];

export const BookingFlowScreen: React.FC<BookingFlowScreenProps> = ({
  initialPuja,
  initialPandit,
  initialKitTier,
  initialKitId,
  recommendationLogId,
  onBack,
  onBookingSuccess,
}) => {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const headerPaddingTop = Platform.OS === 'android'
    ? (StatusBar.currentHeight || 28) + 8
    : Math.max(insets.top, 20) + 6;

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Form State - populated dynamically from PostgreSQL API
  const [selectedPuja, setSelectedPuja] = useState<Puja | null>(initialPuja || null);
  const [selectedPandit, setSelectedPandit] = useState<PanditProfile | null>(initialPandit || null);
  const [availablePujas, setAvailablePujas] = useState<Puja[]>(initialPuja ? [initialPuja] : []);
  const [availablePandits, setAvailablePandits] = useState<PanditProfile[]>(initialPandit ? [initialPandit] : []);
  const [loadingPandits, setLoadingPandits] = useState<boolean>(true);

  // Step 2: Interactive Dynamic Vedic Calendar & Time State
  const today = useMemo(() => new Date(), []);
  const [calYear, setCalYear] = useState<number>(today.getFullYear());
  const [calMonth, setCalMonth] = useState<number>(today.getMonth());
  const [selectedDay, setSelectedDay] = useState<number>(today.getDate());
  const [selectedDate, setSelectedDate] = useState<string>(
    `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  );
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string>('09:30 AM (Shubh Choghadiya)');

  const calWeeks = useMemo(() => generateMonthWeeks(calYear, calMonth), [calYear, calMonth]);
  const calMuhuratDays = useMemo(() => getAuspiciousDaysForMonth(calYear, calMonth), [calYear, calMonth]);

  const handlePrevCalMonth = () => {
    if (calMonth === 0) {
      setCalMonth(11);
      setCalYear((prev) => prev - 1);
    } else {
      setCalMonth((prev) => prev - 1);
    }
  };

  const handleNextCalMonth = () => {
    if (calMonth === 11) {
      setCalMonth(0);
      setCalYear((prev) => prev + 1);
    } else {
      setCalMonth((prev) => prev + 1);
    }
  };

  const handleSelectCalendarDay = (day: number) => {
    setSelectedDay(day);
    const mStr = String(calMonth + 1).padStart(2, '0');
    const dStr = String(day).padStart(2, '0');
    setSelectedDate(`${calYear}-${mStr}-${dStr}`);
  };

  // Custom Time Selector State
  const [useCustomTime, setUseCustomTime] = useState(false);
  const [customHour, setCustomHour] = useState('09');
  const [customMinute, setCustomMinute] = useState('30');
  const [customAmPm, setCustomAmPm] = useState<'AM' | 'PM'>('AM');

  const handleApplyCustomTime = (h: string, m: string, ampm: 'AM' | 'PM') => {
    setCustomHour(h);
    setCustomMinute(m);
    setCustomAmPm(ampm);
    setSelectedTimeSlot(`${h}:${m} ${ampm} (Custom Devotee Muhurat)`);
  };

  // Step 3: Venue & Language
  const [venueAddress, setVenueAddress] = useState('Shivaji Nagar, Pune');
  const [city, setCity] = useState(initialPandit?.city || 'Pune');
  const [pincode, setPincode] = useState('411005');
  const [selectedLanguage, setSelectedLanguage] = useState('Marathi');
  const [specialInstructions, setSpecialInstructions] = useState('');

  // Step 4: Configured Puja Kits + Backend Authoritative Pricing Preview
  const [selectedKitTier, setSelectedKitTier] = useState<'NONE' | 'BASIC' | 'COMPLETE'>(initialKitTier || 'BASIC');
  const [configuredKits, setConfiguredKits] = useState<any[]>(initialPuja?.kits || []);
  const [selectedKitId, setSelectedKitId] = useState<string | undefined>(initialKitId);
  const [backendAvailability, setBackendAvailability] = useState<any | null>(null);
  const [loadingAvailability, setLoadingAvailability] = useState(false);
  const [backendPricing, setBackendPricing] = useState<any | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load customer default city/address, live puja details (kits), eligible pandits & coupons
  useEffect(() => {
    let isMounted = true;
    const loadPrerequisites = async () => {
      try {
        setLoading(true);
        const custProfile = await api.getCustomerProfile().catch(() => null);
        if (isMounted && custProfile) {
          const defAddr = custProfile.addresses?.find((a: any) => a.isDefault) || custProfile.addresses?.[0];
          if (defAddr?.addressLine1) {
            setVenueAddress([defAddr.addressLine1, defAddr.addressLine2].filter(Boolean).join(', '));
          }
          if (!initialPandit && (defAddr?.city || custProfile.city)) {
            setCity(defAddr?.city || custProfile.city);
          }
          if (defAddr?.pincode || custProfile.pincode) {
            setPincode(defAddr?.pincode || custProfile.pincode);
          }
        }

        let targetPuja = selectedPuja;
        if (!targetPuja) {
          const pujas = await api.getPujas().catch(() => []);
          if (isMounted && pujas && pujas.length > 0) {
            setAvailablePujas(pujas);
            targetPuja = pujas[0];
            setSelectedPuja(pujas[0]);
          }
        }

        if (targetPuja) {
          const detail = await api.getPujaDetails(targetPuja.slug || targetPuja.id).catch(() => null);
          if (isMounted && detail) {
            setSelectedPuja(detail);
            const kits = Array.isArray(detail.kits) ? detail.kits : [];
            setConfiguredKits(kits);
            if (initialKitId && kits.some((k: any) => k.id === initialKitId)) {
              setSelectedKitId(initialKitId);
            } else if (kits.length > 0) {
              const def = kits.find((k: any) => k.isAvailable && k.kitType === 'BASIC') || kits[0];
              setSelectedKitId(def?.id);
              if (def?.kitType) setSelectedKitTier(def.kitType);
            }
          }
        }

        const coupons = await api.getActiveCoupons().catch(() => []);
        if (isMounted && Array.isArray(coupons)) {
          setAvailableCoupons(coupons);
        }
      } catch (e) {
        console.warn('Error loading booking prerequisites:', e);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    loadPrerequisites();
    return () => {
      isMounted = false;
    };
  }, []);

  // Re-fetch real eligible verified Pandits whenever puja, city, or date changes
  useEffect(() => {
    let isMounted = true;
    const pujaKey = selectedPuja?.id || selectedPuja?.slug;
    if (!pujaKey) return;
    setLoadingPandits(true);
    api
      .getPandits({ pujaId: pujaKey, city, date: selectedDate })
      .then(async (list) => {
        if (!isMounted) return;
        let finalList = Array.isArray(list) ? list : [];
        if (finalList.length === 0) {
          finalList = await api.getPandits({ pujaId: pujaKey }).catch(() => []);
        }
        if (!isMounted) return;
        setAvailablePandits(finalList);
        if (finalList.length > 0) {
          if (!initialPandit && !finalList.some((p) => p.id === selectedPandit?.id)) {
            setSelectedPandit(finalList[0]);
          }
        } else if (!initialPandit) {
          setSelectedPandit(null);
        }
      })
      .catch(() => {
        if (isMounted && !initialPandit) {
          setAvailablePandits([]);
          setSelectedPandit(null);
        }
      })
      .finally(() => {
        if (isMounted) setLoadingPandits(false);
      });
    return () => {
      isMounted = false;
    };
  }, [selectedPuja?.id, city, selectedDate]);

  // Real slot availability check whenever selectedPandit or selectedDate changes
  useEffect(() => {
    let isMounted = true;
    if (!selectedPandit?.id || !selectedDate) return;
    setLoadingAvailability(true);
    api
      .getPanditAvailability(selectedPandit.id, selectedDate)
      .then((av) => {
        if (!isMounted) return;
        setBackendAvailability(av);
        if (av?.slots?.length > 0) {
          const currentOpen = av.slots.find(
            (s: any) => s.label === selectedTimeSlot && s.available,
          );
          if (!currentOpen) {
            const firstOpen = av.slots.find((s: any) => s.available);
            if (firstOpen) setSelectedTimeSlot(firstOpen.label);
          }
        }
      })
      .catch(() => {
        if (isMounted) setBackendAvailability(null);
      })
      .finally(() => {
        if (isMounted) setLoadingAvailability(false);
      });
    return () => {
      isMounted = false;
    };
  }, [selectedPandit?.id, selectedDate]);

  // Coupon & Promotional Offers State
  const [availableCoupons, setAvailableCoupons] = useState<any[]>([]);
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<any | null>(null);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [validatingCoupon, setValidatingCoupon] = useState(false);
  const [couponMessage, setCouponMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Authoritative backend price breakdown whenever puja, pandit, kit, or coupon changes
  useEffect(() => {
    let isMounted = true;
    const pujaKey = selectedPuja?.id || selectedPuja?.slug;
    if (!pujaKey) return;
    api
      .previewBookingPrice({
        pujaId: pujaKey,
        panditProfileId: selectedPandit?.id,
        pujaKitId: selectedKitId,
        includeSamagri: selectedKitTier !== 'NONE',
        couponCode: appliedCoupon?.code || undefined,
      })
      .then((p) => {
        if (isMounted && p) setBackendPricing(p);
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, [selectedPuja?.id, selectedPandit?.id, selectedKitId, selectedKitTier, appliedCoupon?.code]);

  // Pricing Calculation (Authoritative Backend Preview + Safe Computed Mirror)
  const selectedConfiguredKit = configuredKits.find((k) => k.id === selectedKitId) || null;
  const basePujaPrice = Number(backendPricing?.pujaBaseCharges ?? selectedPuja?.basePrice ?? 2500) || 2500;
  const panditDakshina = Number(backendPricing?.panditDakshina ?? 0);
  const baseSamagriPrice = parseFloat(String(selectedPuja?.samagriPrice || 1100)) || 1100;
  const completeSamagriPrice = Math.round((baseSamagriPrice * 1.6) / 100) * 100 || 1900;

  const kitCost = selectedConfiguredKit
    ? Number(selectedConfiguredKit.price || 0)
    : Number(
        backendPricing?.kitCharges ??
          (selectedKitTier === 'NONE'
            ? 0
            : selectedKitTier === 'BASIC'
            ? baseSamagriPrice
            : completeSamagriPrice),
      );
  const travelCharges = Number(backendPricing?.travelCharges ?? selectedPandit?.travelCharges ?? 0);
  const otherCharges = Number(backendPricing?.additionalCharges ?? 0) + Number(backendPricing?.platformFee ?? 99);

  const subtotal = basePujaPrice + panditDakshina + kitCost + travelCharges + otherCharges;
  const effectiveDiscount = Number(backendPricing?.discountAmount ?? discountAmount);
  const totalAmount = Number(
    backendPricing?.finalPayableAmount ?? Math.max(0, subtotal - effectiveDiscount),
  );

  const handleApplyCoupon = async (codeToApply?: string) => {
    const code = (codeToApply || couponCode).trim().toUpperCase();
    if (!code) {
      setCouponMessage({ type: 'error', text: 'Please enter a coupon code.' });
      return;
    }
    try {
      setValidatingCoupon(true);
      setCouponMessage(null);
      const res = await api.validateCoupon(code, subtotal);
      if (res.valid) {
        setAppliedCoupon(res.coupon);
        setDiscountAmount(res.discountAmount);
        setCouponCode(res.code);
        setCouponMessage({
          type: 'success',
          text: `Coupon '${res.code}' applied! Saved ₹${res.discountAmount}`,
        });
      }
    } catch (e: any) {
      setCouponMessage({ type: 'error', text: e.message || 'Invalid coupon code.' });
    } finally {
      setValidatingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setDiscountAmount(0);
    setCouponCode('');
    setCouponMessage(null);
  };

  const handleNextStep = () => {
    setError(null);
    if (step === 1) {
      if (!selectedPuja) {
        setError('Please select a puja ceremony.');
        return;
      }
      if (!selectedPandit) {
        setError('Please select a verified Vedic scholar.');
        return;
      }
      setStep(2);
    } else if (step === 2) {
      if (!selectedDate || !selectedTimeSlot) {
        setError('Please choose an auspicious date and time slot.');
        return;
      }
      setStep(3);
    } else if (step === 3) {
      if (!venueAddress.trim()) {
        setError('Please provide your complete puja venue address.');
        return;
      }
      if (!city.trim() || !pincode.trim()) {
        setError('City and postal pincode are required.');
        return;
      }
      setStep(4);
    }
  };

  const handleConfirmBooking = () => {
    if (!selectedPuja || !selectedPandit) {
      setError('Please ensure puja and pandit are selected.');
      return;
    }
    setShowPaymentModal(true);
  };

  const handlePaymentComplete = async (paymentDetails: PaymentSuccessDetails) => {
    if (!selectedPuja || !selectedPandit) return;

    try {
      setSubmitting(true);
      setError(null);

      const currentUser = await storage.getUser().catch(() => null);
      const custName =
        currentUser?.fullName ||
        (currentUser?.firstName ? `${currentUser.firstName} ${currentUser.lastName || ''}`.trim() : 'Devotee');
      const custPhone = currentUser?.phoneNumber || '';

      const kitName =
        selectedKitTier === 'NONE'
          ? 'Without Samagri (Self-arranged)'
          : selectedKitTier === 'BASIC'
          ? 'Basic Puja Kit (21 Items)'
          : 'Complete Puja Kit (54+ Sacred Items)';

      const booking = await api.createBooking({
        pujaId: selectedPuja.id || selectedPuja.slug,
        panditProfileId: selectedPandit.id,
        pujaKitId: selectedKitId || undefined,
        recommendationLogId: recommendationLogId || undefined,
        couponCode: appliedCoupon?.code || undefined,
        pujaDate: selectedDate,
        pujaTimeSlot: selectedTimeSlot,
        pujaLanguage: selectedLanguage,
        venueAddress: venueAddress.trim(),
        city: city.trim(),
        pincode: pincode.trim(),
        includeSamagri: selectedKitId ? kitCost > 0 : selectedKitTier !== 'NONE',
        specialInstructions: `${specialInstructions ? specialInstructions + ' | ' : ''}Kit: ${selectedConfiguredKit?.name || kitName} | ${appliedCoupon ? 'Coupon: ' + appliedCoupon.code + ' (-₹' + discountAmount + ') | ' : ''}Paid via ${paymentDetails.method} (Txn: ${paymentDetails.paymentId})`,
        customerName: custName,
        customerPhone: custPhone,
        paymentMethod: paymentDetails.method,
        paymentStatus: paymentDetails.method === 'CASH' ? 'PENDING' : 'PAID',
        transactionId: paymentDetails.paymentId,
      });

      if (!booking || !booking.id) {
        throw new Error('Server did not return a confirmed booking reference.');
      }

      // Ensure local object has all needed display properties
      const enrichedBooking: Booking = {
        ...booking,
        puja: booking.puja || selectedPuja,
        panditProfile: booking.panditProfile || (selectedPandit as any),
        pujaDate: booking.pujaDate || selectedDate,
        pujaTimeSlot: booking.pujaTimeSlot || selectedTimeSlot,
        venueAddress: booking.venueAddress || venueAddress,
        city: booking.city || city,
        pincode: booking.pincode || pincode,
        totalAmount: booking.totalAmount || totalAmount,
        totalPrice: booking.totalPrice || booking.totalAmount || totalAmount,
        status: booking.status || 'CONFIRMED',
      };

      onBookingSuccess(enrichedBooking);
    } catch (e: any) {
      const errMsg =
        e?.message ||
        'Booking could not be confirmed on the server. The selected slot may have just been booked.';
      setError(errMsg);
      setShowPaymentModal(false);
      Alert.alert('Booking Failed', errMsg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.safe}>
      {/* Top Header */}
      <View style={[styles.topBar, { paddingTop: headerPaddingTop, height: 50 + headerPaddingTop }]}>
        <TouchableOpacity
          onPress={() => {
            if (step > 1) {
              setStep((step - 1) as any);
            } else {
              onBack();
            }
          }}
          style={styles.backBtn}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={24} color={colors.primary} />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>{t('booking_title')}</Text>
        <View style={{ width: 36 }} />
      </View>

      {/* 4-Step Progress Indicator */}
      <View style={styles.progressContainer}>
        <View style={styles.stepsRow}>
          {[
            { num: 1, label: t('booking_step1') },
            { num: 2, label: t('booking_step2') },
            { num: 3, label: t('booking_step3') },
            { num: 4, label: t('booking_step4') },
          ].map((item) => {
            const isActive = step >= item.num;
            const isCurrent = step === item.num;
            return (
              <View key={item.num} style={styles.stepIndicator}>
                <View
                  style={[
                    styles.stepBadge,
                    isActive && styles.stepBadgeActive,
                    isCurrent && styles.stepBadgeCurrent,
                  ]}
                >
                  <Text style={[styles.stepBadgeText, isActive && styles.stepBadgeTextActive]}>
                    {item.num}
                  </Text>
                </View>
                <Text style={[styles.stepLabelText, isCurrent && styles.stepLabelTextCurrent]}>
                  {item.label}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      {error && (
        <View style={styles.errorBox}>
          <Ionicons name="alert-circle" size={18} color={colors.error} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {/* STEP 1: Puja & Pandit Selection */}
        {step === 1 && (
          <View style={styles.stepSection}>
            <Text style={styles.sectionTitle}>1. Confirm Ceremony & Pandit</Text>

            {/* Selected Puja Card */}
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Ionicons name="flame" size={20} color={colors.primary} />
                <Text style={styles.cardHeading}>Selected Ritual</Text>
              </View>
              {selectedPuja ? (
                <View style={styles.selectionBox}>
                  <Text style={styles.itemTitle}>{selectedPuja.title}</Text>
                  <Text style={styles.itemSubtitle}>
                    Duration: {selectedPuja.durationMinutes || 120} Mins • Base Dakshina: ₹
                    {selectedPuja.basePrice}
                  </Text>
                </View>
              ) : (
                <ActivityIndicator color={colors.primary} />
              )}
            </View>

            {/* Selected Pandit Card */}
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Ionicons name="school" size={20} color={colors.secondary} />
                <Text style={styles.cardHeading}>Assigned Vedic Pandit</Text>
              </View>

              {selectedPandit ? (
                <View style={styles.panditSelectCard}>
                  <View style={styles.avatar}>
                    <Ionicons name="person" size={24} color={colors.secondary} />
                  </View>
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text style={styles.itemTitle}>
                      {selectedPandit.fullName ||
                        (selectedPandit.user
                          ? `Pt. ${selectedPandit.user.firstName} ${selectedPandit.user.lastName || ''}`.trim()
                          : 'Pt. Radheshyam Joshi (Gurukul Certified)')}
                    </Text>
                    <Text style={styles.itemSubtitle}>
                      {selectedPandit.experienceYears || 10}+ Yrs Exp • {selectedPandit.city}
                    </Text>
                  </View>
                  <View style={styles.verifiedTag}>
                    <Ionicons name="shield-checkmark" size={12} color="#166534" />
                    <Text style={styles.verifiedTagText}>Verified</Text>
                  </View>
                </View>
              ) : loadingPandits ? (
                <ActivityIndicator color={colors.secondary} />
              ) : (
                <Text style={{ fontSize: 12, color: colors.error, paddingVertical: 8 }}>
                  No verified Pandits found for this selection. Please check another date or city.
                </Text>
              )}

              {/* Other Available Pandits */}
              {availablePandits.length > 1 && (
                <View style={{ marginTop: 12 }}>
                  <Text style={styles.subtextPrompt}>Or choose another verified Purohit:</Text>
                  <View style={{ marginTop: 8, gap: 8 }}>
                    {availablePandits.map((p) => (
                      <TouchableOpacity
                        key={p.id}
                        onPress={() => setSelectedPandit(p)}
                        style={[
                          styles.panditChip,
                          { width: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 14 },
                          selectedPandit?.id === p.id && styles.panditChipActive,
                        ]}
                      >
                        <View style={{ flex: 1 }}>
                          <Text
                            style={[
                              styles.panditChipText,
                              selectedPandit?.id === p.id && styles.panditChipTextActive,
                            ]}
                          >
                            Pt. {p.fullName ? p.fullName.replace(/^Pt\.?\s*/i, '') : (p.user?.firstName || 'Purohit')}
                          </Text>
                          <Text style={{ fontSize: 11, color: selectedPandit?.id === p.id ? '#FEF3C7' : '#64748B', marginTop: 2 }}>
                            {p.city || 'Pune'} • {p.experienceYears || 5}+ Yrs Exp
                          </Text>
                        </View>
                        <Text
                          style={[
                            styles.panditChipText,
                            selectedPandit?.id === p.id && styles.panditChipTextActive,
                          ]}
                        >
                          ₹{p.basePrice || 2100}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}
            </View>
          </View>
        )}

        {/* STEP 2: Interactive Vedic Calendar & AM/PM Time Selector */}
        {step === 2 && (
          <View style={styles.stepSection}>
            <Text style={styles.sectionTitle}>2. Auspicious Date & Muhurat Slot</Text>

            {/* Selected Date & Time Live Banner */}
            <View style={styles.auspiciousBanner}>
              <View style={styles.bannerIconBox}>
                <Ionicons name="calendar" size={20} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.bannerHeading}>Selected Sacred Muhurat</Text>
                <Text style={styles.bannerSubtext}>
                  {selectedDate} • {selectedTimeSlot}
                </Text>
              </View>
              <View style={styles.shubhPill}>
                <Text style={styles.shubhPillText}>शुभ मुहूर्त</Text>
              </View>
            </View>

            {/* Interactive Calendar Card */}
            <View style={styles.calendarCard}>
              {/* Month Navigation */}
              <View style={styles.calMonthHeader}>
                <TouchableOpacity
                  onPress={handlePrevCalMonth}
                  style={styles.calArrowBtn}
                  activeOpacity={0.7}
                >
                  <Ionicons name="chevron-back" size={18} color={colors.primary} />
                </TouchableOpacity>
                <Text style={styles.calMonthTitle}>
                  {new Date(calYear, calMonth, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                </Text>
                <TouchableOpacity
                  onPress={handleNextCalMonth}
                  style={styles.calArrowBtn}
                  activeOpacity={0.7}
                >
                  <Ionicons name="chevron-forward" size={18} color={colors.primary} />
                </TouchableOpacity>
              </View>

              {/* Day Names Row */}
              <View style={styles.calWeekdaysRow}>
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                  <Text key={d} style={styles.calWeekdayText}>{d}</Text>
                ))}
              </View>

              {/* Weeks Grid */}
              {calWeeks.map((week, wIdx) => (
                <View key={`week-${wIdx}`} style={styles.calWeekRow}>
                  {week.days.map((day, dIdx) => {
                    if (day === null) {
                      return <View key={`empty-${dIdx}`} style={styles.calDayCell} />;
                    }

                    const isMuhurat = calMuhuratDays.includes(day);
                    const isSelected = selectedDay === day;
                    const isToday =
                      calYear === today.getFullYear() &&
                      calMonth === today.getMonth() &&
                      day === today.getDate();

                    return (
                      <TouchableOpacity
                        key={`day-${day}`}
                        onPress={() => handleSelectCalendarDay(day)}
                        style={[
                          styles.calDayCell,
                          isSelected && styles.calDaySelected,
                          isToday && !isSelected && styles.calDayToday,
                        ]}
                        activeOpacity={0.7}
                      >
                        <Text
                          style={[
                            styles.calDayText,
                            isSelected && styles.calDayTextSelected,
                            isToday && !isSelected && styles.calDayTextToday,
                            isMuhurat && !isSelected && !isToday && styles.calDayTextMuhurat,
                          ]}
                        >
                          {day}
                        </Text>
                        {isMuhurat && (
                          <View
                            style={[
                              styles.calMuhuratDot,
                              isSelected && { backgroundColor: '#FFF' },
                            ]}
                          />
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ))}

              {/* Calendar Legend */}
              <View style={styles.calLegendRow}>
                <View style={styles.legendItem}>
                  <View style={[styles.calMuhuratDot, { marginRight: 4 }]} />
                  <Text style={styles.legendText}>Auspicious Muhurat Date</Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.calDayTodayDot, { marginRight: 4 }]} />
                  <Text style={styles.legendText}>Today</Text>
                </View>
              </View>
            </View>

            {/* Time Selector Card */}
            <View style={styles.card}>
              <View style={styles.timeHeaderRow}>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={styles.fieldLabel}>Preferred Muhurat & Time</Text>
                  <Text style={styles.helperText}>Select Shubh Choghadiya or set custom AM/PM timing</Text>
                </View>
                <TouchableOpacity
                  onPress={() => setUseCustomTime(!useCustomTime)}
                  style={[styles.customToggleBtn, useCustomTime && styles.customToggleBtnActive]}
                  activeOpacity={0.7}
                >
                  <Ionicons name="time" size={14} color={useCustomTime ? colors.textWhite : colors.primary} />
                  <Text style={[styles.customToggleText, useCustomTime && styles.customToggleTextActive]}>
                    {useCustomTime ? 'Use Vedic Presets' : 'Custom AM/PM'}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Mode A: Custom Time Picker with AM / PM toggle */}
              {useCustomTime ? (
                <View style={styles.customPickerContainer}>
                  {/* Digital Clock Display with AM/PM */}
                  <View style={styles.clockDisplayRow}>
                    <Text style={styles.clockTimeLarge}>
                      {customHour}:{customMinute}
                    </Text>
                    <View style={styles.ampmToggleBox}>
                      <TouchableOpacity
                        onPress={() => handleApplyCustomTime(customHour, customMinute, 'AM')}
                        style={[styles.ampmBtn, customAmPm === 'AM' && styles.ampmBtnActive]}
                        activeOpacity={0.7}
                      >
                        <Text style={[styles.ampmText, customAmPm === 'AM' && styles.ampmTextActive]}>
                          AM
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => handleApplyCustomTime(customHour, customMinute, 'PM')}
                        style={[styles.ampmBtn, customAmPm === 'PM' && styles.ampmBtnActive]}
                        activeOpacity={0.7}
                      >
                        <Text style={[styles.ampmText, customAmPm === 'PM' && styles.ampmTextActive]}>
                          PM
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* Hour Selector */}
                  <Text style={styles.subtextPrompt}>Select Hour (तास निवडा):</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 8 }}>
                    {QUICK_HOURS.map((h) => (
                      <TouchableOpacity
                        key={`h-${h}`}
                        onPress={() => handleApplyCustomTime(h, customMinute, customAmPm)}
                        style={[styles.timeChip, customHour === h && styles.timeChipActive]}
                        activeOpacity={0.7}
                      >
                        <Text style={[styles.timeChipText, customHour === h && styles.timeChipTextActive]}>
                          {h}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>

                  {/* Minute Selector */}
                  <Text style={styles.subtextPrompt}>Select Minute (मिनिटे निवडा):</Text>
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                    {QUICK_MINUTES.map((m) => (
                      <TouchableOpacity
                        key={`m-${m}`}
                        onPress={() => handleApplyCustomTime(customHour, m, customAmPm)}
                        style={[styles.timeChip, { flex: 1 }, customMinute === m && styles.timeChipActive]}
                        activeOpacity={0.7}
                      >
                        <Text style={[styles.timeChipText, customMinute === m && styles.timeChipTextActive]}>
                          :{m}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              ) : (
                /* Mode B: Live Backend Slot Availability & Vedic Muhurat Slots */
                <View style={{ marginTop: 6 }}>
                  {loadingAvailability && (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                      <ActivityIndicator size="small" color={colors.primary} />
                      <Text style={{ fontSize: 11, color: colors.textSecondary }}>
                        Checking {selectedPandit?.fullName || 'Pandit'}&apos;s live availability for {selectedDate}...
                      </Text>
                    </View>
                  )}
                  {(backendAvailability?.slots || VEDIC_MUHURAT_SLOTS.map((s) => ({
                    slotId: s.id,
                    label: `${s.time} (${s.label.split('(')[0].trim()})`,
                    time: s.time,
                    description: s.desc,
                    available: true,
                    reason: null,
                  }))).map((slot: any) => {
                    const isBooked = slot.available === false;
                    const isSelected = !isBooked && (selectedTimeSlot === slot.label || selectedTimeSlot.startsWith(slot.time));
                    return (
                      <TouchableOpacity
                        key={slot.slotId || slot.id}
                        disabled={isBooked}
                        style={[
                          styles.vedicSlotItem,
                          isSelected && styles.vedicSlotItemActive,
                          isBooked && { opacity: 0.5, backgroundColor: '#F3F4F6' },
                        ]}
                        onPress={() => {
                          setSelectedTimeSlot(slot.label);
                          const [h, mAmPm] = String(slot.time || '09:00 AM').split(':');
                          const [m, ampm] = (mAmPm || '00 AM').split(' ');
                          setCustomHour(h);
                          setCustomMinute(m);
                          setCustomAmPm((ampm as 'AM' | 'PM') || 'AM');
                        }}
                        activeOpacity={0.7}
                      >
                        <Ionicons
                          name={isBooked ? 'close-circle' : isSelected ? 'radio-button-on' : 'radio-button-off'}
                          size={18}
                          color={isBooked ? '#DC2626' : isSelected ? colors.primary : colors.textSecondary}
                        />
                        <View style={{ flex: 1, marginLeft: 8 }}>
                          <Text style={[styles.vedicSlotTitle, isSelected && styles.vedicSlotTitleActive]}>
                            {slot.label}
                          </Text>
                          <Text style={[styles.vedicSlotDesc, isBooked && { color: '#B91C1C' }]}>
                            {isBooked ? (slot.reason || 'Unavailable / Booked') : (slot.description || slot.desc)}
                          </Text>
                        </View>
                        <View style={[styles.timeTag, isBooked && { backgroundColor: '#FEE2E2' }]}>
                          <Text style={[styles.timeTagText, isBooked && { color: '#991B1B' }]}>
                            {isBooked ? 'Booked' : 'Open'}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </View>
          </View>
        )}

        {/* STEP 3: Venue & Language */}
        {step === 3 && (
          <View style={styles.stepSection}>
            <Text style={styles.sectionTitle}>3. Venue Address & Language</Text>

            <View style={styles.card}>
              <Input
                label="Puja Venue Street Address"
                placeholder="Flat / House No., Society / Landmark"
                value={venueAddress}
                onChangeText={setVenueAddress}
                leftIcon="home-outline"
              />

              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Input
                    label="City"
                    placeholder="e.g. Pune"
                    value={city}
                    onChangeText={setCity}
                    leftIcon="location-outline"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Input
                    label="Pincode"
                    placeholder="411001"
                    value={pincode}
                    onChangeText={setPincode}
                    keyboardType="numeric"
                    leftIcon="mail-outline"
                  />
                </View>
              </View>

              <Text style={[styles.fieldLabel, { marginTop: 12 }]}>
                Preferred Chanting & Explanation Language
              </Text>
              <View style={styles.chipsWrap}>
                {LANGUAGES.map((lang) => {
                  const isSelected = selectedLanguage === lang;
                  return (
                    <TouchableOpacity
                      key={lang}
                      style={[styles.langChip, isSelected && styles.langChipActive]}
                      onPress={() => setSelectedLanguage(lang)}
                    >
                      <Text
                        style={[styles.langChipText, isSelected && styles.langChipTextActive]}
                      >
                        {lang}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Input
                label="Special Ritual Instructions (Gotra, specific mantras)"
                placeholder="e.g. Kashyap gotra, require Navgrah Hawan..."
                value={specialInstructions}
                onChangeText={setSpecialInstructions}
                multiline
                numberOfLines={2}
                style={{ height: 60, marginTop: 12 }}
              />
            </View>
          </View>
        )}

        {/* STEP 4: Summary & Dakshina Breakdown */}
        {step === 4 && (
          <View style={styles.stepSection}>
            <Text style={styles.sectionTitle}>4. Review & Confirm Booking</Text>

            {/* Sacred Booking Overview Card */}
            <View style={styles.summaryCard}>
              <Text style={styles.summaryRitualTitle}>{selectedPuja?.title}</Text>
              <Text style={styles.summaryPanditLine}>
                Conducted by:{' '}
                {selectedPandit?.fullName ||
                  (selectedPandit?.user?.firstName
                    ? `Pt. ${selectedPandit.user.firstName} ${selectedPandit.user.lastName || ''}`.trim()
                    : 'Verified Pandit')}
              </Text>

              <View style={styles.divider} />

              <View style={styles.summaryRow}>
                <Ionicons name="calendar-outline" size={16} color={colors.textSecondary} />
                <Text style={styles.summaryRowText}>Date: {selectedDate}</Text>
              </View>

              <View style={styles.summaryRow}>
                <Ionicons name="time-outline" size={16} color={colors.textSecondary} />
                <Text style={styles.summaryRowText}>Muhurat: {selectedTimeSlot}</Text>
              </View>

              <View style={styles.summaryRow}>
                <Ionicons name="location-outline" size={16} color={colors.textSecondary} />
                <Text style={styles.summaryRowText} numberOfLines={2}>
                  Venue: {venueAddress}, {city} - {pincode}
                </Text>
              </View>

              <View style={styles.summaryRow}>
                <Ionicons name="chatbubble-outline" size={16} color={colors.textSecondary} />
                <Text style={styles.summaryRowText}>Language: {selectedLanguage}</Text>
              </View>
            </View>

            {/* Configured Puja Kit Selection */}
            <View style={styles.card}>
              <View style={styles.kitSectionHeader}>
                <View style={styles.kitHeaderIconCircle}>
                  <Ionicons name="gift" size={18} color="#D97706" />
                </View>
                <View style={{ flex: 1, marginLeft: 8 }}>
                  <Text style={styles.kitSectionTitle}>Puja Kit Selection / पूजा सामग्री पर्याय</Text>
                  <Text style={styles.kitSectionSub}>
                    {configuredKits.length > 0
                      ? 'Configured kits for this Pooja from database'
                      : 'Choose temple-certified samagri pack or arrange your own'}
                  </Text>
                </View>
              </View>

              {configuredKits.length > 0 ? (
                configuredKits.map((kit: any) => {
                  const active = selectedKitId === kit.id;
                  const items = Array.isArray(kit.includedItems) ? kit.includedItems : [];
                  return (
                    <TouchableOpacity
                      key={kit.id}
                      disabled={!kit.isAvailable}
                      style={[
                        styles.kitOptionCard,
                        active && styles.kitOptionCardActive,
                        !kit.isAvailable && { opacity: 0.5 },
                      ]}
                      activeOpacity={0.85}
                      onPress={() => {
                        setSelectedKitId(kit.id);
                        if (kit.kitType) setSelectedKitTier(kit.kitType);
                      }}
                    >
                      <View style={styles.kitRadioCircle}>
                        {active && <View style={styles.kitRadioDot} />}
                      </View>
                      <View style={{ flex: 1, marginLeft: 10 }}>
                        <View style={styles.kitTitleRow}>
                          <Text style={styles.kitOptionTitle}>{kit.name}</Text>
                          <Text style={Number(kit.price) === 0 ? styles.kitPriceFree : styles.kitPrice}>
                            {Number(kit.price) === 0
                              ? '₹0 (Free)'
                              : `+ ₹${Number(kit.price).toLocaleString('en-IN')}`}
                          </Text>
                        </View>
                        {kit.description ? (
                          <Text style={styles.kitOptionDesc}>{kit.description}</Text>
                        ) : null}
                        {items.length > 0 && (
                          <Text style={styles.kitOptionDesc}>
                            Includes ({items.length}):{' '}
                            {items
                              .map((i: any) =>
                                typeof i === 'string' ? i : `${i.name}${i.quantity ? ` (${i.quantity})` : ''}`,
                              )
                              .join(', ')}
                          </Text>
                        )}
                        <View style={styles.kitMetaRow}>
                          <Text style={styles.kitMetaText}>Items: {items.length}</Text>
                          <Text style={kit.isAvailable ? styles.kitStatusAvail : { fontSize: 11, color: '#DC2626', fontWeight: '700' }}>
                            {kit.isAvailable ? '✓ Available' : 'Unavailable'}
                          </Text>
                        </View>
                      </View>
                    </TouchableOpacity>
                  );
                })
              ) : (
                <>
                  <TouchableOpacity
                    style={[styles.kitOptionCard, selectedKitTier === 'NONE' && styles.kitOptionCardActive]}
                    activeOpacity={0.85}
                    onPress={() => setSelectedKitTier('NONE')}
                  >
                    <View style={styles.kitRadioCircle}>
                      {selectedKitTier === 'NONE' && <View style={styles.kitRadioDot} />}
                    </View>
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <View style={styles.kitTitleRow}>
                        <Text style={styles.kitOptionTitle}>1. Without Samagri</Text>
                        <Text style={styles.kitPriceFree}>₹0 (Free)</Text>
                      </View>
                      <Text style={styles.kitOptionDesc}>
                        Devotee arranges sacred samagri using the checklist.
                      </Text>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.kitOptionCard, selectedKitTier === 'BASIC' && styles.kitOptionCardActive]}
                    activeOpacity={0.85}
                    onPress={() => setSelectedKitTier('BASIC')}
                  >
                    <View style={styles.kitRadioCircle}>
                      {selectedKitTier === 'BASIC' && <View style={styles.kitRadioDot} />}
                    </View>
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <View style={styles.kitTitleRow}>
                        <Text style={styles.kitOptionTitle}>2. Basic Puja Kit</Text>
                        <Text style={styles.kitPrice}>+ ₹{baseSamagriPrice}</Text>
                      </View>
                      <Text style={styles.kitOptionDesc}>
                        Essential consecrated samagri packed by DevSutra.
                      </Text>
                    </View>
                  </TouchableOpacity>
                </>
              )}
            </View>

            {/* Sacred Coupons & Special Offers Section */}
            <View style={styles.card}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Ionicons name="pricetag" size={16} color={colors.primary} />
                  <Text style={styles.sectionHeading}>Apply Sacred Coupon / कूपन कोड</Text>
                </View>
                {appliedCoupon && (
                  <TouchableOpacity onPress={handleRemoveCoupon}>
                    <Text style={{ fontSize: 12, color: colors.error, fontWeight: '700' }}>Remove</Text>
                  </TouchableOpacity>
                )}
              </View>

              {appliedCoupon ? (
                <View style={styles.appliedCouponBanner}>
                  <Ionicons name="checkmark-circle" size={18} color="#166534" />
                  <View style={{ flex: 1, marginLeft: 8 }}>
                    <Text style={styles.appliedCouponTitle}>Coupon &lsquo;{appliedCoupon.code}&rsquo; Active</Text>
                    <Text style={styles.appliedCouponDesc}>You saved ₹{discountAmount} on this puja dakshina.</Text>
                  </View>
                </View>
              ) : (
                <>
                  <View style={styles.couponInputRow}>
                    <TextInput
                      style={styles.couponTextInput}
                      placeholder="Enter promo code (e.g. SHUBHARAMBH)"
                      placeholderTextColor="#94A3B8"
                      value={couponCode}
                      onChangeText={(t) => setCouponCode(t.toUpperCase())}
                      autoCapitalize="characters"
                    />
                    <TouchableOpacity
                      style={styles.applyCouponBtn}
                      onPress={() => handleApplyCoupon()}
                      disabled={validatingCoupon}
                    >
                      {validatingCoupon ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <Text style={styles.applyCouponBtnText}>Apply</Text>
                      )}
                    </TouchableOpacity>
                  </View>

                  {couponMessage && (
                    <Text style={[styles.couponMsg, couponMessage.type === 'error' ? styles.couponMsgError : styles.couponMsgSuccess]}>
                      {couponMessage.text}
                    </Text>
                  )}

                  {/* Available Offers Carousel */}
                  {availableCoupons.length > 0 && (
                    <View style={{ marginTop: 12 }}>
                      <Text style={styles.availableOffersLabel}>Special Festive Offers for You:</Text>
                      <View style={{ gap: 8, marginTop: 6 }}>
                        {availableCoupons.map((c: any) => (
                          <TouchableOpacity
                            key={c.id || c.code}
                            style={styles.couponOfferCard}
                            onPress={() => handleApplyCoupon(c.code)}
                          >
                            <View style={{ flex: 1 }}>
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                <View style={styles.couponCodePill}>
                                  <Text style={styles.couponCodePillText}>{c.code}</Text>
                                </View>
                                <Text style={styles.couponOfferTitle}>
                                  {c.discountAmount ? `₹${c.discountAmount} OFF` : `${c.discountPct}% OFF`}
                                </Text>
                              </View>
                              <Text style={styles.couponOfferDesc}>
                                {c.minSpend ? `Min booking amount: ₹${c.minSpend}` : 'Valid on all Vedic ceremonies'}
                              </Text>
                            </View>
                            <Text style={styles.tapToApplyText}>TAP TO APPLY</Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>
                  )}
                </>
              )}
            </View>

            {/* Complete Price Breakdown Ledger */}
            <View style={styles.card}>
              <Text style={styles.sectionHeading}>Complete Price Breakdown / दक्षिणा विवरण</Text>

              <View style={styles.ledgerRow}>
                <Text style={styles.ledgerLabel}>Puja Base Charges & Vidhi</Text>
                <Text style={styles.ledgerVal}>₹{basePujaPrice}</Text>
              </View>

              <View style={styles.ledgerRow}>
                <Text style={styles.ledgerLabel}>Pandit Dakshina ({selectedPandit?.fullName || 'Verified Priest'})</Text>
                <Text style={styles.ledgerVal}>
                  {panditDakshina > 0 ? `+ ₹${panditDakshina}` : 'Included in Base Charges'}
                </Text>
              </View>

              <View style={styles.ledgerRow}>
                <Text style={styles.ledgerLabel}>
                  {selectedConfiguredKit?.name || backendPricing?.kitName || 'Puja Kit'}
                </Text>
                <Text style={styles.ledgerVal}>
                  {kitCost === 0 ? '₹0 (Self arranged)' : `+ ₹${kitCost}`}
                </Text>
              </View>

              <View style={styles.ledgerRow}>
                <Text style={styles.ledgerLabel}>Travel & Transportation ({city})</Text>
                <Text style={[styles.ledgerVal, travelCharges === 0 && { color: '#166534' }]}>
                  {travelCharges > 0 ? `+ ₹${travelCharges}` : 'INCLUDED (₹0)'}
                </Text>
              </View>

              <View style={styles.ledgerRow}>
                <Text style={styles.ledgerLabel}>Other / Platform Seva Charges</Text>
                <Text style={styles.ledgerVal}>+ ₹{otherCharges}</Text>
              </View>

              {effectiveDiscount > 0 && (
                <View style={styles.ledgerRow}>
                  <Text style={[styles.ledgerLabel, { color: '#166534', fontWeight: '700' }]}>
                    Festive Coupon Discount ({appliedCoupon?.code})
                  </Text>
                  <Text style={[styles.ledgerVal, { color: '#166534', fontWeight: '700' }]}>
                    - ₹{effectiveDiscount}
                  </Text>
                </View>
              )}

              <View style={[styles.divider, { marginVertical: 10 }]} />

              <View style={styles.ledgerRow}>
                <Text style={styles.totalLabel}>Final Payable Amount (एकूण दक्षिणा)</Text>
                <Text style={styles.totalVal}>₹{totalAmount}</Text>
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Bottom Action Footer */}
      <View style={styles.footerBar}>
        <View>
          <Text style={styles.footerLabel}>Total Dakshina</Text>
          <Text style={styles.footerAmount}>₹{totalAmount}</Text>
        </View>

        {step < 4 ? (
          <Button
            title="Continue"
            variant="primary"
            size="md"
            onPress={handleNextStep}
            icon={<Ionicons name="arrow-forward" size={16} color={colors.textWhite} />}
          />
        ) : (
          <Button
            title={submitting ? 'Processing...' : 'Proceed to Payment'}
            variant="secondary"
            size="md"
            onPress={handleConfirmBooking}
            loading={submitting}
            icon={<Ionicons name="card" size={18} color={colors.textWhite} />}
          />
        )}
      </View>

      <PaymentGatewayModal
        visible={showPaymentModal}
        totalAmount={totalAmount}
        itemTitle={`${selectedPuja?.title || 'Vedic Ceremony'} Dakshina`}
        onClose={() => setShowPaymentModal(false)}
        onPaymentSuccess={handlePaymentComplete}
      />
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
  },
  progressContainer: {
    backgroundColor: colors.surface,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  stepsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  stepIndicator: {
    alignItems: 'center',
  },
  stepBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.backgroundDark,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  stepBadgeActive: {
    backgroundColor: colors.secondaryLight,
    borderColor: colors.secondary,
  },
  stepBadgeCurrent: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  stepBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  stepBadgeTextActive: {
    color: colors.textWhite,
  },
  stepLabelText: {
    fontSize: 10,
    color: colors.textSecondary,
    marginTop: 4,
  },
  stepLabelTextCurrent: {
    color: colors.primary,
    fontWeight: '700',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FDE8E8',
    padding: 10,
    marginHorizontal: 16,
    marginTop: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.error,
  },
  errorText: {
    fontSize: 12,
    color: colors.error,
    marginLeft: 8,
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 90,
  },
  stepSection: {
    gap: 14,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 4,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  cardHeading: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  selectionBox: {
    backgroundColor: colors.backgroundLight,
    padding: 12,
    borderRadius: 10,
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  itemSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  panditSelectCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.secondaryLight,
    padding: 12,
    borderRadius: 10,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifiedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  verifiedTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#166534',
  },
  subtextPrompt: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  panditChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: colors.backgroundDark,
    marginRight: 8,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  panditChipActive: {
    backgroundColor: colors.secondary,
    borderColor: colors.secondary,
  },
  panditChipText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  panditChipTextActive: {
    color: colors.textWhite,
    fontWeight: '700',
  },
  // Auspicious Banner & Interactive Calendar Styles
  auspiciousBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#F59E0B',
    borderRadius: 14,
    padding: 12,
    marginBottom: 14,
    gap: 10,
  },
  bannerIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FDE68A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerHeading: {
    fontSize: 11,
    fontWeight: '700',
    color: '#92400E',
    textTransform: 'uppercase',
  },
  bannerSubtext: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.primary,
    marginTop: 1,
  },
  shubhPill: {
    backgroundColor: '#B45309',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  shubhPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  calendarCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.borderLight,
    marginBottom: 14,
  },
  calMonthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
    marginBottom: 10,
  },
  calArrowBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.backgroundLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calMonthTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  calWeekdaysRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingBottom: 6,
  },
  calWeekdayText: {
    width: 38,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  calWeekRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 4,
  },
  calDayCell: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  calDaySelected: {
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 3,
  },
  calDayToday: {
    borderWidth: 1.5,
    borderColor: '#D97706',
  },
  calDayText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  calDayTextSelected: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  calDayTextToday: {
    color: '#D97706',
    fontWeight: '800',
  },
  calDayTextMuhurat: {
    color: '#15803D',
    fontWeight: '800',
  },
  calMuhuratDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#16A34A',
    position: 'absolute',
    bottom: 3,
  },
  calDayTodayDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D97706',
  },
  calLegendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    paddingTop: 8,
    marginTop: 6,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendText: {
    fontSize: 10,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  timeHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  customToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
  },
  customToggleBtnActive: {
    backgroundColor: colors.primary,
  },
  customToggleText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  customToggleTextActive: {
    color: colors.textWhite,
  },
  customPickerContainer: {
    padding: 12,
    backgroundColor: colors.backgroundLight,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.borderLight,
    marginTop: 6,
  },
  clockDisplayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.borderLight,
    marginBottom: 12,
  },
  clockTimeLarge: {
    fontSize: 26,
    fontWeight: '900',
    color: colors.primary,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    letterSpacing: 2,
  },
  ampmToggleBox: {
    flexDirection: 'row',
    backgroundColor: colors.backgroundDark,
    borderRadius: 8,
    padding: 3,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  ampmBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  ampmBtnActive: {
    backgroundColor: colors.primary,
  },
  ampmText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  ampmTextActive: {
    color: colors.textWhite,
  },
  timeChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderLight,
    marginRight: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  timeChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  timeChipTextActive: {
    color: colors.textWhite,
  },
  vedicSlotItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.borderLight,
    marginBottom: 8,
    backgroundColor: colors.surface,
  },
  vedicSlotItemActive: {
    backgroundColor: colors.backgroundLight,
    borderColor: colors.primary,
  },
  vedicSlotTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  vedicSlotTitleActive: {
    color: colors.primary,
  },
  vedicSlotDesc: {
    fontSize: 10,
    color: colors.textSecondary,
    marginTop: 2,
  },
  timeTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: colors.backgroundDark,
  },
  timeTagText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.secondary,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 8,
  },
  helperText: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 4,
  },
  slotItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.borderLight,
    marginBottom: 8,
  },
  slotItemActive: {
    backgroundColor: colors.backgroundLight,
    borderColor: colors.primary,
  },
  slotText: {
    fontSize: 13,
    color: colors.textPrimary,
  },
  slotTextActive: {
    fontWeight: '700',
    color: colors.primary,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  langChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: colors.backgroundDark,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  langChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  langChipText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  langChipTextActive: {
    color: colors.textWhite,
    fontWeight: '700',
  },
  summaryCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  summaryRitualTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.primary,
  },
  summaryPanditLine: {
    fontSize: 13,
    color: colors.secondary,
    fontWeight: '700',
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderLight,
    marginVertical: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  summaryRowText: {
    fontSize: 13,
    color: colors.textPrimary,
    flex: 1,
  },
  samagriToggleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  samagriToggleActive: {
    borderColor: colors.secondary,
    backgroundColor: colors.secondaryLight,
  },
  samagriToggleTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.secondary,
  },
  samagriToggleDesc: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 3,
    lineHeight: 15,
  },
  samagriPrice: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.secondary,
    marginTop: 4,
  },
  sectionHeading: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 10,
  },
  ledgerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  ledgerLabel: {
    flex: 1,
    marginRight: 10,
    fontSize: 13,
    color: colors.textSecondary,
  },
  ledgerVal: {
    flexShrink: 0,
    textAlign: 'right',
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  totalLabel: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  totalVal: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.primary,
  },
  footerBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 4,
  },
  footerLabel: {
    fontSize: 10,
    color: colors.textSecondary,
  },
  footerAmount: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.primary,
  },
  appliedCouponBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    borderRadius: 12,
    padding: 12,
  },
  appliedCouponTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#166534',
  },
  appliedCouponDesc: {
    fontSize: 11,
    color: '#15803D',
    marginTop: 2,
  },
  couponInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  couponTextInput: {
    flex: 1,
    height: 44,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
    backgroundColor: '#F8FAFC',
  },
  applyCouponBtn: {
    height: 44,
    paddingHorizontal: 18,
    backgroundColor: colors.primary,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  applyCouponBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  couponMsg: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 6,
  },
  couponMsgError: {
    color: '#DC2626',
  },
  couponMsgSuccess: {
    color: '#166534',
  },
  availableOffersLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  couponOfferCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#FDE68A',
    backgroundColor: '#FFFBEB',
  },
  couponCodePill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: '#D97706',
  },
  couponCodePillText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  couponOfferTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#92400E',
  },
  couponOfferDesc: {
    fontSize: 10,
    color: '#B45309',
    marginTop: 2,
  },
  tapToApplyText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#B45309',
  },
  // 3-Tier Puja Kit Selection Styles
  kitSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  kitHeaderIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  kitSectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#26201E',
  },
  kitSectionSub: {
    fontSize: 11,
    color: '#7C6B5E',
    marginTop: 1,
  },
  kitOptionCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E8DAC8',
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
  },
  kitOptionCardActive: {
    borderColor: colors.primary,
    backgroundColor: '#FFFDF9',
  },
  kitRadioCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  kitRadioDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.primary,
  },
  kitTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  kitOptionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#26201E',
  },
  kitPrice: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.primary,
  },
  kitPriceFree: {
    fontSize: 12,
    fontWeight: '700',
    color: '#166534',
  },
  kitOptionDesc: {
    fontSize: 11,
    lineHeight: 16,
    color: '#554740',
  },
  kitMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#F5ECE1',
  },
  kitMetaText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#7C6B5E',
  },
  kitStatusAvail: {
    fontSize: 10,
    fontWeight: '700',
    color: '#166534',
  },
  kitStatusInStock: {
    fontSize: 10,
    fontWeight: '700',
    color: '#059669',
  },
  completeKitTag: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  completeKitTagText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#B45309',
  },
});
