'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/navbar/Navbar';
import Footer from '@/components/layout/Footer';
import { getClientToken } from '@/lib/auth';
import {
  ShoppingBag,
  ShieldCheck,
  Filter,
  Search,
  Sparkles,
  Plus,
  CheckCircle,
  Truck,
  RotateCcw,
  Eye,
  Gem,
  Loader2,
  X,
} from 'lucide-react';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'https://pujaconnect-api-he9b.onrender.com/api/v1';

const DEFAULT_DISCLOSURE =
  'Rashi-based gemstone associations are traditional astrological information. Personal gemstone suitability may depend on the complete birth chart and individual tradition.';

export default function StorePage() {
  const router = useRouter();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedRashi, setSelectedRashi] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [products, setProducts] = useState<any[]>([]);
  const [rashis, setRashis] = useState<any[]>([]);
  const [disclosure, setDisclosure] = useState(DEFAULT_DISCLOSURE);
  const [loading, setLoading] = useState(true);
  const [cartCount, setCartCount] = useState(0);
  const [addedItem, setAddedItem] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const categories = [
    'All',
    'Gemstones',
    'Rudraksha',
    'Kits & Combos',
    'Havan & Yagya',
    'Puja Kits',
  ];

  const fetchStoreData = useCallback(async () => {
    try {
      setLoading(true);
      const url = new URL(`${API_BASE_URL}/products`);
      if (selectedCategory === 'Gemstones' || selectedRashi) {
        url.searchParams.set('productType', 'GEMSTONE');
      } else if (selectedCategory === 'Rudraksha') {
        url.searchParams.set('productType', 'RUDRAKSHA');
      } else if (selectedCategory !== 'All') {
        url.searchParams.set('category', selectedCategory);
      }
      if (selectedRashi) url.searchParams.set('rashi', selectedRashi);
      if (searchQuery.trim()) url.searchParams.set('search', searchQuery.trim());

      const [pRes, rRes] = await Promise.all([
        fetch(url.toString()).then((r) => (r.ok ? r.json() : null)),
        fetch(`${API_BASE_URL}/products/rashis`).then((r) => (r.ok ? r.json() : null)),
      ]);

      const pList = Array.isArray(pRes) ? pRes : pRes?.data || [];
      setProducts(Array.isArray(pList) ? pList : []);

      const rPayload = rRes?.data || rRes;
      if (rPayload?.rashis) {
        setRashis(rPayload.rashis);
        if (rPayload.disclosure) setDisclosure(rPayload.disclosure);
      }

      const token = getClientToken();
      if (token) {
        const cRes = await fetch(`${API_BASE_URL}/cart`, {
          headers: { Authorization: `Bearer ${token}` },
        }).then((r) => (r.ok ? r.json() : null));
        const cData = cRes?.data || cRes;
        if (cData && typeof cData.totalItems === 'number') setCartCount(cData.totalItems);
      }
    } catch (e) {
      console.error('Failed to load store catalog:', e);
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, selectedRashi, searchQuery]);

  useEffect(() => {
    fetchStoreData();
  }, [fetchStoreData]);

  const handleAddToCart = async (product: any) => {
    const token = getClientToken();
    if (!token) {
      router.push('/customer/login');
      return;
    }
    const isGemstone = String(product.productType || '').toUpperCase() === 'GEMSTONE';
    const hasImg = !product.awaitingImage && Array.isArray(product.images) && product.images.length > 0;
    if (isGemstone && !hasImg) {
      setActionError('This gemstone is awaiting real product photograph verification before purchase.');
      return;
    }

    try {
      setActionError(null);
      const firstVariantId = product.variants?.[0]?.id;
      const res = await fetch(`${API_BASE_URL}/cart/items`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          productId: product.id,
          quantity: 1,
          ...(firstVariantId ? { variantId: firstVariantId } : {}),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.message || 'Unable to add item to cart');
      const cartData = json.data || json;
      if (typeof cartData.totalItems === 'number') setCartCount(cartData.totalItems);
      setAddedItem(product.name);
      setTimeout(() => setAddedItem(null), 3500);
    } catch (e: any) {
      setActionError(e.message || 'Could not add item to cart.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-ivory text-brown">
      <Navbar />

      {addedItem && (
        <div className="fixed bottom-6 right-6 z-50 bg-maroon text-ivory px-5 py-3.5 rounded-2xl shadow-2xl flex items-center gap-3 border border-gold">
          <div className="w-8 h-8 rounded-full bg-gold/20 flex items-center justify-center text-gold">
            <CheckCircle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-ivory">Added to Cart</p>
            <p className="text-[11px] text-beige/80">{addedItem}</p>
          </div>
          <Link
            href="/store/checkout"
            className="ml-2 px-3 py-1 bg-gold text-maroon text-xs font-bold rounded-lg hover:bg-gold-300 transition"
          >
            Checkout ({cartCount})
          </Link>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-maroon-900 text-ivory py-14 border-b border-gold/40 relative overflow-hidden">
        <div className="absolute inset-0 bg-sacred-pattern opacity-10" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="max-w-3xl space-y-2.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold/15 border border-gold/40 text-gold-300 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>DevSutra Spiritual Store • Live PostgreSQL Inventory</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-heading font-bold text-ivory">
              Verified Gemstones, Rudraksha &amp; Samagri
            </h1>
            <p className="text-xs sm:text-sm font-sans text-beige/85 leading-relaxed">
              Shop lab-certified Rashi gemstones, authentic Nepali Rudraksha, and pure Vedic Puja kits with real stock validation and insured Razorpay checkout.
            </p>
          </div>
          <Link
            href="/store/checkout"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gold text-maroon font-bold text-xs shadow-lg hover:bg-gold-300 transition shrink-0"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Cart &amp; Checkout ({cartCount})</span>
          </Link>
        </div>
      </div>

      {/* Search & Category Bar */}
      <div className="border-b border-beige bg-white sticky top-20 z-20 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-gold-600 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search gemstones, rashi, rudraksha..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-ivory border border-beige rounded-xl text-xs font-sans text-brown focus:outline-none focus:ring-2 focus:ring-maroon"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
            <span className="text-xs font-semibold text-brown/70 flex items-center gap-1 shrink-0">
              <Filter className="w-3.5 h-3.5 text-gold-600" /> Category:
            </span>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => { setSelectedCategory(cat); if (cat !== 'Gemstones') setSelectedRashi(null); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 transition cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-maroon text-ivory'
                    : 'bg-ivory text-brown hover:bg-beige/60 border border-beige'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Trust Badges Bar */}
      <div className="bg-beige/30 border-b border-beige py-3">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-around gap-4 text-xs font-sans text-brown/80">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-gold-600" />
            <span>Certified Origin &amp; Treatment Disclosure</span>
          </div>
          <div className="flex items-center gap-2">
            <Truck className="w-4 h-4 text-gold-600" />
            <span>Insured Pan-India Delivery</span>
          </div>
          <div className="flex items-center gap-2">
            <RotateCcw className="w-4 h-4 text-gold-600" />
            <span>Server-Verified Stock &amp; Razorpay Security</span>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full space-y-10">
        {actionError && (
          <div className="px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between">
            <span>{actionError}</span>
            <button onClick={() => setActionError(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
          </div>
        )}

        {/* Shop Gemstones by Your Rashi Section */}
        {rashis.length > 0 && (
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-xl sm:text-2xl font-heading font-bold text-maroon flex items-center gap-2">
                  <Gem className="w-5 h-5 text-gold-600" />
                  <span>Shop Gemstones by Your Rashi (तुमच्या राशीनुसार रत्ने निवडा)</span>
                </h2>
                <p className="text-xs text-brown/75 mt-1">
                  Select any Vedic Rashi below to explore traditional gemstone associations and live verified inventory.
                </p>
              </div>
              {selectedRashi && (
                <button
                  onClick={() => setSelectedRashi(null)}
                  className="px-3 py-1.5 rounded-xl bg-maroon/10 text-maroon text-xs font-bold hover:bg-maroon/20 transition self-start cursor-pointer"
                >
                  Clear Rashi Filter ({selectedRashi}) ×
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
              {rashis.map((r) => {
                const isSelected = selectedRashi === r.key;
                const primary = r.products?.[0];
                return (
                  <div
                    key={r.key}
                    className={`rounded-2xl p-3.5 border transition flex flex-col justify-between bg-white ${
                      isSelected ? 'border-maroon ring-2 ring-maroon/20 shadow-md' : 'border-beige hover:border-gold'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-2xl">{r.symbol}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                          {r.rulingPlanet}
                        </span>
                      </div>
                      <div className="font-bold text-sm text-brown">{r.nameMr}</div>
                      <div className="text-[11px] text-brown/60 mb-2">{r.nameEn}</div>

                      <div className="h-24 w-full rounded-xl overflow-hidden bg-ivory border border-beige/80 mb-2.5 flex items-center justify-center">
                        {r.thumbnail ? (
                          <img src={r.thumbnail} alt={r.gemstoneEn} className="w-full h-full object-cover" />
                        ) : (
                          <div className="text-center text-[10px] text-brown/50 px-2">
                            <Gem className="w-5 h-5 mx-auto mb-1 text-gold-500/70" />
                            <span>Image Pending</span>
                          </div>
                        )}
                      </div>

                      <div className="text-xs font-bold text-maroon line-clamp-1">{r.gemstoneEn}</div>
                      <div className="text-[11px] text-brown/75 line-clamp-1">{r.gemstoneMr}</div>
                    </div>

                    {primary ? (
                      <Link
                        href={`/store/${primary.slug}`}
                        className="mt-3 w-full py-1.5 px-2 rounded-lg bg-maroon text-ivory hover:bg-maroon-800 text-[11px] font-semibold text-center transition block"
                      >
                        View Gemstone
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => { setSelectedRashi(r.key); setSelectedCategory('Gemstones'); }}
                        className="mt-3 w-full py-1.5 px-2 rounded-lg bg-ivory border border-beige text-brown/70 hover:text-maroon text-[11px] font-semibold cursor-pointer"
                      >
                        Check Availability
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <p className="text-[11px] text-brown/70 bg-white/80 border border-beige rounded-xl px-4 py-2.5">
              ⓘ {disclosure}
            </p>
          </section>
        )}

        {/* Store Product Grid */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-heading font-bold text-brown">
              {selectedRashi ? `${selectedRashi} Rashi Gemstones` : selectedCategory === 'All' ? 'All Verified Spiritual Products' : selectedCategory}
            </h2>
            <span className="text-xs text-brown/60 font-medium">{products.length} products in stock ledger</span>
          </div>

          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center text-brown/60 text-xs">
              <Loader2 className="w-7 h-7 animate-spin text-maroon mb-2" />
              <span>Loading real inventory from PostgreSQL...</span>
            </div>
          ) : products.length === 0 ? (
            <div className="py-14 text-center bg-white rounded-2xl border border-dashed border-beige space-y-2">
              <Gem className="w-8 h-8 mx-auto text-gold-500" />
              <p className="text-sm font-bold text-brown">No verified products available for this filter yet</p>
              <p className="text-xs text-brown/60">
                Gemstones appear here only after Admin verifies actual selling price, weight variants, stock, and photographs.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 font-sans">
              {products.map((product) => {
                const isGem = String(product.productType || '').toUpperCase() === 'GEMSTONE';
                const hasImage = !product.awaitingImage && Array.isArray(product.images) && product.images.length > 0;
                const priceNum = Number(product.discountPrice ?? product.price ?? 0);
                const mrpNum = Number(product.price ?? 0);
                const hasMrpDiscount = product.discountPrice && mrpNum > priceNum;
                const meta = product.metadata || {};

                return (
                  <div
                    key={product.id}
                    className="bg-white rounded-2xl overflow-hidden border border-beige hover:border-gold/60 shadow-sacred transition-all flex flex-col justify-between group"
                  >
                    <Link href={`/store/${product.slug}`} className="block">
                      <div className="relative h-52 w-full bg-ivory overflow-hidden flex items-center justify-center">
                        {hasImage ? (
                          <img
                            src={product.images[0]}
                            alt={product.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        ) : (
                          <div className="text-center text-xs text-brown/50 p-4">
                            <Gem className="w-8 h-8 mx-auto mb-1 text-gold-500" />
                            <span>Image Pending</span>
                          </div>
                        )}
                        <span
                          className={`absolute top-2.5 right-2.5 px-2 py-0.5 text-[10px] font-semibold rounded-md text-white ${
                            product.stockQuantity > 0 ? 'bg-emerald-700' : 'bg-rose-600'
                          }`}
                        >
                          {product.stockQuantity > 0 ? `Stock: ${product.stockQuantity}` : 'Out of Stock'}
                        </span>
                        {product.planetAssociation && (
                          <span className="absolute bottom-2 left-2 px-2 py-0.5 text-[10px] font-semibold text-white bg-black/65 rounded backdrop-blur-sm">
                            {product.planetAssociation}
                          </span>
                        )}
                      </div>

                      <div className="p-4">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-gold-700 mb-1">
                          {product.category}
                        </p>
                        <h3 className="font-heading font-bold text-sm text-brown line-clamp-1 group-hover:text-maroon transition">
                          {product.name}
                        </h3>
                        {meta.nameMr && (
                          <p className="text-xs font-semibold text-maroon/85 mt-0.5 line-clamp-1">{meta.nameMr}</p>
                        )}
                        <p className="mt-1.5 text-xs text-brown/70 line-clamp-2 leading-relaxed">
                          {product.description}
                        </p>
                        <div className="mt-3 flex items-baseline gap-2">
                          <span className="text-base font-bold text-maroon">₹{priceNum.toLocaleString('en-IN')}</span>
                          {hasMrpDiscount && (
                            <span className="text-xs text-brown/50 line-through">₹{mrpNum.toLocaleString('en-IN')}</span>
                          )}
                        </div>
                      </div>
                    </Link>

                    <div className="p-4 pt-0 flex items-center gap-2">
                      <button
                        type="button"
                        disabled={product.stockQuantity <= 0 || (isGem && !hasImage)}
                        onClick={() => handleAddToCart(product)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-maroon text-ivory hover:bg-maroon-800 text-xs font-semibold transition disabled:opacity-45 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5 text-gold-300" />
                        <span>Add to Cart</span>
                      </button>
                      <Link
                        href={`/store/${product.slug}`}
                        aria-label={`View ${product.name}`}
                        className="p-2 rounded-xl bg-ivory text-brown hover:text-maroon border border-beige hover:border-maroon transition"
                        title="View Details"
                      >
                        <Eye className="w-4 h-4" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}
