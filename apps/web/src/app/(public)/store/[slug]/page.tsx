'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import Navbar from '@/components/navbar/Navbar';
import Footer from '@/components/layout/Footer';
import { getClientToken } from '@/lib/auth';
import {
  ArrowLeft,
  ShieldCheck,
  Truck,
  RotateCcw,
  Plus,
  Minus,
  ShoppingBag,
  Zap,
  Gem,
  ZoomIn,
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'https://pujaconnect-api-he9b.onrender.com/api/v1';

const RASHI_DISCLOSURE =
  'Rashi-based gemstone associations are traditional astrological information. Personal gemstone suitability may depend on the complete birth chart and individual tradition.';

export default function StoreProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const slug = String(params?.slug || '');

  const [product, setProduct] = useState<any | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<any | null>(null);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    fetch(`${API_BASE_URL}/products/${encodeURIComponent(slug)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        const p = json?.data || json;
        if (p && p.id) {
          setProduct(p);
          const vars = Array.isArray(p.variants) ? p.variants.filter((v: any) => v.isActive !== false) : [];
          setSelectedVariant(vars[0] || null);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [slug]);

  const handleCartAction = async (buyNow: boolean) => {
    if (!product) return;
    const token = getClientToken();
    if (!token) {
      router.push('/customer/login');
      return;
    }

    try {
      setAdding(true);
      setFeedback(null);
      const res = await fetch(`${API_BASE_URL}/cart/items`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          productId: product.id,
          quantity,
          ...(selectedVariant?.id ? { variantId: selectedVariant.id } : {}),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.message || 'Could not add product to cart.');

      if (buyNow) {
        router.push('/store/checkout');
      } else {
        setFeedback({ type: 'success', text: 'Added to your cart! Proceed to Checkout whenever ready.' });
      }
    } catch (e: any) {
      setFeedback({ type: 'error', text: e.message || 'Unable to add product to cart.' });
    } finally {
      setAdding(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-ivory text-brown">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center py-20 text-xs text-brown/60">
          <Loader2 className="w-8 h-8 animate-spin text-maroon mb-2" />
          <span>Loading verified product details...</span>
        </div>
        <Footer />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex flex-col bg-ivory text-brown">
        <Navbar />
        <div className="flex-1 max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
          <Gem className="w-10 h-10 mx-auto text-gold-600" />
          <h1 className="text-2xl font-heading font-bold text-maroon">Product Not Found</h1>
          <p className="text-xs text-brown/70">This item may be unpublished or awaiting verification.</p>
          <Link href="/store" className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-maroon text-ivory text-xs font-semibold">
            <ArrowLeft className="w-4 h-4" /> Back to Store
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  const images: string[] = !product.awaitingImage && Array.isArray(product.images) ? product.images : [];
  const activeImg = images[selectedImageIdx] || images[0] || null;
  const variants: any[] = Array.isArray(product.variants) ? product.variants.filter((v: any) => v.isActive !== false) : [];
  const activePrice = Number(selectedVariant?.discountPrice ?? selectedVariant?.price ?? product.discountPrice ?? product.price ?? 0);
  const activeMrp = Number(selectedVariant?.price ?? product.price ?? 0);
  const showMrp = activeMrp > activePrice;
  const availStock = Number(selectedVariant ? selectedVariant.stockQuantity : product.stockQuantity);
  const meta = product.metadata || {};
  const isGemstone = String(product.productType || '').toUpperCase() === 'GEMSTONE';
  const canPurchase = availStock > 0 && (!isGemstone || Boolean(activeImg));

  return (
    <div className="min-h-screen flex flex-col bg-ivory text-brown">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full space-y-8">
        <div className="flex items-center justify-between">
          <Link href="/store" className="inline-flex items-center gap-1.5 text-xs font-semibold text-maroon hover:underline">
            <ArrowLeft className="w-4 h-4" /> Back to Spiritual Store
          </Link>
          <Link href="/store/checkout" className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-beige text-xs font-bold text-maroon hover:border-maroon transition">
            <ShoppingBag className="w-4 h-4" /> Go to Cart &amp; Checkout
          </Link>
        </div>

        {feedback && (
          <div className={`px-4 py-3 rounded-xl border text-xs flex items-center justify-between ${
            feedback.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}>
            <span className="flex items-center gap-2 font-medium">
              {feedback.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
              {feedback.text}
            </span>
            {feedback.type === 'success' && (
              <Link href="/store/checkout" className="px-3 py-1 rounded-lg bg-emerald-700 text-white font-bold">
                Proceed to Checkout →
              </Link>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 bg-white rounded-3xl p-6 sm:p-8 border border-beige shadow-sacred">
          {/* Image Gallery (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            <div className="relative h-80 sm:h-96 rounded-2xl bg-ivory border border-beige overflow-hidden flex items-center justify-center">
              {activeImg ? (
                <>
                  <img
                    src={activeImg}
                    alt={product.name}
                    onClick={() => setZoomOpen(true)}
                    className="w-full h-full object-contain bg-white cursor-zoom-in"
                  />
                  <button
                    type="button"
                    onClick={() => setZoomOpen(true)}
                    className="absolute bottom-3 right-3 px-2.5 py-1.5 rounded-lg bg-black/65 text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <ZoomIn className="w-3.5 h-3.5" /> Zoom Image
                  </button>
                </>
              ) : (
                <div className="text-center p-6 space-y-2 text-brown/60">
                  <Gem className="w-12 h-12 mx-auto text-gold-500" />
                  <p className="text-sm font-bold">Image Pending</p>
                  <p className="text-xs">Real photograph upload required by Admin before sale.</p>
                </div>
              )}
            </div>

            {images.length > 1 && (
              <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                {images.map((img, i) => (
                  <button
                    key={`${img}-${i}`}
                    type="button"
                    onClick={() => setSelectedImageIdx(i)}
                    className={`w-16 h-16 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer ${
                      i === selectedImageIdx ? 'border-maroon' : 'border-beige'
                    }`}
                  >
                    <img src={img} alt={`Angle ${i + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Details & Purchase Options (7 cols) */}
          <div className="lg:col-span-7 space-y-5">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold">
                  {product.category}
                </span>
                {product.planetAssociation && (
                  <span className="px-2.5 py-0.5 rounded-full bg-maroon/10 text-maroon text-[11px] font-bold">
                    Planet: {product.planetAssociation}
                  </span>
                )}
                {meta.sku && (
                  <span className="text-[11px] text-brown/50 font-mono">SKU: {selectedVariant?.sku || meta.sku}</span>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl font-heading font-bold text-brown">{product.name}</h1>
              {meta.nameMr && <p className="text-base font-bold text-maroon mt-0.5">{meta.nameMr}</p>}
            </div>

            <div className="flex items-baseline gap-3 pb-4 border-b border-beige">
              <span className="text-3xl font-bold text-maroon">₹{activePrice.toLocaleString('en-IN')}</span>
              {showMrp && (
                <span className="text-base text-brown/45 line-through">₹{activeMrp.toLocaleString('en-IN')}</span>
              )}
              <span className={`ml-auto px-3 py-1 rounded-full text-xs font-bold ${
                availStock > 0 ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'
              }`}>
                {availStock > 0 ? `In Stock (${availStock} available)` : 'Out of Stock'}
              </span>
            </div>

            {/* Weight Variants */}
            {variants.length > 0 && (
              <div className="space-y-2">
                <label className="text-xs font-bold text-brown uppercase tracking-wider block">
                  Select Weight / Variant
                </label>
                <div className="flex flex-wrap gap-2.5">
                  {variants.map((v) => {
                    const active = selectedVariant?.id === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => { setSelectedVariant(v); setQuantity(1); }}
                        className={`px-3.5 py-2 rounded-xl border text-left transition cursor-pointer ${
                          active
                            ? 'border-maroon bg-maroon/5 ring-2 ring-maroon/20'
                            : 'border-beige bg-ivory hover:border-gold'
                        }`}
                      >
                        <div className="text-xs font-bold text-brown">{v.name}</div>
                        <div className="text-[11px] text-maroon font-semibold">
                          ₹{Number(v.discountPrice ?? v.price).toLocaleString('en-IN')} • {v.stockQuantity > 0 ? `${v.stockQuantity} left` : 'Out'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quantity + Actions */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
              <div className="inline-flex items-center justify-between border border-beige rounded-xl px-3 py-2 bg-ivory sm:w-36">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-1 text-maroon hover:bg-white rounded cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="font-bold text-sm">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, availStock), q + 1))}
                  className="p-1 text-maroon hover:bg-white rounded cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={!canPurchase || adding}
                onClick={() => handleCartAction(false)}
                className="flex-1 py-3 px-5 rounded-xl border-2 border-maroon text-maroon hover:bg-maroon/5 font-bold text-xs flex items-center justify-center gap-2 transition disabled:opacity-45 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" /> Add to Cart
              </button>

              <button
                type="button"
                disabled={!canPurchase || adding}
                onClick={() => handleCartAction(true)}
                className="flex-1 py-3 px-5 rounded-xl bg-maroon text-ivory hover:bg-maroon-800 font-bold text-xs flex items-center justify-center gap-2 shadow-md transition disabled:opacity-45 cursor-pointer"
              >
                <Zap className="w-4 h-4 text-gold-300" /> Buy Now
              </button>
            </div>

            {/* Verified Specifications */}
            <div className="rounded-2xl border border-beige bg-ivory/70 p-4 space-y-2.5 text-xs">
              <h2 className="font-bold text-sm text-maroon">Verified Gemological &amp; Product Details</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div><span className="text-brown/60">Original Stone Name:</span> <strong className="text-brown">{meta.originalGemstoneName || product.subCategory || '—'}</strong></div>
                <div><span className="text-brown/60">Rashi Association:</span> <strong className="text-brown">{Array.isArray(meta.rashiAssociations) ? meta.rashiAssociations.join(', ') : '—'}</strong></div>
                <div><span className="text-brown/60">Origin:</span> <strong className="text-brown">{meta.origin || 'Pending Verification'}</strong></div>
                <div><span className="text-brown/60">Natural / Synthetic:</span> <strong className="text-brown">{meta.naturalOrSynthetic || 'Pending Verification'}</strong></div>
                <div><span className="text-brown/60">Treatment Disclosure:</span> <strong className="text-brown">{meta.treatmentDisclosure || 'Pending Verification'}</strong></div>
                <div><span className="text-brown/60">Cut &amp; Shape / Clarity:</span> <strong className="text-brown">{meta.cutShape || '—'} • {meta.clarity || '—'}</strong></div>
                <div><span className="text-brown/60">Carat / Ratti Weight:</span> <strong className="text-brown">{meta.weightCarats ? `${meta.weightCarats} ct` : '—'} {meta.weightRatti ? `(${meta.weightRatti} Ratti)` : ''}</strong></div>
                <div><span className="text-brown/60">Certificate:</span> <strong className="text-brown">{meta.certificateIssuer ? `${meta.certificateIssuer} (#${meta.certificateNumber || '—'})` : (meta.certificationDetails || 'Pending Verification')}</strong></div>
              </div>
              <p className="text-brown/80 leading-relaxed pt-2 border-t border-beige/70">{product.description}</p>
            </div>

            {/* Shipping & Return Badges */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[11px] text-brown/80">
              <div className="flex items-center gap-2 bg-ivory p-2.5 rounded-xl border border-beige">
                <ShieldCheck className="w-4 h-4 text-gold-600 shrink-0" />
                <span>{meta.certificationDetails || 'Lab-verified report where stated'}</span>
              </div>
              <div className="flex items-center gap-2 bg-ivory p-2.5 rounded-xl border border-beige">
                <Truck className="w-4 h-4 text-gold-600 shrink-0" />
                <span>{product.deliveryEstimate || 'Insured Pan-India Shipping'}</span>
              </div>
              <div className="flex items-center gap-2 bg-ivory p-2.5 rounded-xl border border-beige">
                <RotateCcw className="w-4 h-4 text-gold-600 shrink-0" />
                <span>{meta.returnPolicy || '7-day unopened condition return'}</span>
              </div>
            </div>

            {/* Traditional Disclosure */}
            <div className="rounded-xl bg-amber-50/70 border border-amber-200 px-4 py-3 text-[11px] text-amber-950">
              ⓘ {RASHI_DISCLOSURE}
            </div>
          </div>
        </div>
      </main>

      {/* Lightbox Image Zoom Modal */}
      {zoomOpen && activeImg && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4" onClick={() => setZoomOpen(false)}>
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            className="absolute top-6 right-6 p-2 rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
          <img src={activeImg} alt={product.name} className="max-h-[90vh] max-w-[90vw] rounded-2xl object-contain" />
        </div>
      )}

      <Footer />
    </div>
  );
}
