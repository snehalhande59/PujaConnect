'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import AdminLayout from '@/components/admin/AdminLayout';
import { getClientToken } from '@/lib/auth';
import {
  Gem,
  Plus,
  RefreshCw,
  Search,
  Edit,
  Trash2,
  X,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Image as ImageIcon,
  Layers,
  Eye,
  EyeOff,
} from 'lucide-react';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'https://pujaconnect-api-he9b.onrender.com/api/v1';

const ALL_RASHIS = [
  'Mesha', 'Vrishabh', 'Mithun', 'Karka', 'Simha', 'Kanya',
  'Tula', 'Vrishchik', 'Dhanu', 'Makar', 'Kumbha', 'Meen',
];

const PLANETS = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'];

const emptyForm = {
  name: '',
  nameMr: '',
  originalGemstoneName: '',
  description: '',
  planetAssociation: 'Jupiter',
  rashiAssociations: ['Dhanu', 'Meen'] as string[],
  origin: '',
  naturalOrSynthetic: 'Natural',
  treatmentDisclosure: '',
  weightCarats: '',
  weightRatti: '',
  cutShape: 'Oval / Mixed',
  color: '',
  clarity: '',
  certificationDetails: '',
  certificateNumber: '',
  certificateIssuer: '',
  sku: '',
  price: '',
  mrp: '',
  stockQuantity: '0',
  gstRate: '3',
  shippingFee: '0',
  deliveryEstimate: '4-6 Business Days (Insured)',
  supplierName: '',
  supplierCost: '',
  returnPolicy: '7-day unopened return with original certificate',
  imageUrlsText: '',
  isActive: false,
};

