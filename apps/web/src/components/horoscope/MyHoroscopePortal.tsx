'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getClientToken, getSavedUserProfile, saveClientSession } from '@/lib/auth';
import {
  Sparkles,
  Sun,
  Moon,
  Compass,
  Calendar,
  Clock,
  MapPin,
  Edit3,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowRight,
  ShieldCheck,
  Flame,
  Star,
  Info,
  Package,
} from 'lucide-react';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'https://pujaconnect-api-he9b.onrender.com/api/v1';

interface MyHoroscopePortalProps {
  compact?: boolean;
  onBookPuja?: (pujaSlug: string, recommendationLogId?: string) => void;
}

export default function MyHoroscopePortal({
  compact = false,
  onBookPuja,
}: MyHoroscopePortalProps) {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<any>(null);
  const [editingBirth, setEditingBirth] = useState(false);
  const [activeTab, setActiveTab] = useState<'today' | 'transits' | 'kundali'>('today');

  const [birthForm, setBirthForm] = useState({
    fullName: '',
    birthDate: '',
    birthTime: '',
    birthPlace: '',
    gender: 'Male',
  });

  const loadHoroscope = useCallback(async (authToken: string) => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(`${API_BASE_URL}/horoscope/me?_t=${Date.now()}`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Unable to load personalized horoscope.');
      }
      const json = await res.json();
      const payload = json?.data || json;
      setData(payload);
      const rawName = (payload?.customer?.fullName || '').trim();
      const cleanName = rawName.toLowerCase() === 'devotee' ? '' : rawName;
      if (payload?.birthDetails) {
        setBirthForm({
          fullName: cleanName,
          birthDate: payload.birthDetails.birthDate || '',
          birthTime: payload.birthDetails.birthTime || '',
          birthPlace: payload.birthDetails.birthPlace || payload.customer?.city || '',
          gender: payload.birthDetails.gender || 'Male',
        });
      } else {
        setBirthForm((prev) => ({
          ...prev,
          fullName: prev.fullName || cleanName,
          birthPlace: prev.birthPlace || payload?.customer?.city || '',
        }));
      }
    } catch (e: any) {
      setError(e?.message || 'Failed to fetch horoscope.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = getClientToken();
    const u = getSavedUserProfile();
    setToken(t);
    setRole(u?.role || null);
    if (t && u?.role === 'CUSTOMER') {
      loadHoroscope(t);
    } else {
      setLoading(false);
    }
  }, [loadHoroscope]);

  const handleSaveBirthDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    if (!birthForm.birthDate || !birthForm.birthTime || !birthForm.birthPlace.trim()) {
      setError('Please enter your birth date, birth time, and birth place.');
      return;
    }

    try {
      setSaving(true);
      setError(null);
      const res = await fetch(`${API_BASE_URL}/horoscope/birth-details`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...(birthForm.fullName.trim() ? { fullName: birthForm.fullName.trim() } : {}),
          birthDate: birthForm.birthDate,
          birthTime: birthForm.birthTime,
          birthPlace: birthForm.birthPlace.trim(),
          gender: birthForm.gender,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(
          Array.isArray(err.message) ? err.message.join(', ') : err.message || 'Failed to save birth details.',
        );
      }
      const json = await res.json();
      const payload = json?.data || json;
      setData(payload);
      setEditingBirth(false);

      const savedUser = getSavedUserProfile();
      if (savedUser && payload?.customer?.firstName) {
        saveClientSession(token, {
          ...savedUser,
          firstName: payload.customer.firstName,
          lastName: payload.customer.lastName || '',
        });
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('devsutra-profile-updated'));
        }
      }
    } catch (e: any) {
      setError(e?.message || 'Could not calculate Kundali.');
    } finally {
      setSaving(false);
    }
  };

  const handleSelectRecommendedPuja = async (rec: any) => {
    const slug = rec.puja?.slug || rec.puja?.id;
    const logId = rec.recommendationLogId;
    if (token && logId) {
      fetch(`${API_BASE_URL}/horoscope/recommendations/${logId}/select`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
    if (onBookPuja) {
      onBookPuja(slug, logId);
    } else {
      router.push(
        `/pujas/${encodeURIComponent(slug)}${logId ? `?recommendationLogId=${encodeURIComponent(logId)}` : ''}`,
      );
    }
  };

  // Unauthenticated state (handled seamlessly if placed on public page)
  if (!token || role !== 'CUSTOMER') {
    return null;
  }

  if (loading) {
    return (
      <section className="bg-white rounded-3xl p-8 border-2 border-gold/40 shadow-sacred flex items-center justify-center gap-3">
        <Loader2 className="w-6 h-6 text-maroon animate-spin" />
        <span className="text-sm font-semibold text-maroon">
          Computing your personalized Vedic Horoscope & Planetary Transits...
        </span>
      </section>
    );
  }

  const showBirthForm = editingBirth || !data?.profileComplete;
  const kundali = data?.kundali;
  const horoscope = data?.horoscope;
  const recommendations: any[] = Array.isArray(data?.recommendations) ? data.recommendations : [];
  const customerName = data?.customer?.fullName || 'Devotee';

  return (
    <section
      id="my-horoscope"
      className="rounded-3xl overflow-hidden border-2 border-gold/60 bg-white shadow-sacred-lg"
    >
      {/* Top Sacred Header */}
      <div className="bg-gradient-to-r from-maroon-950 via-maroon-900 to-maroon-800 text-ivory px-6 sm:px-8 py-6 border-b border-gold/40">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold/20 border border-gold/40 text-gold-200 text-[11px] font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-gold-300" />
              <span>MY HOROSCOPE • Personalized Vedic Guidance</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-heading font-bold text-ivory">
              Namaste, {customerName}
            </h2>
            {data?.profileComplete && data?.birthDetails ? (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-beige/90">
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-gold-300" />
                  DOB: <strong>{data.birthDetails.birthDate}</strong>
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-gold-300" />
                  Time: <strong>{data.birthDetails.birthTime}</strong>
                </span>
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-gold-300" />
                  Birth Place: <strong>{data.birthDetails.birthPlace}</strong>
                </span>
              </div>
            ) : (
              <p className="text-xs text-beige/90">
                Complete your birth details to unlock your authentic Janam Kundali & daily horoscope.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {data?.profileComplete && (
              <button
                type="button"
                onClick={() => setEditingBirth(!editingBirth)}
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-gold/40 text-ivory text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5 text-gold-300" />
                <span>{editingBirth ? 'Close Birth Editor' : 'Edit Birth Details'}</span>
              </button>
            )}
            <Link
              href="/booking"
              className="px-4 py-2 rounded-xl bg-gold text-maroon-950 hover:bg-gold-300 text-xs font-bold flex items-center gap-1.5 shadow transition"
            >
              <Flame className="w-3.5 h-3.5" />
              <span>Book a Pandit</span>
            </Link>
          </div>
        </div>

        {/* Rashi / Nakshatra / Lagna Strip */}
        {data?.profileComplete && kundali && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-5 border-t border-white/15">
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-3 border border-gold/25">
              <span className="text-[10px] uppercase tracking-wider text-gold-200 block">
                Moon Sign (Rashi)
              </span>
              <span className="text-sm sm:text-base font-bold text-ivory flex items-center gap-1.5 mt-0.5">
                <Moon className="w-4 h-4 text-gold-300 shrink-0" />
                {kundali.moonSign}
              </span>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-3 border border-gold/25">
              <span className="text-[10px] uppercase tracking-wider text-gold-200 block">
                Janma Nakshatra
              </span>
              <span className="text-sm sm:text-base font-bold text-ivory flex items-center gap-1.5 mt-0.5">
                <Star className="w-4 h-4 text-gold-300 shrink-0" />
                {kundali.nakshatra} (Pada {kundali.nakshatraPada})
              </span>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-3 border border-gold/25">
              <span className="text-[10px] uppercase tracking-wider text-gold-200 block">
                Ascendant (Lagna)
              </span>
              <span className="text-sm sm:text-base font-bold text-ivory flex items-center gap-1.5 mt-0.5">
                <Compass className="w-4 h-4 text-gold-300 shrink-0" />
                {kundali.ascendant}
              </span>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-3 border border-gold/25">
              <span className="text-[10px] uppercase tracking-wider text-gold-200 block">
                Vimshottari Dasha
              </span>
              <span className="text-xs sm:text-sm font-bold text-ivory mt-1 block">
                {kundali.currentMahadasha} • {kundali.currentAntardasha}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Error Alert */}
      {error && (
        <div className="m-6 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Birth Details Completion / Edit Form */}
      {showBirthForm && (
        <div className="p-6 sm:p-8 bg-ivory/70 border-b border-beige">
          <div className="max-w-3xl">
            <h3 className="text-base font-heading font-bold text-maroon flex items-center gap-2">
              <Compass className="w-5 h-5 text-gold-700" />
              {data?.profileComplete
                ? 'Update Your Birth Details & Recalculate Kundali'
                : 'Complete Your Birth Profile for Personalized Horoscope'}
            </h3>
            <p className="text-xs text-brown/75 mt-1">
              DevSutra calculates your real sidereal Moon Sign, Nakshatra, Ascendant, and daily planetary transits directly from your birth details—never generic guesses.
            </p>

            <form
              onSubmit={handleSaveBirthDetails}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mt-4 text-xs"
            >
              <div>
                <label className="block font-semibold text-brown mb-1">Your Full Name</label>
                <input
                  type="text"
                  placeholder="e.g. Jay Kulkarni"
                  value={birthForm.fullName}
                  onChange={(e) => setBirthForm({ ...birthForm, fullName: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-beige bg-white text-brown focus:outline-none focus:border-maroon"
                />
              </div>
              <div>
                <label className="block font-semibold text-brown mb-1">Birth Date *</label>
                <input
                  type="date"
                  required
                  max={new Date().toISOString().split('T')[0]}
                  value={birthForm.birthDate}
                  onChange={(e) => setBirthForm({ ...birthForm, birthDate: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-beige bg-white text-brown focus:outline-none focus:border-maroon"
                />
              </div>
              <div>
                <label className="block font-semibold text-brown mb-1">Birth Time (24h) *</label>
                <input
                  type="time"
                  required
                  value={birthForm.birthTime}
                  onChange={(e) => setBirthForm({ ...birthForm, birthTime: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-beige bg-white text-brown focus:outline-none focus:border-maroon"
                />
              </div>
              <div>
                <label className="block font-semibold text-brown mb-1">Birth Place / City *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Pune, Mumbai, Delhi"
                  value={birthForm.birthPlace}
                  onChange={(e) => setBirthForm({ ...birthForm, birthPlace: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-beige bg-white text-brown focus:outline-none focus:border-maroon"
                />
              </div>
              <div>
                <label className="block font-semibold text-brown mb-1">Gender</label>
                <select
                  value={birthForm.gender}
                  onChange={(e) => setBirthForm({ ...birthForm, gender: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-beige bg-white text-brown focus:outline-none focus:border-maroon"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="sm:col-span-2 lg:col-span-4 flex items-center gap-3 pt-1">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-xl bg-maroon hover:bg-maroon-800 text-ivory font-bold text-xs shadow-sacred flex items-center gap-2 transition cursor-pointer disabled:opacity-50"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-gold-300" />}
                  <span>Save Birth Details & Generate My Horoscope</span>
                </button>
                {data?.profileComplete && (
                  <button
                    type="button"
                    onClick={() => setEditingBirth(false)}
                    className="px-4 py-2.5 rounded-xl border border-beige text-brown font-semibold text-xs hover:bg-white transition cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Main Personalized Horoscope + Recommendations Body */}
      {data?.profileComplete && horoscope && kundali && (
        <div className="p-6 sm:p-8 space-y-8">
          {/* View Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-beige pb-4">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'today', label: "Today's Horoscope", icon: Sun },
                { id: 'transits', label: 'Planetary Transits (Gochara)', icon: Sparkles },
                { id: 'kundali', label: 'Kundali Chart & Planetary Dignity', icon: Compass },
              ].map((t) => {
                const Icon = t.icon;
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id as any)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                      active
                        ? 'bg-maroon text-ivory shadow-sm'
                        : 'bg-ivory text-brown hover:bg-beige/60 border border-beige'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span
                className={`px-3 py-1 rounded-full font-bold border ${
                  horoscope.overallTone === 'AUSPICIOUS'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : horoscope.overallTone === 'REFLECTIVE'
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : 'bg-sky-50 text-sky-800 border-sky-200'
                }`}
              >
                {horoscope.overallTone} • {horoscope.date}
              </span>
            </div>
          </div>

          {/* TAB 1: TODAY'S PERSONALIZED HOROSCOPE */}
          {activeTab === 'today' && (
            <div className="space-y-6">
              <div className="p-5 rounded-2xl bg-gradient-to-br from-ivory to-beige/40 border border-gold/40 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-maroon/10 text-maroon text-[11px] font-bold">
                    Chandra Bala: {horoscope.chandraBala.favorable ? 'Supportive' : 'Mindful'} (House{' '}
                    {horoscope.chandraBala.houseFromNatalMoon} from Rashi)
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[11px] font-bold">
                    Tara Bala: {horoscope.taraBala.taraName}
                  </span>
                </div>
                <h3 className="text-lg font-heading font-bold text-maroon">{horoscope.headline}</h3>
                <p className="text-sm text-brown/90 leading-relaxed">{horoscope.generalOverview}</p>
              </div>

              {/* Life Aspect Breakdown */}
              <div className={`grid grid-cols-1 ${compact ? 'md:grid-cols-2' : 'md:grid-cols-2 lg:grid-cols-4'} gap-4`}>
                <div className="p-4 rounded-2xl bg-ivory/70 border border-beige space-y-1.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-maroon">Career & Dharma</h4>
                  <p className="text-xs text-brown/85 leading-relaxed">{horoscope.careerAnalysis}</p>
                </div>
                <div className="p-4 rounded-2xl bg-ivory/70 border border-beige space-y-1.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-maroon">Finance & Value</h4>
                  <p className="text-xs text-brown/85 leading-relaxed">{horoscope.financeAnalysis}</p>
                </div>
                <div className="p-4 rounded-2xl bg-ivory/70 border border-beige space-y-1.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-maroon">Family & Relationships</h4>
                  <p className="text-xs text-brown/85 leading-relaxed">{horoscope.relationshipsAnalysis}</p>
                </div>
                <div className="p-4 rounded-2xl bg-ivory/70 border border-beige space-y-1.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-maroon">Health & Balance</h4>
                  <p className="text-xs text-brown/85 leading-relaxed">{horoscope.healthAnalysis}</p>
                </div>
              </div>

              {/* Timings & Chart Highlights */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-2">
                  <div className="font-bold text-emerald-900 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-emerald-700" />
                    <span>Favorable Window & Guidance</span>
                  </div>
                  <p className="text-emerald-950 font-semibold">{horoscope.favorableWindow}</p>
                  <p className="text-emerald-800/80">{horoscope.cautionWindow}</p>
                </div>

                <div className="p-4 rounded-2xl bg-stone-50 border border-beige space-y-1.5">
                  <div className="font-bold text-maroon flex items-center gap-1.5">
                    <Info className="w-4 h-4 text-gold-700" />
                    <span>Actual Chart Factors Behind Today&apos;s Reading</span>
                  </div>
                  <ul className="space-y-1 text-brown/80 list-disc list-inside">
                    {(horoscope.chartHighlights || []).map((hl: string, idx: number) => (
                      <li key={idx}>{hl}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: TODAY'S PLANETARY TRANSITS */}
          {activeTab === 'transits' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              {(horoscope.transits || []).map((tr: any) => (
                <div
                  key={tr.planet}
                  className="p-4 rounded-2xl border border-beige bg-ivory/60 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-maroon">{tr.label}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        tr.effect === 'FAVORABLE'
                          ? 'bg-emerald-100 text-emerald-800'
                          : tr.effect === 'SENSITIVE'
                          ? 'bg-amber-100 text-amber-900'
                          : 'bg-stone-200 text-stone-700'
                      }`}
                    >
                      {tr.effect}
                    </span>
                  </div>
                  <p className="font-semibold text-brown">
                    In {tr.transitSign} • House {tr.houseFromMoon} from Rashi (House {tr.houseFromLagna} from Lagna)
                  </p>
                  <p className="text-brown/80 leading-relaxed">{tr.note}</p>
                </div>
              ))}
            </div>
          )}

          {/* TAB 3: KUNDALI CHART & PLANETARY POSITIONS */}
          {activeTab === 'kundali' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="p-4 rounded-2xl bg-ivory border border-beige">
                  <span className="font-bold text-maroon block mb-1">Manglik Assessment</span>
                  <span className="font-semibold text-brown block">{kundali.manglikDosh?.status}</span>
                  <p className="text-brown/75 mt-1">{kundali.manglikDosh?.explanation}</p>
                </div>
                <div className="p-4 rounded-2xl bg-ivory border border-beige">
                  <span className="font-bold text-maroon block mb-1">Sade Sati Status</span>
                  <span className="font-semibold text-brown block">{kundali.sadeSati?.phase}</span>
                  <p className="text-brown/75 mt-1">{kundali.sadeSati?.explanation}</p>
                </div>
                <div className="p-4 rounded-2xl bg-ivory border border-beige">
                  <span className="font-bold text-maroon block mb-1">Kaal Sarp Axis</span>
                  <span className="font-semibold text-brown block">
                    {kundali.kaalSarpDosh?.present ? 'Present in Chart' : 'Not Present'}
                  </span>
                  <p className="text-brown/75 mt-1">{kundali.kaalSarpDosh?.explanation}</p>
                </div>
              </div>

              <div className="overflow-x-auto border border-beige rounded-2xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-ivory border-b border-beige text-maroon uppercase text-[10px] font-bold">
                    <tr>
                      <th className="p-3">Graha (Planet)</th>
                      <th className="p-3">Sign (Rashi)</th>
                      <th className="p-3">Degree</th>
                      <th className="p-3">House</th>
                      <th className="p-3">Nakshatra</th>
                      <th className="p-3">Dignity / Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-beige/60">
                    {(kundali.planets || []).map((pl: any) => (
                      <tr key={pl.planet} className="hover:bg-ivory/40">
                        <td className="p-3 font-bold text-brown">
                          {pl.label} <span className="text-brown/50">({pl.sanskritName})</span>
                        </td>
                        <td className="p-3">{pl.signName}</td>
                        <td className="p-3 font-mono">{pl.degreeInSign}°</td>
                        <td className="p-3 font-semibold">House {pl.house}</td>
                        <td className="p-3">
                          {pl.nakshatra} (P{pl.nakshatraPada})
                        </td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              pl.dignity === 'EXALTED' || pl.dignity === 'OWN_SIGN'
                                ? 'bg-emerald-100 text-emerald-800'
                                : pl.isAfflicted
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-stone-100 text-stone-700'
                            }`}
                          >
                            {pl.dignity}
                            {pl.isCombust ? ' • Combust' : ''}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* DEDICATED SECTION: RECOMMENDED POOJA FOR YOU                   */}
          {/* ============================================================== */}
          <div className="pt-6 border-t-2 border-gold/40 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-saffron block">
                  Chart-Verified Vedic Guidance
                </span>
                <h3 className="text-xl font-heading font-bold text-maroon">
                  Recommended Pooja For You
                </h3>
              </div>
              <span className="text-[11px] text-brown/65 italic">{horoscope.guidanceNote}</span>
            </div>

            {recommendations.length === 0 ? (
              <div className="p-5 rounded-2xl bg-emerald-50/50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                  <div className="text-xs space-y-1">
                    <p className="font-bold text-emerald-950">
                      No Specific Remedial Pooja Triggered by Your Birth Chart Today
                    </p>
                    <p className="text-emerald-900/80">
                      Your planetary configuration does not match any active affliction rule. You may continue your daily prayers or explore any Pooja On Demand ceremony below.
                    </p>
                  </div>
                </div>
                <Link
                  href="/pujas"
                  className="px-4 py-2 rounded-xl bg-maroon text-ivory text-xs font-bold shrink-0 hover:bg-maroon-800 transition"
                >
                  Explore Poojas
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {recommendations.map((rec) => {
                  const puja = rec.puja;
                  return (
                    <div
                      key={rec.recommendationLogId || puja.id}
                      className="rounded-2xl border-2 border-gold/50 bg-gradient-to-b from-ivory to-white p-5 sm:p-6 shadow-sacred space-y-4 flex flex-col justify-between"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-maroon text-gold-200 text-[10px] font-bold uppercase">
                              <Sparkles className="w-3 h-3" />
                              {rec.planet} Guidance • {puja.category?.name || 'Vedic Ritual'}
                            </span>
                            <h4 className="text-lg font-heading font-bold text-maroon mt-1.5">
                              {puja.title}
                            </h4>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="text-[10px] uppercase text-brown/60 block font-semibold">
                              Starting Price
                            </span>
                            <span className="text-lg font-bold text-maroon">
                              ₹{Number(puja.basePrice).toLocaleString('en-IN')}
                            </span>
                          </div>
                        </div>

                        {/* Why Recommended */}
                        <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200 text-xs space-y-1.5">
                          <p className="font-bold text-amber-950">Why Recommended For Your Chart:</p>
                          <p className="text-amber-900">{rec.whyRecommended}</p>
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {(rec.planetaryFactors || []).map((f: string, idx: number) => (
                              <span
                                key={idx}
                                className="px-2 py-0.5 rounded-lg bg-white border border-amber-300 text-[10px] font-semibold text-amber-950"
                              >
                                {f}
                              </span>
                            ))}
                          </div>
                        </div>

                        {/* Astrological Explanation & Description */}
                        <p className="text-xs text-brown/85 leading-relaxed">
                          <strong className="text-maroon">Astrological Context: </strong>
                          {rec.astrologicalExplanation}
                        </p>
                        <p className="text-xs text-brown/75 leading-relaxed">{puja.description}</p>

                        {/* Traditional Benefits */}
                        {Array.isArray(rec.traditionalBenefits) && rec.traditionalBenefits.length > 0 && (
                          <div className="text-xs space-y-1">
                            <span className="font-bold text-brown">Traditional Benefits:</span>
                            <ul className="space-y-0.5 text-brown/80 list-disc list-inside">
                              {rec.traditionalBenefits.slice(0, 3).map((b: string, i: number) => (
                                <li key={i}>{b}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {/* Metadata strip: Duration, Samagri, Locations */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-beige text-[11px] text-brown/80">
                          <div className="flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-gold-700 shrink-0" />
                            <span>Duration: <strong>{puja.durationMinutes} mins</strong></span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-gold-700 shrink-0" />
                            <span className="truncate">
                              Locations: <strong>{(puja.availableLocations || ['Pan India']).join(', ')}</strong>
                            </span>
                          </div>
                          {Array.isArray(puja.requiredSamagri) && puja.requiredSamagri.length > 0 && (
                            <div className="sm:col-span-2 flex items-start gap-1.5">
                              <Package className="w-3.5 h-3.5 text-gold-700 shrink-0 mt-0.5" />
                              <span>
                                Required Samagri: {puja.requiredSamagri.slice(0, 5).join(', ')}
                                {puja.requiredSamagri.length > 5 ? ` +${puja.requiredSamagri.length - 5} more` : ''}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-beige flex flex-wrap items-center justify-between gap-3">
                        <span className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          {Array.isArray(puja.kits) ? `${puja.kits.length} Puja Kit options` : 'Verified Vidhi'}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleSelectRecommendedPuja(rec)}
                          className="px-5 py-2.5 rounded-xl bg-maroon hover:bg-maroon-800 text-ivory font-bold text-xs shadow-sacred flex items-center gap-1.5 transition cursor-pointer"
                        >
                          <span>View Pooja Details & Book</span>
                          <ArrowRight className="w-4 h-4 text-gold-300" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
