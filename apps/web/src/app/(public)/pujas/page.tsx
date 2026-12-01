'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Navbar from '@/components/navbar/Navbar';
import Footer from '@/components/layout/Footer';
import {
  Clock,
  Users,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  Search,
  Loader2,
  MapPin,
} from 'lucide-react';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'https://pujaconnect-api-he9b.onrender.com/api/v1';

export default function PujasPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [pujas, setPujas] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch(`${API_BASE_URL}/pujas`).then((r) => (r.ok ? r.json() : null)),
      fetch(`${API_BASE_URL}/categories`).then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([pJson, cJson]) => {
        const pList = Array.isArray(pJson) ? pJson : pJson?.data || [];
        const cList = Array.isArray(cJson) ? cJson : cJson?.data || [];
        if (Array.isArray(pList)) setPujas(pList);
        if (Array.isArray(cList)) setCategories(cList);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filteredPujas = pujas.filter((p) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (p.title || '').toLowerCase().includes(q) ||
      (p.description || '').toLowerCase().includes(q) ||
      (p.category?.name || '').toLowerCase().includes(q);
    const matchesCat =
      selectedCategory === 'ALL' || p.categoryId === selectedCategory || p.category?.slug === selectedCategory;
    return matchesSearch && matchesCat;
  });

  return (
    <div className="min-h-screen flex flex-col bg-ivory text-brown">
      <Navbar />

      <div className="bg-maroon-900 text-ivory py-14 border-b border-gold/40 relative overflow-hidden">
        <div className="absolute inset-0 bg-sacred-pattern opacity-10" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold/15 border border-gold/40 text-gold-300 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Pooja On Demand & Book Pandit Marketplace</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-heading font-bold text-ivory">
              Vedic Puja Services & Rituals
            </h1>
            <p className="text-xs sm:text-sm font-sans text-beige/85 leading-relaxed pt-1">
              Authentic Shastric ceremonies configured in PostgreSQL with transparent pricing, customizable Puja Kits, and verified Gurukul Pandits.
            </p>
          </div>
        </div>
      </div>

      {/* Search & Category Bar */}
      <div className="border-b border-beige bg-white sticky top-20 z-20 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 space-y-3">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-gold-600 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search pujas (e.g. Griha Pravesh, Shukra Shanti)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-ivory border border-beige rounded-xl text-xs font-sans text-brown placeholder-brown/50 focus:outline-none focus:ring-2 focus:ring-maroon"
              />
            </div>

            <div className="flex items-center gap-2 text-xs font-sans text-brown/80 w-full sm:w-auto justify-end">
              <span className="font-semibold text-maroon">{filteredPujas.length}</span> Active Pujas Available
            </div>
          </div>

          {categories.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedCategory('ALL')}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                  selectedCategory === 'ALL'
                    ? 'bg-maroon text-ivory'
                    : 'bg-ivory border border-beige text-brown hover:border-maroon'
                }`}
              >
                All Categories
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                    selectedCategory === cat.id
                      ? 'bg-maroon text-ivory'
                      : 'bg-ivory border border-beige text-brown hover:border-maroon'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex-1 w-full">
        {loading ? (
          <div className="py-20 flex items-center justify-center gap-2 text-sm text-maroon font-semibold">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>Loading sacred puja catalogue...</span>
          </div>
        ) : filteredPujas.length === 0 ? (
          <div className="py-16 text-center bg-white rounded-3xl border border-beige p-8 space-y-2">
            <p className="font-heading font-bold text-maroon text-lg">No Matching Pujas Found</p>
            <p className="text-xs text-brown/70">Try clearing your search or selecting another category.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 font-sans">
            {filteredPujas.map((puja) => (
              <div
                key={puja.id}
                className="bg-white rounded-2xl overflow-hidden border border-beige hover:border-gold/60 shadow-sacred hover:shadow-sacred-lg transition-all duration-300 flex flex-col justify-between group"
              >
                <div>
                  <Link
                    href={`/pujas/${puja.slug}`}
                    className="block relative h-48 w-full bg-beige/30 overflow-hidden cursor-pointer"
                  >
                    <Image
                      src={puja.imageUrl || '/images/pujas/satyanarayan.jpg'}
                      alt={puja.title}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                    <div className="absolute top-3 right-3 flex items-center gap-1 bg-white/95 px-2.5 py-1 rounded-full text-[10px] font-bold text-emerald-800 shadow-sm">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{puja.category?.name || 'Shastra Approved'}</span>
                    </div>
                  </Link>

                  <div className="p-6">
                    <Link href={`/pujas/${puja.slug}`}>
                      <h3 className="text-xl font-heading font-bold text-maroon group-hover:text-gold-700 transition">
                        {puja.title}
                      </h3>
                    </Link>
                    <p className="text-xs text-brown/75 mt-2 leading-relaxed line-clamp-3">
                      {puja.description}
                    </p>

                    <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-beige text-xs text-brown/75">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-gold-600 shrink-0" />
                        <span>{puja.durationMinutes || 120} mins</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-gold-600 shrink-0" />
                        <span>{puja.requiredPandits || 1} Pandit</span>
                      </div>
                      {Array.isArray(puja.availableLocations) && puja.availableLocations.length > 0 && (
                        <div className="col-span-2 flex items-center gap-1.5 text-[11px] text-brown/70">
                          <MapPin className="w-3.5 h-3.5 text-gold-600 shrink-0" />
                          <span className="truncate">{puja.availableLocations.join(', ')}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="px-6 py-4 bg-ivory border-t border-beige flex items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] uppercase text-brown/60 block font-semibold">
                      Starting Dakshina
                    </span>
                    <span className="text-lg font-bold text-maroon">
                      ₹{Number(puja.basePrice).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <Link
                    href={`/pujas/${puja.slug}`}
                    className="px-4 py-2 rounded-xl bg-maroon hover:bg-maroon-800 text-ivory text-xs font-bold flex items-center gap-1.5 shadow transition"
                  >
                    <span>View & Book</span>
                    <ArrowRight className="w-3.5 h-3.5 text-gold-300" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
