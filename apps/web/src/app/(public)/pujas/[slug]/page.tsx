'use client';

import { useState, useEffect, Suspense } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import Navbar from '@/components/navbar/Navbar';
import Footer from '@/components/layout/Footer';
import {
  Clock,
  ShieldCheck,
  Calendar,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  MapPin,
  Package,
  Loader2,
  Star,
  AlertCircle,
} from 'lucide-react';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'https://pujaconnect-api-he9b.onrender.com/api/v1';

function PujaDetailContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const slug = params?.slug as string;
  const recommendationLogId = searchParams.get('recommendationLogId') || '';

  const [puja, setPuja] = useState<any>(null);
  const [eligiblePandits, setEligiblePandits] = useState<any[]>([]);
  const [selectedKitId, setSelectedKitId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setError(null);

    Promise.all([
      fetch(`${API_BASE_URL}/pujas/${encodeURIComponent(slug)}`).then(async (res) => {
        if (!res.ok) throw new Error('Puja service not found.');
        return res.json();
      }),
      fetch(`${API_BASE_URL}/pandits?pujaId=${encodeURIComponent(slug)}`)
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null),
    ])
      .then(([pujaJson, panditsJson]) => {
        const p = pujaJson?.data || pujaJson;
        setPuja(p);
        const kits = Array.isArray(p?.kits) ? p.kits : [];
        const defaultKit = kits.find((k: any) => k.isAvailable && k.kitType === 'BASIC') || kits[0];
        if (defaultKit) {
          setSelectedKitId(defaultKit.id);
        }

        const panditsList = Array.isArray(panditsJson) ? panditsJson : panditsJson?.data || [];
        if (Array.isArray(panditsList)) {
          setEligiblePandits(panditsList);
        }
      })
      .catch((e: any) => setError(e?.message || 'Unable to load puja details.'))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-ivory text-brown">
        <Navbar />
        <div className="flex-1 flex items-center justify-center p-12 gap-3 text-maroon font-semibold text-sm">
          <Loader2 className="w-6 h-6 animate-spin" />
          <span>Loading live Puja details from database...</span>
        </div>
        <Footer />
      </div>
    );
  }

  if (error || !puja) {
    return (
      <div className="min-h-screen flex flex-col bg-ivory text-brown">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center p-12 space-y-4">
          <AlertCircle className="w-10 h-10 text-rose-600" />
          <h2 className="text-xl font-heading font-bold text-maroon">Puja Details Unavailable</h2>
          <p className="text-xs text-brown/75">{error || 'This ceremony could not be found.'}</p>
          <Link href="/pujas" className="px-5 py-2.5 bg-maroon text-ivory text-xs font-bold rounded-xl">
            Browse Active Pujas
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  const kits: any[] = Array.isArray(puja.kits) ? puja.kits : [];
  const selectedKit = kits.find((k) => k.id === selectedKitId) || null;
  const bookingUrl = `/booking?puja=${encodeURIComponent(puja.slug || puja.id)}${
    selectedKit ? `&kitId=${encodeURIComponent(selectedKit.id)}` : ''
  }${recommendationLogId ? `&recommendationLogId=${encodeURIComponent(recommendationLogId)}` : ''}`;

  const vidhiLines = (puja.vidhi || '')
    .split('\n')
    .map((s: string) => s.trim())
    .filter(Boolean);

  return (
    <div className="min-h-screen flex flex-col bg-ivory text-brown font-sans">
      <Navbar />

      {/* Breadcrumb */}
      <div className="bg-white border-b border-beige py-3 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex items-center gap-2 text-xs text-brown/70">
          <Link href="/" className="hover:text-maroon">Home</Link>
          <span>/</span>
          <Link href="/pujas" className="hover:text-maroon">Sacred Pujas</Link>
          <span>/</span>
          <span className="text-maroon font-semibold">{puja.title}</span>
        </div>
      </div>

      {/* Hero Section */}
      <div className="bg-maroon-900 text-ivory py-12 lg:py-16 relative overflow-hidden border-b border-gold/40">
        <div className="absolute inset-0 bg-sacred-pattern opacity-10" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold/15 border border-gold/40 text-gold-300 text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{puja.category?.name || 'Shastric Vedic Ceremony'}</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-heading font-bold text-ivory tracking-tight">
                {puja.title}
              </h1>

              <p className="text-sm text-beige/90 leading-relaxed max-w-xl">
                {puja.description}
              </p>

              <div className="flex flex-wrap gap-3 pt-2">
                <div className="flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-xl border border-white/10 text-xs">
                  <Clock className="w-4 h-4 text-gold-300" />
                  <span>Duration: <strong>{puja.durationMinutes} mins</strong></span>
                </div>
                <div className="flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-xl border border-white/10 text-xs">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Pandits Required: <strong>{puja.requiredPandits || 1}</strong></span>
                </div>
                {Array.isArray(puja.availableLocations) && puja.availableLocations.length > 0 && (
                  <div className="flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-xl border border-white/10 text-xs">
                    <MapPin className="w-4 h-4 text-gold-300" />
                    <span>Locations: <strong>{puja.availableLocations.join(', ')}</strong></span>
                  </div>
                )}
              </div>

              <div className="pt-4 flex flex-wrap items-center gap-5">
                <div>
                  <span className="text-[11px] text-beige/70 block uppercase tracking-wider">
                    Base Puja Charges
                  </span>
                  <span className="text-3xl font-heading font-bold text-gold-300">
                    ₹{Number(puja.basePrice).toLocaleString('en-IN')}
                  </span>
                </div>

                <Link
                  href={bookingUrl}
                  className="px-8 py-3.5 bg-gradient-to-r from-saffron to-maroon text-ivory font-semibold text-sm rounded-xl shadow-sacred hover:shadow-sacred-lg border border-gold/40 flex items-center gap-2 transition"
                >
                  <Calendar className="w-4 h-4 text-gold-200" />
                  <span>Book This Pooja</span>
                  <ArrowRight className="w-4 h-4 text-gold-200" />
                </Link>
              </div>
            </div>

            <div className="relative h-80 sm:h-96 w-full rounded-3xl overflow-hidden border-2 border-gold/40 shadow-2xl bg-black">
              <Image
                src={puja.imageUrl || '/images/pujas/satyanarayan.jpg'}
                alt={puja.title}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex-1 w-full space-y-10">
        {/* Vidhi & Benefits */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <section className="bg-white rounded-3xl p-6 sm:p-8 border border-beige shadow-sacred space-y-4">
            <h2 className="text-xl font-heading font-bold text-maroon">Shastric Vidhi (Ritual Procedure)</h2>
            {vidhiLines.length > 0 ? (
              <ul className="space-y-2.5 text-xs text-brown/85">
                {vidhiLines.map((step: string, i: number) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-brown/75">{puja.description}</p>
            )}
          </section>

          <section className="bg-white rounded-3xl p-6 sm:p-8 border border-beige shadow-sacred space-y-4">
            <h2 className="text-xl font-heading font-bold text-maroon">
              Required Samagri & Traditional Benefits
            </h2>
            {Array.isArray(puja.benefits) && puja.benefits.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold text-brown">Traditional Benefits:</p>
                <ul className="space-y-1.5 text-xs text-brown/85 list-disc list-inside">
                  {puja.benefits.map((b: string, i: number) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </div>
            )}

            {Array.isArray(puja.requiredSamagri) && puja.requiredSamagri.length > 0 && (
              <div className="pt-3 border-t border-beige space-y-2">
                <p className="text-xs font-bold text-brown">Required Samagri Checklist:</p>
                <div className="flex flex-wrap gap-2">
                  {puja.requiredSamagri.map((item: string, i: number) => (
                    <span
                      key={i}
                      className="px-3 py-1 rounded-xl bg-ivory border border-beige text-xs text-brown"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Configured Puja Kits */}
        {kits.length > 0 && (
          <section className="bg-white rounded-3xl p-6 sm:p-8 border border-beige shadow-sacred space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-xl font-heading font-bold text-maroon flex items-center gap-2">
                  <Package className="w-5 h-5 text-gold-700" />
                  <span>Available Puja Kit Options</span>
                </h2>
                <p className="text-xs text-brown/70 mt-1">
                  Only kit options configured and approved for {puja.title} are shown below.
                </p>
              </div>
              <Link
                href={bookingUrl}
                className="px-5 py-2.5 rounded-xl bg-maroon text-ivory text-xs font-bold hover:bg-maroon-800 transition inline-flex items-center gap-1.5"
              >
                <span>Proceed with Selected Kit</span>
                <ArrowRight className="w-4 h-4 text-gold-300" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {kits.map((kit) => {
                const isSelected = selectedKitId === kit.id;
                const items = Array.isArray(kit.includedItems) ? kit.includedItems : [];
                return (
                  <button
                    key={kit.id}
                    type="button"
                    disabled={!kit.isAvailable}
                    onClick={() => setSelectedKitId(kit.id)}
                    className={`text-left p-5 rounded-2xl border-2 transition cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? 'border-maroon bg-ivory shadow-sacred'
                        : 'border-beige bg-white hover:border-gold'
                    } ${!kit.isAvailable ? 'opacity-60 cursor-not-allowed' : ''}`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm text-maroon">{kit.name}</span>
                        <span className="font-bold text-sm text-emerald-700">
                          {Number(kit.price) === 0
                            ? '₹0'
                            : `+₹${Number(kit.price).toLocaleString('en-IN')}`}
                        </span>
                      </div>
                      <p className="text-xs text-brown/75">{kit.description}</p>
                      {items.length > 0 && (
                        <ul className="pt-2 border-t border-beige/60 space-y-1 text-[11px] text-brown/80">
                          {items.map((it: any, idx: number) => (
                            <li key={idx}>
                              • {it.name || it} {it.quantity ? `(${it.quantity})` : ''}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="pt-3 mt-3 border-t border-beige/60 flex items-center justify-between text-[11px]">
                      <span className={kit.isAvailable ? 'text-emerald-700 font-bold' : 'text-rose-700 font-bold'}>
                        {kit.isAvailable ? 'Available' : 'Unavailable'}
                      </span>
                      <span className="text-brown/60">{items.length} item(s)</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Eligible Verified Pandits Preview */}
        <section className="bg-white rounded-3xl p-6 sm:p-8 border border-beige shadow-sacred space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-heading font-bold text-maroon">
                Eligible Verified Pandits ({eligiblePandits.length})
              </h2>
              <p className="text-xs text-brown/70 mt-1">
                Verified, active scholars qualified to perform {puja.title}
              </p>
            </div>
            <Link
              href={bookingUrl}
              className="text-xs font-bold text-maroon hover:underline flex items-center gap-1"
            >
              <span>Check Availability & Book</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {eligiblePandits.length === 0 ? (
            <p className="text-xs text-brown/70">
              Select your preferred city and date in the booking flow to match verified Pandits.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {eligiblePandits.map((pandit) => (
                <div
                  key={pandit.id}
                  className="p-4 rounded-2xl border border-beige bg-ivory/60 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-sm text-maroon">{pandit.fullName}</p>
                      <p className="text-[11px] text-brown/70">
                        {pandit.city}, {pandit.state} • {pandit.experienceYears} yrs exp
                      </p>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                      VERIFIED
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-[11px]">
                    <span className="flex items-center gap-1 font-semibold text-amber-700">
                      <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                      {Number(pandit.averageRating || 0).toFixed(1)} ({pandit.totalReviews || 0} reviews)
                    </span>
                    <span className="text-brown/70">
                      Languages: {(pandit.languages || []).join(', ')}
                    </span>
                  </div>
                  <p className="text-[11px] text-brown/75">
                    Service Areas: {(pandit.serviceAreas || [pandit.city]).join(', ')}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}

export default function PujaDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-ivory text-maroon">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
      }
    >
      <PujaDetailContent />
    </Suspense>
  );
}
