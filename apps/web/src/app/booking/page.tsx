'use client';

import { Suspense, useState, useEffect, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/navbar/Navbar';
import Footer from '@/components/layout/Footer';
import { getClientToken, getSavedUserProfile } from '@/lib/auth';
import {
  Calendar,
  Clock,
  MapPin,
  CheckCircle2,
  Package,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Award,
  CreditCard,
  Flame,
  Star,
  Loader2,
  AlertCircle,
  Eye,
  X,
} from 'lucide-react';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'https://pujaconnect-api-he9b.onrender.com/api/v1';

function BookingContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const initialPujaSlug =
    searchParams.get('puja') || searchParams.get('service') || searchParams.get('slug') || '';
  const initialKitId = searchParams.get('kitId') || '';
  const initialPanditId = searchParams.get('panditId') || searchParams.get('pandit') || '';
  const initialCity = searchParams.get('city') || '';
  const initialDate = searchParams.get('date') || new Date(Date.now() + 86400000).toISOString().split('T')[0];
  const recommendationLogId = searchParams.get('recommendationLogId') || '';

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [customerName, setCustomerName] = useState<string>('Devotee');

  // Catalog & Selection State
  const [pujas, setPujas] = useState<any[]>([]);
  const [loadingPujas, setLoadingPujas] = useState(true);
  const [selectedPujaSlug, setSelectedPujaSlug] = useState<string>(initialPujaSlug);
  const [selectedPuja, setSelectedPuja] = useState<any>(null);
  const [selectedKitId, setSelectedKitId] = useState<string>(initialKitId);

  // Location & Date State
  const [city, setCity] = useState<string>(initialCity || 'Pune');
  const [venueAddress, setVenueAddress] = useState<string>('');
  const [pincode, setPincode] = useState<string>('411004');
  const [pujaDate, setPujaDate] = useState<string>(initialDate);
  const [pujaLanguage, setPujaLanguage] = useState<string>('Marathi');
  const [specialInstructions, setSpecialInstructions] = useState<string>('');

  // Pandits & Availability State
  const [eligiblePandits, setEligiblePandits] = useState<any[]>([]);
  const [loadingPandits, setLoadingPandits] = useState(false);
  const [selectedPandit, setSelectedPandit] = useState<any>(null);
  const [inspectPandit, setInspectPandit] = useState<any>(null);

  const [availability, setAvailability] = useState<any>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string>('');

  // Authoritative Backend Pricing Preview
  const [couponCode, setCouponCode] = useState<string>('');
  const [pricing, setPricing] = useState<any>(null);
  const [loadingPricing, setLoadingPricing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load authenticated user info & default saved address
  useEffect(() => {
    const profile = getSavedUserProfile();
    const token = getClientToken();
    if (profile) {
      setCustomerName(`${profile.firstName || ''} ${profile.lastName || ''}`.trim() || 'Devotee');
    }
    if (token && profile?.role === 'CUSTOMER') {
      fetch(`${API_BASE_URL}/customers/me`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((json) => {
          const cust = json?.data || json;
          if (!cust) return;
          setCustomerName(`${cust.firstName || ''} ${cust.lastName || ''}`.trim() || 'Devotee');
          const defaultAddr = cust.addresses?.find((a: any) => a.isDefault) || cust.addresses?.[0];
          if (!initialCity && (defaultAddr?.city || cust.city)) {
            setCity(defaultAddr?.city || cust.city);
          }
          if (defaultAddr?.addressLine1) {
            setVenueAddress(
              [defaultAddr.addressLine1, defaultAddr.addressLine2].filter(Boolean).join(', '),
            );
          }
          if (defaultAddr?.pincode || cust.pincode) {
            setPincode(defaultAddr?.pincode || cust.pincode);
          }
        })
        .catch(() => {});
    }
  }, [initialCity]);

  // 1. Fetch all active pujas from DB
  useEffect(() => {
    setLoadingPujas(true);
    fetch(`${API_BASE_URL}/pujas`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        const list = Array.isArray(json) ? json : json?.data || [];
        if (Array.isArray(list) && list.length > 0) {
          setPujas(list);
          const match = initialPujaSlug
            ? list.find(
                (p: any) =>
                  p.slug === initialPujaSlug ||
                  p.id === initialPujaSlug ||
                  p.title.toLowerCase().includes(initialPujaSlug.toLowerCase()),
              )
            : null;
          const target = match || list[0];
          setSelectedPujaSlug(target.slug);
          setSelectedPuja(target);
        }
      })
      .catch(() => setError('Unable to load Puja services from backend API.'))
      .finally(() => setLoadingPujas(false));
  }, [initialPujaSlug]);

  // 2. Fetch full details + configured Puja Kits whenever selectedPujaSlug changes
  useEffect(() => {
    if (!selectedPujaSlug) return;
    fetch(`${API_BASE_URL}/pujas/${encodeURIComponent(selectedPujaSlug)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        const detail = json?.data || json;
        if (!detail) return;
        setSelectedPuja(detail);
        const kits = Array.isArray(detail.kits) ? detail.kits : [];
        if (initialKitId && kits.some((k: any) => k.id === initialKitId)) {
          setSelectedKitId(initialKitId);
        } else {
          const avail = kits.find((k: any) => k.isAvailable && k.kitType === 'BASIC') || kits[0];
          setSelectedKitId(avail ? avail.id : '');
        }
      })
      .catch(() => {});
  }, [selectedPujaSlug, initialKitId]);

  // 3. Fetch eligible verified Pandits when puja, city, or date changes
  const fetchEligiblePandits = useCallback(async () => {
    if (!selectedPuja?.id) return;
    try {
      setLoadingPandits(true);
      const q = new URLSearchParams();
      q.set('pujaId', selectedPuja.id);
      if (city.trim()) q.set('city', city.trim());
      if (pujaDate) q.set('date', pujaDate);

      const res = await fetch(`${API_BASE_URL}/pandits?${q.toString()}`);
      if (res.ok) {
        const json = await res.json();
        const list = Array.isArray(json) ? json : json?.data || [];
        setEligiblePandits(list);
        if (initialPanditId) {
          const found = list.find((p: any) => p.id === initialPanditId);
          if (found) setSelectedPandit(found);
        } else if (list.length > 0 && (!selectedPandit || !list.some((p: any) => p.id === selectedPandit.id))) {
          setSelectedPandit(list[0]);
        } else if (list.length === 0) {
          setSelectedPandit(null);
        }
      }
    } catch {
      setEligiblePandits([]);
    } finally {
      setLoadingPandits(false);
    }
  }, [selectedPuja?.id, city, pujaDate, initialPanditId]);

  useEffect(() => {
    fetchEligiblePandits();
  }, [fetchEligiblePandits]);

  // 4. Fetch real slot availability for the selected Pandit & Date
  useEffect(() => {
    if (!selectedPandit?.id || !pujaDate) {
      setAvailability(null);
      return;
    }
    setLoadingSlots(true);
    setSelectedTimeSlot('');
    fetch(
      `${API_BASE_URL}/availability/pandit/${encodeURIComponent(selectedPandit.id)}?date=${encodeURIComponent(pujaDate)}`,
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        const av = json?.data || json;
        setAvailability(av);
        const firstOpen = av?.slots?.find((s: any) => s.available);
        if (firstOpen) {
          setSelectedTimeSlot(firstOpen.label);
        }
      })
      .catch(() => setAvailability(null))
      .finally(() => setLoadingSlots(false));
  }, [selectedPandit?.id, pujaDate]);

  // 5. Fetch authoritative backend pricing preview whenever puja, pandit, kit, or coupon changes
  const refreshPricing = useCallback(async () => {
    if (!selectedPuja?.id) return;
    try {
      setLoadingPricing(true);
      const res = await fetch(`${API_BASE_URL}/bookings/preview-price`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pujaId: selectedPuja.id,
          panditProfileId: selectedPandit?.id || undefined,
          pujaKitId: selectedKitId || undefined,
          couponCode: couponCode.trim() || undefined,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        setPricing(json?.data || json);
      }
    } catch {
      // ignore transient error
    } finally {
      setLoadingPricing(false);
    }
  }, [selectedPuja?.id, selectedPandit?.id, selectedKitId, couponCode]);

  useEffect(() => {
    refreshPricing();
  }, [refreshPricing]);

  const handleProceedToCheckout = () => {
    setError(null);
    if (!selectedPuja) {
      setError('Please select a Pooja service.');
      return;
    }
    if (!selectedPandit) {
      setError('Please select an eligible verified Pandit.');
      return;
    }
    if (!selectedTimeSlot) {
      setError('Please select an available time slot.');
      return;
    }
    if (!venueAddress.trim() || !city.trim() || !pincode.trim()) {
      setError('Please provide complete venue address, city, and pincode.');
      return;
    }

    const token = getClientToken();
    const user = getSavedUserProfile();
    if (!token || !user) {
      const nextUrl = `/booking?puja=${encodeURIComponent(selectedPuja.slug)}${selectedKitId ? `&kitId=${selectedKitId}` : ''}${recommendationLogId ? `&recommendationLogId=${recommendationLogId}` : ''}`;
      router.push(`/customer/login?redirect=${encodeURIComponent(nextUrl)}`);
      return;
    }

    const q = new URLSearchParams({
      pujaId: selectedPuja.id,
      puja: selectedPuja.slug,
      title: selectedPuja.title,
      panditId: selectedPandit.id,
      panditName: selectedPandit.fullName,
      date: pujaDate,
      slot: selectedTimeSlot,
      language: pujaLanguage,
      city: city.trim(),
      address: venueAddress.trim(),
      pincode: pincode.trim(),
      amount: String(pricing?.finalPayableAmount ?? selectedPuja.basePrice),
    });
    if (selectedKitId) q.set('kitId', selectedKitId);
    if (couponCode.trim()) q.set('couponCode', couponCode.trim());
    if (specialInstructions.trim()) q.set('notes', specialInstructions.trim());
    if (recommendationLogId) q.set('recommendationLogId', recommendationLogId);

    router.push(`/checkout?${q.toString()}`);
  };

  const kits: any[] = Array.isArray(selectedPuja?.kits) ? selectedPuja.kits : [];
  const selectedKit = kits.find((k) => k.id === selectedKitId) || null;

  const steps = [
    { num: 1, title: 'Pooja & Kit', icon: Flame },
    { num: 2, title: 'Date & Location', icon: MapPin },
    { num: 3, title: 'Pandit & Slot', icon: Award },
    { num: 4, title: 'Booking Summary', icon: CheckCircle2 },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-ivory text-brown font-sans">
      <Navbar />

      <div className="bg-maroon-900 text-ivory py-10 border-b border-gold/40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold/15 border border-gold/40 text-gold-300 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>DevSutra Verified Vedic Reservation</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-heading font-bold text-ivory">
            Complete Your Puja & Pandit Booking
          </h1>
          <p className="text-xs sm:text-sm text-beige/85">
            Real database pricing, configured Puja Kits, eligible verified Pandits & live slot availability.
          </p>
        </div>
      </div>

      {/* Step Indicator */}
      <div className="bg-white border-b border-beige py-3.5 sticky top-20 z-20 shadow-xs overflow-x-auto">
        <div className="max-w-5xl mx-auto px-4 flex items-center justify-between min-w-[540px]">
          {steps.map((s) => (
            <button
              key={s.num}
              type="button"
              onClick={() => {
                if (s.num <= step) setStep(s.num as any);
              }}
              className={`flex items-center gap-2 text-xs font-bold transition cursor-pointer ${
                step === s.num
                  ? 'text-maroon'
                  : step > s.num
                  ? 'text-emerald-700'
                  : 'text-brown/45'
              }`}
            >
              <span
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                  step === s.num
                    ? 'bg-maroon text-ivory'
                    : step > s.num
                    ? 'bg-emerald-600 text-white'
                    : 'bg-beige text-brown/60'
                }`}
              >
                {step > s.num ? '✓' : s.num}
              </span>
              <span>{s.title}</span>
            </button>
          ))}
        </div>
      </div>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full">
        {error && (
          <div className="mb-6 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 bg-white rounded-3xl p-6 sm:p-8 border border-beige shadow-sacred space-y-6">
            {/* STEP 1: POOJA & KIT SELECTION */}
            {step === 1 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-heading font-bold text-maroon">
                    Step 1: Select Puja & Configured Puja Kit
                  </h2>
                  <p className="text-xs text-brown/70 mt-0.5">
                    Prices and kit options are loaded directly from the verified DevSutra database.
                  </p>
                </div>

                {loadingPujas ? (
                  <div className="py-10 flex items-center justify-center gap-2 text-xs text-maroon">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Loading pujas...</span>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-brown mb-1.5">
                        Selected Pooja Service
                      </label>
                      <select
                        value={selectedPujaSlug}
                        onChange={(e) => setSelectedPujaSlug(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-beige bg-ivory text-xs font-semibold text-maroon focus:outline-none focus:border-maroon"
                      >
                        {pujas.map((p) => (
                          <option key={p.id} value={p.slug}>
                            {p.title} — ₹{Number(p.basePrice).toLocaleString('en-IN')} ({p.durationMinutes} mins)
                          </option>
                        ))}
                      </select>
                    </div>

                    {selectedPuja && (
                      <div className="p-4 rounded-2xl bg-ivory border border-beige text-xs space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-maroon text-sm">{selectedPuja.title}</span>
                          <span className="font-bold text-maroon">
                            ₹{Number(selectedPuja.basePrice).toLocaleString('en-IN')}
                          </span>
                        </div>
                        <p className="text-brown/80">{selectedPuja.description}</p>
                      </div>
                    )}

                    {/* Configured Kits for this Puja */}
                    <div className="space-y-3 pt-2">
                      <h3 className="text-sm font-heading font-bold text-maroon flex items-center gap-1.5">
                        <Package className="w-4 h-4 text-gold-700" />
                        <span>Select Puja Kit Option</span>
                      </h3>
                      {kits.length === 0 ? (
                        <p className="text-xs text-brown/70">
                          No additional samagri kits configured for this puja. Proceeding with standard Vidhi.
                        </p>
                      ) : (
                        <div className="space-y-3">
                          {kits.map((kit) => {
                            const active = selectedKitId === kit.id;
                            const items = Array.isArray(kit.includedItems) ? kit.includedItems : [];
                            return (
                              <button
                                key={kit.id}
                                type="button"
                                disabled={!kit.isAvailable}
                                onClick={() => setSelectedKitId(kit.id)}
                                className={`w-full text-left p-4 rounded-2xl border-2 transition cursor-pointer ${
                                  active
                                    ? 'border-maroon bg-ivory shadow-xs'
                                    : 'border-beige bg-white hover:border-gold'
                                } ${!kit.isAvailable ? 'opacity-50 cursor-not-allowed' : ''}`}
                              >
                                <div className="flex items-center justify-between gap-2 text-xs">
                                  <span className="font-bold text-sm text-maroon">{kit.name}</span>
                                  <span className="font-bold text-emerald-700">
                                    {Number(kit.price) === 0
                                      ? '₹0 (Included)'
                                      : `+₹${Number(kit.price).toLocaleString('en-IN')}`}
                                  </span>
                                </div>
                                <p className="text-xs text-brown/75 mt-1">{kit.description}</p>
                                {items.length > 0 && (
                                  <p className="text-[11px] text-brown/70 mt-2">
                                    <strong>Includes ({items.length}): </strong>
                                    {items.map((it: any) => `${it.name || it}${it.quantity ? ` (${it.quantity})` : ''}`).join(', ')}
                                  </p>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div className="pt-4 border-t border-beige flex justify-end">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="px-6 py-2.5 bg-maroon hover:bg-maroon-800 text-ivory font-bold text-xs rounded-xl shadow flex items-center gap-2 cursor-pointer"
                  >
                    <span>Next: Date & Venue</span>
                    <ArrowRight className="w-4 h-4 text-gold-300" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: DATE & LOCATION */}
            {step === 2 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-heading font-bold text-maroon">
                    Step 2: Ceremony Date & Service Location
                  </h2>
                  <p className="text-xs text-brown/70 mt-0.5">
                    We filter Pandits who actively serve your city and are free on your selected date.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block font-bold text-brown mb-1">Ceremony Date *</label>
                    <input
                      type="date"
                      min={new Date().toISOString().split('T')[0]}
                      value={pujaDate}
                      onChange={(e) => setPujaDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-beige bg-ivory text-brown focus:outline-none focus:border-maroon"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-brown mb-1">Preferred Language *</label>
                    <select
                      value={pujaLanguage}
                      onChange={(e) => setPujaLanguage(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-beige bg-ivory text-brown focus:outline-none focus:border-maroon"
                    >
                      {['Marathi', 'Hindi', 'Sanskrit', 'Gujarati', 'English'].map((lang) => (
                        <option key={lang} value={lang}>
                          {lang}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-brown mb-1">City *</label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="e.g. Pune, Varanasi, Bengaluru"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-beige bg-ivory text-brown focus:outline-none focus:border-maroon"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-brown mb-1">PIN Code *</label>
                    <input
                      type="text"
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                      placeholder="411004"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-beige bg-ivory text-brown focus:outline-none focus:border-maroon"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-bold text-brown mb-1">Full Venue Address *</label>
                    <input
                      type="text"
                      value={venueAddress}
                      onChange={(e) => setVenueAddress(e.target.value)}
                      placeholder="Flat / House No., Society, Street, Landmark"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-beige bg-ivory text-brown focus:outline-none focus:border-maroon"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-bold text-brown mb-1">
                      Gotra / Special Sankalp Instructions (Optional)
                    </label>
                    <textarea
                      rows={2}
                      value={specialInstructions}
                      onChange={(e) => setSpecialInstructions(e.target.value)}
                      placeholder="Enter Gotra, Kuldevta, or ceremony notes..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-beige bg-ivory text-brown focus:outline-none focus:border-maroon"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-beige flex justify-between">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="px-5 py-2.5 border border-beige text-brown text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!venueAddress.trim() || !city.trim() || !pincode.trim()) {
                        setError('Please enter complete venue address, city, and PIN code.');
                        return;
                      }
                      setError(null);
                      setStep(3);
                    }}
                    className="px-6 py-2.5 bg-maroon hover:bg-maroon-800 text-ivory font-bold text-xs rounded-xl shadow flex items-center gap-2 cursor-pointer"
                  >
                    <span>Next: Eligible Pandits & Slots</span>
                    <ArrowRight className="w-4 h-4 text-gold-300" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: ELIGIBLE PANDIT SELECTION & REAL AVAILABILITY */}
            {step === 3 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-heading font-bold text-maroon">
                    Step 3: Choose Eligible Pandit & Available Slot
                  </h2>
                  <p className="text-xs text-brown/70 mt-0.5">
                    Showing verified, active Pandits eligible for {selectedPuja?.title} in {city}.
                  </p>
                </div>

                {loadingPandits ? (
                  <div className="py-8 flex items-center justify-center gap-2 text-xs text-maroon">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Checking verified Pandits for {city}...</span>
                  </div>
                ) : eligiblePandits.length === 0 ? (
                  <div className="p-6 rounded-2xl bg-amber-50 border border-amber-200 text-xs space-y-2">
                    <p className="font-bold text-amber-950">
                      No verified Pandits matched for &ldquo;{city}&rdquo; on this ceremony.
                    </p>
                    <p className="text-amber-900">
                      Try adjusting your city filter in Step 2 or choose a nearby major city (e.g., Pune, Varanasi, Ujjain, Bengaluru).
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {eligiblePandits.map((p) => {
                      const isSelected = selectedPandit?.id === p.id;
                      return (
                        <div
                          key={p.id}
                          onClick={() => setSelectedPandit(p)}
                          className={`p-4 rounded-2xl border-2 transition cursor-pointer ${
                            isSelected
                              ? 'border-maroon bg-ivory shadow-xs'
                              : 'border-beige bg-white hover:border-gold'
                          }`}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-bold text-sm text-maroon">{p.fullName}</span>
                                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                                  VERIFIED
                                </span>
                                <span className="flex items-center gap-0.5 text-[11px] font-bold text-amber-700">
                                  <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                                  {Number(p.averageRating || 0).toFixed(1)} ({p.totalReviews || 0})
                                </span>
                              </div>
                              <p className="text-[11px] text-brown/75">
                                {p.experienceYears} yrs exp • {p.city}, {p.state} • Languages:{' '}
                                {(p.languages || []).join(', ')}
                              </p>
                              <p className="text-[11px] text-brown/70">
                                Specializations: {(p.specializations || []).join(', ')}
                              </p>
                              <div className="flex flex-wrap gap-3 text-[11px] pt-1 text-brown/80">
                                <span>
                                  Dakshina: <strong>₹{Number(p.basePrice || 0).toLocaleString('en-IN')}</strong>
                                </span>
                                <span>
                                  Travel: <strong>₹{Number(p.travelCharges || 0).toLocaleString('en-IN')}</strong>
                                </span>
                                <span>
                                  Service Areas: <strong>{(p.serviceAreas || [p.city]).join(', ')}</strong>
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setInspectPandit(p);
                                }}
                                className="px-3 py-1.5 rounded-lg border border-beige bg-white hover:bg-ivory text-[11px] font-semibold text-brown flex items-center gap-1 cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>Details</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Real Availability Slots Grid */}
                {selectedPandit && (
                  <div className="pt-4 border-t border-beige space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-heading font-bold text-maroon flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-gold-700" />
                        <span>Real Slot Availability for {selectedPandit.fullName} on {pujaDate}</span>
                      </h3>
                      {availability && (
                        <span className="text-[11px] font-semibold text-brown/70">
                          {availability.availableCount} open • {availability.bookedCount} unavailable
                        </span>
                      )}
                    </div>

                    {loadingSlots ? (
                      <div className="py-6 flex items-center gap-2 text-xs text-maroon">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Checking real booking conflicts...</span>
                      </div>
                    ) : availability?.slots ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                        {availability.slots.map((slot: any) => {
                          const isChosen = selectedTimeSlot === slot.label;
                          return (
                            <button
                              key={slot.slotId}
                              type="button"
                              disabled={!slot.available}
                              onClick={() => setSelectedTimeSlot(slot.label)}
                              className={`p-3 rounded-xl border text-left transition ${
                                !slot.available
                                  ? 'bg-stone-100 border-stone-200 text-stone-400 cursor-not-allowed'
                                  : isChosen
                                  ? 'bg-maroon text-ivory border-maroon shadow-xs cursor-pointer'
                                  : 'bg-white border-beige hover:border-gold text-brown cursor-pointer'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 font-bold">
                                <span>{slot.label}</span>
                                <span
                                  className={`text-[10px] px-2 py-0.5 rounded-full ${
                                    !slot.available
                                      ? 'bg-rose-100 text-rose-700'
                                      : isChosen
                                      ? 'bg-gold text-maroon'
                                      : 'bg-emerald-100 text-emerald-800'
                                  }`}
                                >
                                  {slot.available ? 'Available' : 'Booked'}
                                </span>
                              </div>
                              <p
                                className={`text-[10px] mt-1 ${
                                  isChosen ? 'text-beige/90' : 'text-brown/65'
                                }`}
                              >
                                {slot.available ? slot.description : slot.reason}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    ) : null}
                  </div>
                )}

                <div className="pt-4 border-t border-beige flex justify-between">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="px-5 py-2.5 border border-beige text-brown text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!selectedPandit) {
                        setError('Please select a Pandit.');
                        return;
                      }
                      if (!selectedTimeSlot) {
                        setError('Please select an available time slot.');
                        return;
                      }
                      setError(null);
                      setStep(4);
                    }}
                    className="px-6 py-2.5 bg-maroon hover:bg-maroon-800 text-ivory font-bold text-xs rounded-xl shadow flex items-center gap-2 cursor-pointer"
                  >
                    <span>Next: Review Summary</span>
                    <ArrowRight className="w-4 h-4 text-gold-300" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 4: BOOKING SUMMARY */}
            {step === 4 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-heading font-bold text-maroon flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    <span>Step 4: Booking Summary & Complete Price Breakdown</span>
                  </h2>
                  <p className="text-xs text-brown/70 mt-0.5">
                    Calculated directly by the backend from live database rates—no duplicate charges.
                  </p>
                </div>

                <div className="p-5 rounded-2xl bg-ivory border border-beige space-y-2.5 text-xs">
                  <div className="flex justify-between border-b border-beige pb-2">
                    <span className="text-brown/70">Customer Name:</span>
                    <span className="font-bold text-brown">{customerName}</span>
                  </div>
                  <div className="flex justify-between border-b border-beige pb-2">
                    <span className="text-brown/70">Selected Pooja:</span>
                    <span className="font-bold text-maroon">{selectedPuja?.title}</span>
                  </div>
                  <div className="flex justify-between border-b border-beige pb-2">
                    <span className="text-brown/70">Selected Puja Kit:</span>
                    <span className="font-semibold text-brown">
                      {selectedKit ? selectedKit.name : pricing?.kitName || 'Without Samagri'}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-beige pb-2">
                    <span className="text-brown/70">Selected Pandit:</span>
                    <span className="font-semibold text-brown">{selectedPandit?.fullName}</span>
                  </div>
                  <div className="flex justify-between border-b border-beige pb-2">
                    <span className="text-brown/70">Date & Time:</span>
                    <span className="font-semibold text-brown">
                      {pujaDate} • {selectedTimeSlot}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-brown/70">Venue Address:</span>
                    <span className="font-medium text-brown text-right max-w-xs">
                      {venueAddress}, {city} - {pincode}
                    </span>
                  </div>
                </div>

                {/* Promo Coupon Input */}
                <div className="flex items-center gap-2 text-xs">
                  <input
                    type="text"
                    placeholder="Promo Coupon Code (Optional)"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-beige bg-ivory text-brown uppercase focus:outline-none focus:border-maroon"
                  />
                  <button
                    type="button"
                    onClick={refreshPricing}
                    className="px-4 py-2.5 rounded-xl border border-maroon text-maroon font-bold hover:bg-ivory transition cursor-pointer"
                  >
                    Apply
                  </button>
                </div>

                <div className="pt-4 border-t border-beige flex justify-between items-center gap-4">
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="px-5 py-2.5 border border-beige text-brown text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleProceedToCheckout}
                    className="flex-1 py-3 bg-maroon hover:bg-maroon-800 text-ivory font-bold text-xs rounded-xl shadow-sacred flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <CreditCard className="w-4 h-4 text-gold-300" />
                    <span>Confirm & Proceed to Payment</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT SIDEBAR: AUTHORITATIVE PRICE BREAKDOWN */}
          <div className="lg:col-span-1">
            <div className="bg-white p-6 rounded-3xl border border-beige shadow-sacred sticky top-28 space-y-4">
              <div className="flex items-center justify-between border-b border-beige pb-3">
                <h3 className="font-heading font-bold text-sm text-maroon">
                  Price Breakdown
                </h3>
                {loadingPricing && <Loader2 className="w-4 h-4 animate-spin text-maroon" />}
              </div>

              <div className="space-y-2.5 text-xs text-brown/85">
                <div className="flex justify-between">
                  <span>Puja Charges</span>
                  <span className="font-bold">
                    ₹{Number(pricing?.pujaBaseCharges ?? selectedPuja?.basePrice ?? 0).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Pandit Dakshina</span>
                  <span className="font-bold">
                    {Number(pricing?.panditDakshina || 0) > 0
                      ? `+₹${Number(pricing.panditDakshina).toLocaleString('en-IN')}`
                      : 'Included'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Puja Kit ({selectedKit?.name || pricing?.kitName || 'Without Samagri'})</span>
                  <span className="font-bold">
                    ₹{Number(pricing?.kitCharges ?? selectedKit?.price ?? 0).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Travel Charges</span>
                  <span className="font-bold">
                    ₹{Number(pricing?.travelCharges || 0).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Other & Platform Seva Charges</span>
                  <span className="font-bold">
                    ₹{(Number(pricing?.additionalCharges || 0) + Number(pricing?.platformFee ?? 99)).toLocaleString('en-IN')}
                  </span>
                </div>
                {Number(pricing?.discountAmount || 0) > 0 && (
                  <div className="flex justify-between text-emerald-700 font-bold">
                    <span>Discount ({pricing.appliedCoupon})</span>
                    <span>-₹{Number(pricing.discountAmount).toLocaleString('en-IN')}</span>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-beige flex justify-between items-baseline">
                <span className="text-xs font-bold text-brown">Final Payable Amount</span>
                <span className="text-2xl font-heading font-bold text-maroon">
                  ₹{Number(pricing?.finalPayableAmount ?? selectedPuja?.basePrice ?? 0).toLocaleString('en-IN')}
                </span>
              </div>

              <div className="p-3.5 bg-ivory rounded-xl border border-beige text-[11px] text-brown/75 space-y-1">
                <p className="font-bold text-maroon flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                  Verified Backend Guarantee
                </p>
                <p>• Slot availability re-checked right before booking confirmation.</p>
                <p>• No hidden or duplicate charges.</p>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Pandit Details Modal */}
      {inspectPandit && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 border border-gold/40 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-heading font-bold text-maroon">
                  {inspectPandit.fullName}
                </h3>
                <p className="text-xs text-brown/70">
                  {inspectPandit.city}, {inspectPandit.state} • {inspectPandit.experienceYears} years experience
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectPandit(null)}
                className="p-1.5 rounded-full hover:bg-ivory cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-brown/85">{inspectPandit.bio || 'Verified Gurukul-trained Vedic scholar.'}</p>
            <div className="text-xs space-y-1.5 bg-ivory p-3.5 rounded-2xl border border-beige">
              <p><strong>Specializations:</strong> {(inspectPandit.specializations || []).join(', ')}</p>
              <p><strong>Languages:</strong> {(inspectPandit.languages || []).join(', ')}</p>
              <p><strong>Service Areas:</strong> {(inspectPandit.serviceAreas || [inspectPandit.city]).join(', ')}</p>
              <p><strong>Listed Dakshina:</strong> ₹{Number(inspectPandit.basePrice || 0).toLocaleString('en-IN')}</p>
              <p><strong>Travel Charges:</strong> ₹{Number(inspectPandit.travelCharges || 0).toLocaleString('en-IN')}</p>
            </div>
            {Array.isArray(inspectPandit.reviews) && inspectPandit.reviews.length > 0 ? (
              <div className="space-y-2">
                <p className="text-xs font-bold text-maroon">Verified Customer Reviews</p>
                {inspectPandit.reviews.map((rev: any) => (
                  <div key={rev.id} className="p-3 rounded-xl bg-stone-50 border border-beige text-xs">
                    <div className="flex justify-between font-bold">
                      <span>{rev.customerName}</span>
                      <span>★ {rev.rating}/5</span>
                    </div>
                    {rev.comment && <p className="text-brown/80 mt-1">{rev.comment}</p>}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-brown/60">No customer reviews submitted yet for this scholar.</p>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedPandit(inspectPandit);
                  setInspectPandit(null);
                }}
                className="px-5 py-2 bg-maroon text-ivory rounded-xl text-xs font-bold cursor-pointer"
              >
                Select This Pandit
              </button>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}

export default function BookingPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-ivory text-maroon">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
      }
    >
      <BookingContent />
    </Suspense>
  );
}