export default function AdminGemstonesPage() {
  const [gemstones, setGemstones] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  // Variant editor modal state
  const [variantProduct, setVariantProduct] = useState<any | null>(null);
  const [newVariant, setNewVariant] = useState({ name: '', sku: '', price: '', stockQuantity: '1' });

  const fetchGemstones = useCallback(async () => {
    const token = getClientToken();
    if (!token) return;
    try {
      setLoading(true);
      const url = new URL(`${API_BASE_URL}/admin/products`);
      url.searchParams.set('productType', 'GEMSTONE');
      url.searchParams.set('limit', '100');
      if (search.trim()) url.searchParams.set('search', search.trim());

      const [gRes, aRes] = await Promise.all([
        fetch(url.toString(), { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API_BASE_URL}/admin/gemstones/analytics`, { headers: { Authorization: `Bearer ${token}` } }),
      ]);

      if (gRes.ok) {
        const gj = await gRes.json();
        const rows = gj.data?.data || gj.data || [];
        setGemstones(Array.isArray(rows) ? rows : []);
      }
      if (aRes.ok) {
        const aj = await aRes.json();
        setAnalytics(aj.data || aj);
      }
    } catch (e) {
      console.error('Failed to fetch gemstones:', e);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    fetchGemstones();
  }, [fetchGemstones]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEditModal = (g: any) => {
    const m = g.metadata || {};
    setEditingId(g.id);
    setForm({
      name: g.name || '',
      nameMr: m.nameMr || '',
      originalGemstoneName: m.originalGemstoneName || g.subCategory || '',
      description: g.description || '',
      planetAssociation: g.planetAssociation || m.rulingPlanet || 'Jupiter',
      rashiAssociations: Array.isArray(m.rashiAssociations) ? m.rashiAssociations : [],
      origin: m.origin || '',
      naturalOrSynthetic: m.naturalOrSynthetic || 'Natural',
      treatmentDisclosure: m.treatmentDisclosure || '',
      weightCarats: m.weightCarats || '',
      weightRatti: m.weightRatti || '',
      cutShape: m.cutShape || '',
      color: m.color || '',
      clarity: m.clarity || '',
      certificationDetails: m.certificationDetails || '',
      certificateNumber: m.certificateNumber || '',
      certificateIssuer: m.certificateIssuer || '',
      sku: m.sku || '',
      price: String(g.discountPrice ?? g.price ?? ''),
      mrp: g.discountPrice ? String(g.price ?? '') : '',
      stockQuantity: String(g.stockQuantity ?? 0),
      gstRate: String(g.gstRate ?? 3),
      shippingFee: String(g.shippingFee ?? 0),
      deliveryEstimate: g.deliveryEstimate || '',
      supplierName: m.supplierName || '',
      supplierCost: m.supplierCost || '',
      returnPolicy: m.returnPolicy || '',
      imageUrlsText: Array.isArray(g.images) ? g.images.join('\n') : '',
      isActive: Boolean(g.isActive),
    });
    setModalOpen(true);
  };

  const handleToggleRashi = (rashi: string) => {
    setForm((prev) => ({
      ...prev,
      rashiAssociations: prev.rashiAssociations.includes(rashi)
        ? prev.rashiAssociations.filter((r) => r !== rashi)
        : [...prev.rashiAssociations, rashi],
    }));
  };

  const handleSaveGemstone = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getClientToken();
    if (!token) return;

    const sellingPrice = Number(form.price || 0);
    const mrpVal = form.mrp ? Number(form.mrp) : 0;
    const dbPrice = mrpVal > sellingPrice ? mrpVal : sellingPrice;
    const dbDiscountPrice = mrpVal > sellingPrice ? sellingPrice : null;

    const images = form.imageUrlsText
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      category: 'Gemstones',
      productType: 'GEMSTONE',
      subCategory: form.originalGemstoneName.trim() || 'Natural Gemstone',
      planetAssociation: form.planetAssociation,
      price: dbPrice,
      discountPrice: dbDiscountPrice,
      stockQuantity: Number(form.stockQuantity || 0),
      gstRate: Number(form.gstRate || 0),
      shippingFee: Number(form.shippingFee || 0),
      deliveryEstimate: form.deliveryEstimate.trim(),
      images,
      awaitingImage: images.length === 0,
      isActive: form.isActive,
      metadata: {
        nameMr: form.nameMr.trim(),
        nameEn: form.name.trim(),
        originalGemstoneName: form.originalGemstoneName.trim(),
        rashiAssociations: form.rashiAssociations,
        rulingPlanet: form.planetAssociation,
        origin: form.origin.trim(),
        naturalOrSynthetic: form.naturalOrSynthetic.trim(),
        treatmentDisclosure: form.treatmentDisclosure.trim(),
        weightCarats: form.weightCarats.trim(),
        weightRatti: form.weightRatti.trim(),
        cutShape: form.cutShape.trim(),
        color: form.color.trim(),
        clarity: form.clarity.trim(),
        certificationDetails: form.certificationDetails.trim(),
        certificateNumber: form.certificateNumber.trim(),
        certificateIssuer: form.certificateIssuer.trim(),
        sku: form.sku.trim(),
        supplierName: form.supplierName.trim(),
        supplierCost: form.supplierCost.trim(),
        returnPolicy: form.returnPolicy.trim(),
      },
    };

    try {
      setSaving(true);
      setMsg(null);
      const endpoint = editingId
        ? `${API_BASE_URL}/admin/products/${editingId}`
        : `${API_BASE_URL}/admin/products`;
      const res = await fetch(endpoint, {
        method: editingId ? 'PATCH' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.message || 'Failed to save gemstone.');
      setMsg({ type: 'success', text: `Gemstone "${form.name}" saved to PostgreSQL successfully.` });
      setModalOpen(false);
      await fetchGemstones();
    } catch (e: any) {
      setMsg({ type: 'error', text: e.message || 'Could not save gemstone.' });
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (g: any) => {
    const token = getClientToken();
    try {
      setMsg(null);
      const res = await fetch(`${API_BASE_URL}/admin/products/${g.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ isActive: !g.isActive }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.message || 'Cannot update publish status.');
      await fetchGemstones();
    } catch (e: any) {
      setMsg({ type: 'error', text: e.message });
    }
  };

  const handleDeleteGemstone = async (g: any) => {
    if (!confirm(`Archive gemstone "${g.name}"?`)) return;
    const token = getClientToken();
    const res = await fetch(`${API_BASE_URL}/admin/products/${g.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) await fetchGemstones();
  };

  const handleAddVariant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!variantProduct) return;
    const token = getClientToken();
    try {
      const res = await fetch(`${API_BASE_URL}/admin/products/${variantProduct.id}/variants`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          name: newVariant.name.trim(),
          sku: newVariant.sku.trim() || undefined,
          price: Number(newVariant.price),
          stockQuantity: Number(newVariant.stockQuantity || 0),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.message || 'Failed to add variant.');
      setNewVariant({ name: '', sku: '', price: '', stockQuantity: '1' });
      await fetchGemstones();
      setVariantProduct(null);
      setMsg({ type: 'success', text: 'Weight variant added to gemstone.' });
    } catch (e: any) {
      setMsg({ type: 'error', text: e.message });
    }
  };

  const handleDeleteVariant = async (variantId: string) => {
    const token = getClientToken();
    const res = await fetch(`${API_BASE_URL}/admin/products/variants/${variantId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await fetchGemstones();
      setVariantProduct(null);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <Gem className="w-6 h-6 text-teal-700" />
              <span>Gemstone Management (12 Rashi Ratna)</span>
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Manage verified Rashi gemstones, real photographs, weight variants, certifications, and stock in PostgreSQL.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={fetchGemstones}
              className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 text-teal-600" /> Refresh
            </button>
            <button
              onClick={openCreateModal}
              className="px-4 py-2 rounded-xl bg-[#0F2F2F] hover:bg-[#164242] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4 text-teal-300" /> Add Gemstone
            </button>
          </div>
        </div>

        {msg && (
          <div className={`px-4 py-3 rounded-xl border text-xs flex items-center justify-between ${
            msg.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}>
            <span className="flex items-center gap-2 font-medium">
              {msg.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
              {msg.text}
            </span>
            <button onClick={() => setMsg(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
          </div>
        )}

        {/* Gemstone Sales & Inventory Stats */}
        {analytics && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
            {[
              { label: 'Total Gemstones', val: analytics.totalGemstones },
              { label: 'Published Live', val: analytics.publishedGemstones },
              { label: 'Low Stock (≤3)', val: analytics.lowStockGemstones },
              { label: 'Out of Stock', val: analytics.outOfStockGemstones },
              { label: 'Gemstone Orders', val: analytics.totalOrders },
              { label: 'Verified Sales', val: `₹${Number(analytics.paidRevenue || 0).toLocaleString('en-IN')}` },
            ].map((s) => (
              <div key={s.label} className="bg-white rounded-2xl p-4 border border-slate-200/80">
                <div className="text-xl font-bold text-slate-900">{s.val}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">{s.label}</div>
              </div>
            ))}
          </div>
        )}

        {/* Search */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 flex items-center gap-3">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search gemstones by name, planet, SKU, or Rashi..."
            className="flex-1 text-xs bg-transparent focus:outline-none text-slate-800"
          />
          <Link href="/admin/orders" className="text-xs font-semibold text-teal-700 hover:underline">
            View Store Orders →
          </Link>
        </div>

        {/* Gemstones Table */}
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
          {loading ? (
            <div className="py-16 text-center text-xs text-slate-400">
              <Loader2 className="w-6 h-6 animate-spin text-teal-600 mx-auto mb-2" /> Loading gemstones...
            </div>
          ) : gemstones.length === 0 ? (
            <div className="py-16 text-center text-xs text-slate-400">No gemstones found. Click &quot;Add Gemstone&quot; to add verified inventory.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                    <th className="py-3 px-4">Gemstone</th>
                    <th className="py-3 px-4">Rashi &amp; Planet</th>
                    <th className="py-3 px-4">Price &amp; Variants</th>
                    <th className="py-3 px-4">Stock</th>
                    <th className="py-3 px-4">Certification</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {gemstones.map((g) => {
                    const meta = g.metadata || {};
                    const hasImg = !g.awaitingImage && Array.isArray(g.images) && g.images.length > 0;
                    return (
                      <tr key={g.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-11 h-11 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                              {hasImg ? (
                                <img src={g.images[0]} alt={g.name} className="w-full h-full object-cover" />
                              ) : (
                                <ImageIcon className="w-4 h-4 text-slate-400" />
                              )}
                            </div>
                            <div>
                              <div className="font-bold text-slate-900">{g.name}</div>
                              <div className="text-[11px] text-slate-500">{meta.nameMr || '—'}</div>
                              {!hasImg && <span className="text-[10px] font-bold text-amber-700">Image Pending</span>}
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-800">{g.planetAssociation || '—'}</div>
                          <div className="text-[11px] text-slate-500">
                            {Array.isArray(meta.rashiAssociations) && meta.rashiAssociations.length > 0
                              ? meta.rashiAssociations.join(', ')
                              : 'Not tagged'}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900">₹{Number(g.discountPrice ?? g.price).toLocaleString('en-IN')}</div>
                          <button
                            onClick={() => setVariantProduct(g)}
                            className="text-[11px] font-semibold text-teal-700 hover:underline flex items-center gap-1 mt-0.5 cursor-pointer"
                          >
                            <Layers className="w-3 h-3" /> {(g.variants || []).filter((v: any) => v.isActive !== false).length} Variants
                          </button>
                        </td>
                        <td className="py-3 px-4 font-semibold">{g.stockQuantity}</td>
                        <td className="py-3 px-4 text-[11px] text-slate-600">
                          {meta.certificateIssuer ? `${meta.certificateIssuer} (#${meta.certificateNumber || '—'})` : (meta.certificationDetails || 'Pending')}
                        </td>
                        <td className="py-3 px-4">
                          <button
                            onClick={() => handleTogglePublish(g)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold cursor-pointer ${
                              g.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {g.isActive ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                            {g.isActive ? 'Published' : 'Draft'}
                          </button>
                        </td>
                        <td className="py-3 px-4 text-right space-x-2">
                          <button onClick={() => openEditModal(g)} className="p-1.5 rounded-lg hover:bg-teal-50 text-teal-700 cursor-pointer" title="Edit Gemstone">
                            <Edit className="w-4 h-4" />
                          </button>
                          <button onClick={() => handleDeleteGemstone(g)} className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 cursor-pointer" title="Archive Gemstone">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Add / Edit Gemstone Modal */}
        {modalOpen && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
            <form onSubmit={handleSaveGemstone} className="bg-white rounded-2xl max-w-3xl w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto text-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="text-base font-bold text-slate-900">
                  {editingId ? 'Edit Verified Gemstone' : 'Add New Gemstone'}
                </h2>
                <button type="button" onClick={() => setModalOpen(false)} className="cursor-pointer"><X className="w-5 h-5" /></button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input required placeholder="English Name (e.g. Yellow Sapphire (Pukhraj))" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="p-2.5 border border-slate-200 rounded-xl" />
                <input placeholder="Marathi Name (e.g. पुष्कराज)" value={form.nameMr} onChange={(e) => setForm({ ...form, nameMr: e.target.value })} className="p-2.5 border border-slate-200 rounded-xl" />
                <input placeholder="Original Gemstone Name (e.g. Natural Ceylon Pukhraj)" value={form.originalGemstoneName} onChange={(e) => setForm({ ...form, originalGemstoneName: e.target.value })} className="p-2.5 border border-slate-200 rounded-xl" />
                <select value={form.planetAssociation} onChange={(e) => setForm({ ...form, planetAssociation: e.target.value })} className="p-2.5 border border-slate-200 rounded-xl">
                  {PLANETS.map((p) => <option key={p} value={p}>Ruling Planet: {p}</option>)}
                </select>
                <input required type="number" step="0.01" placeholder="Selling Price (INR) *" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="p-2.5 border border-slate-200 rounded-xl" />
                <input type="number" step="0.01" placeholder="MRP (Optional, only if > Selling Price)" value={form.mrp} onChange={(e) => setForm({ ...form, mrp: e.target.value })} className="p-2.5 border border-slate-200 rounded-xl" />
                <input required type="number" placeholder="Stock Quantity *" value={form.stockQuantity} onChange={(e) => setForm({ ...form, stockQuantity: e.target.value })} className="p-2.5 border border-slate-200 rounded-xl" />
                <input placeholder="SKU (e.g. GEM-PKJ-525)" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} className="p-2.5 border border-slate-200 rounded-xl" />
                <input placeholder="Origin (e.g. Sri Lanka / Ceylon)" value={form.origin} onChange={(e) => setForm({ ...form, origin: e.target.value })} className="p-2.5 border border-slate-200 rounded-xl" />
                <input placeholder="Natural / Synthetic" value={form.naturalOrSynthetic} onChange={(e) => setForm({ ...form, naturalOrSynthetic: e.target.value })} className="p-2.5 border border-slate-200 rounded-xl" />
                <input placeholder="Treatment Disclosure (e.g. Unheated / Untreated)" value={form.treatmentDisclosure} onChange={(e) => setForm({ ...form, treatmentDisclosure: e.target.value })} className="p-2.5 border border-slate-200 rounded-xl" />
                <input placeholder="Carat / Ratti Weight (e.g. 5.25 ct)" value={form.weightCarats} onChange={(e) => setForm({ ...form, weightCarats: e.target.value })} className="p-2.5 border border-slate-200 rounded-xl" />
                <input placeholder="Cut & Shape" value={form.cutShape} onChange={(e) => setForm({ ...form, cutShape: e.target.value })} className="p-2.5 border border-slate-200 rounded-xl" />
                <input placeholder="Color & Clarity" value={form.clarity} onChange={(e) => setForm({ ...form, clarity: e.target.value })} className="p-2.5 border border-slate-200 rounded-xl" />
                <input placeholder="Certificate Issuer (e.g. IGI / GTL)" value={form.certificateIssuer} onChange={(e) => setForm({ ...form, certificateIssuer: e.target.value })} className="p-2.5 border border-slate-200 rounded-xl" />
                <input placeholder="Certificate Number" value={form.certificateNumber} onChange={(e) => setForm({ ...form, certificateNumber: e.target.value })} className="p-2.5 border border-slate-200 rounded-xl" />
                <input placeholder="Supplier Name" value={form.supplierName} onChange={(e) => setForm({ ...form, supplierName: e.target.value })} className="p-2.5 border border-slate-200 rounded-xl" />
                <input placeholder="Delivery Estimate" value={form.deliveryEstimate} onChange={(e) => setForm({ ...form, deliveryEstimate: e.target.value })} className="p-2.5 border border-slate-200 rounded-xl" />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1.5">Rashi Associations:</label>
                <div className="flex flex-wrap gap-1.5">
                  {ALL_RASHIS.map((r) => (
                    <button
                      type="button"
                      key={r}
                      onClick={() => handleToggleRashi(r)}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                        form.rashiAssociations.includes(r) ? 'bg-teal-600 text-white border-teal-600' : 'bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                rows={3}
                placeholder="Product Image URLs (one real gemstone photo URL per line; leave blank to save as Image Pending Draft)"
                value={form.imageUrlsText}
                onChange={(e) => setForm({ ...form, imageUrlsText: e.target.value })}
                className="w-full p-2.5 border border-slate-200 rounded-xl"
              />
              <textarea
                rows={3}
                placeholder="Description & Traditional Astrological Significance"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full p-2.5 border border-slate-200 rounded-xl"
              />

              <label className="flex items-center gap-2 font-semibold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                />
                Publish live to Customer Store (requires real verified photograph &amp; price)
              </label>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 font-semibold cursor-pointer">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="px-5 py-2 rounded-xl bg-[#0F2F2F] text-white font-semibold cursor-pointer">
                  {saving ? 'Saving...' : 'Save Gemstone'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Weight Variants Modal */}
        {variantProduct && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl text-xs">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-slate-900">Weight Variants — {variantProduct.name}</h3>
                <button onClick={() => setVariantProduct(null)} className="cursor-pointer"><X className="w-5 h-5" /></button>
              </div>

              <div className="space-y-2 max-h-48 overflow-y-auto">
                {(variantProduct.variants || []).filter((v: any) => v.isActive !== false).map((v: any) => (
                  <div key={v.id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div>
                      <div className="font-bold">{v.name} {v.sku ? `(${v.sku})` : ''}</div>
                      <div className="text-slate-500">₹{Number(v.discountPrice ?? v.price).toLocaleString('en-IN')} • Stock: {v.stockQuantity}</div>
                    </div>
                    <button onClick={() => handleDeleteVariant(v.id)} className="text-rose-600 p-1 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                  </div>
                ))}
              </div>

              <form onSubmit={handleAddVariant} className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                <input required placeholder="Variant Name (e.g. 5.25 Carat)" value={newVariant.name} onChange={(e) => setNewVariant({ ...newVariant, name: e.target.value })} className="p-2 border border-slate-200 rounded-lg" />
                <input placeholder="SKU" value={newVariant.sku} onChange={(e) => setNewVariant({ ...newVariant, sku: e.target.value })} className="p-2 border border-slate-200 rounded-lg" />
                <input required type="number" placeholder="Price (INR)" value={newVariant.price} onChange={(e) => setNewVariant({ ...newVariant, price: e.target.value })} className="p-2 border border-slate-200 rounded-lg" />
                <input required type="number" placeholder="Stock" value={newVariant.stockQuantity} onChange={(e) => setNewVariant({ ...newVariant, stockQuantity: e.target.value })} className="p-2 border border-slate-200 rounded-lg" />
                <button type="submit" className="col-span-2 py-2 rounded-xl bg-[#0F2F2F] text-white font-semibold cursor-pointer">
                  + Add Weight Variant
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
