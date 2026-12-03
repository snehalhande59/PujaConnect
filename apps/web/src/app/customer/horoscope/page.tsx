'use client';

import React, { useEffect, useState } from 'react';

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || 'https://pujaconnect-api-he9b.onrender.com/api/v1';

export default function CustomerHoroscopePage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [chartStyle, setChartStyle] = useState<'north' | 'south'>('north');

  useEffect(() => {
    const token =
      typeof window !== 'undefined'
        ? localStorage.getItem('accessToken') || localStorage.getItem('token')
        : null;

    fetch(`${API_BASE}/horoscope/me`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: 'include',
    })
      .then(async (res) => {
        if (!res.ok) throw new Error('Please sign in to view your personalized Kundali & Horoscope.');
        const json = await res.json();
        setData(json?.data ?? json);
      })
      .catch((err: any) => setError(err?.message || 'Unable to load horoscope'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center p-6">
        <p className="text-[#5C1A2B] font-semibold">Loading your Vedic Horoscope...</p>
      </div>
    );
  }

  if (error || !data?.kundali) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] flex flex-col items-center justify-center p-6 text-center">
        <h1 className="text-2xl font-bold text-[#5C1A2B] mb-2">My Horoscope & Janam Kundali</h1>
        <p className="text-slate-600 mb-4">
          {error || 'Complete your birth details in your profile to view personalized calculations.'}
        </p>
        <a
          href="/customer/profile"
          className="px-5 py-2.5 rounded-lg bg-[#5C1A2B] text-white font-semibold"
        >
          Update Birth Details
        </a>
      </div>
    );
  }

  const { kundali, dasha, doshasAndYogas, horoscope, recommendedProducts } = data;

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-slate-900 py-8 px-4">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="bg-[#1E1B4B] text-white rounded-2xl p-6 border border-amber-400/30">
          <p className="text-amber-300 text-xs font-bold uppercase tracking-wider">
            Vedic Jyotish • Lahiri Ayanamsa
          </p>
          <h1 className="text-2xl font-bold mt-1">My Horoscope & Janam Kundali</h1>
          <p className="text-sm text-slate-200 mt-2">
            Lagna: <strong>{kundali.ascendant}</strong> • Janma Rashi:{' '}
            <strong>{kundali.moonSign}</strong> • Nakshatra:{' '}
            <strong>{kundali.nakshatra} (Pada {kundali.nakshatraPada})</strong>
          </p>
          {horoscope?.summary && (
            <p className="mt-3 text-sm text-amber-100 leading-relaxed">{horoscope.summary}</p>
          )}
        </div>

        {dasha && (
          <div className="bg-white rounded-2xl p-5 border border-amber-200 shadow-sm">
            <h2 className="text-lg font-bold text-[#5C1A2B] mb-2">
              Vimshottari Dasha ({dasha.birthNakshatra})
            </h2>
            <p className="text-sm">
              <strong>Mahadasha:</strong> {dasha.currentMahadasha?.lord} ({dasha.currentMahadasha?.startDate} → {dasha.currentMahadasha?.endDate})
            </p>
            <p className="text-sm mt-1">
              <strong>Antardasha:</strong> {dasha.currentAntardasha?.lord} •{' '}
              <strong>Pratyantardasha:</strong> {dasha.currentPratyantardasha?.lord}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Birth Balance: {dasha.balanceYearsAtBirth} years ({dasha.nakshatraLord})
            </p>
          </div>
        )}

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-[#5C1A2B]">
              {chartStyle === 'north' ? 'North Indian (Bhava) Chart' : 'South Indian (Rashi) Chart'}
            </h2>
            <div className="flex gap-2">
              <button
                onClick={() => setChartStyle('north')}
                className={`px-3 py-1 rounded-md text-xs font-bold ${
                  chartStyle === 'north' ? 'bg-[#5C1A2B] text-white' : 'bg-slate-100 text-slate-700'
                }`}
              >
                North Indian
              </button>
              <button
                onClick={() => setChartStyle('south')}
                className={`px-3 py-1 rounded-md text-xs font-bold ${
                  chartStyle === 'south' ? 'bg-[#5C1A2B] text-white' : 'bg-slate-100 text-slate-700'
                }`}
              >
                South Indian
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {Array.from({ length: 12 }, (_, idx) => idx + 1).map((hNum) => {
              const housePlanets = (kundali.planets || []).filter((p: any) =>
                chartStyle === 'north' ? p.house === hNum : p.signIndex === hNum - 1,
              );
              return (
                <div
                  key={hNum}
                  className={`p-3 rounded-lg border ${
                    hNum === 1 ? 'bg-rose-50 border-rose-200' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="text-xs font-bold text-slate-500">
                    {chartStyle === 'north' ? (hNum === 1 ? 'H1 (Lagna)' : `H${hNum}`) : `R${hNum}`}
                  </div>
                  <div className="text-sm font-semibold text-slate-900 mt-1">
                    {housePlanets.length > 0
                      ? housePlanets.map((p: any) => p.planet.slice(0, 2)).join(', ')
                      : '—'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {Array.isArray(doshasAndYogas) && doshasAndYogas.length > 0 && (
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
            <h2 className="text-lg font-bold text-[#5C1A2B] mb-3">Dosha & Yoga Analysis</h2>
            <div className="grid sm:grid-cols-2 gap-3">
              {doshasAndYogas.map((dy: any) => (
                <div key={dy.name} className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-sm">{dy.name}</span>
                    <span className="text-xs font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-900">
                      {dy.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">{dy.summary}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {Array.isArray(recommendedProducts) && recommendedProducts.length > 0 && (
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
            <h2 className="text-lg font-bold text-[#5C1A2B] mb-3">
              Recommended Gemstones & Rudraksha
            </h2>
            <div className="grid sm:grid-cols-3 gap-3">
              {recommendedProducts.map((item: any) => (
                <div key={item.product.id} className="p-3 rounded-lg border border-slate-200">
                  <p className="text-xs font-bold text-amber-700">{item.planet}</p>
                  <p className="font-bold text-sm mt-0.5">{item.product.name}</p>
                  <p className="text-xs text-slate-600 mt-1">{item.reason}</p>
                  <p className="text-sm font-bold text-[#5C1A2B] mt-2">
                    ₹{Number(item.product.discountPrice || item.product.price).toLocaleString('en-IN')}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
