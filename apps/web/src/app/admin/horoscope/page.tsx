'use client';

import { useState, useEffect, useCallback } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { getClientToken } from '@/lib/auth';
import {
  Sparkles,
  Plus,
  Edit,
  Trash2,
  Loader2,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  Users,
  Check,
  X,
} from 'lucide-react';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'https://pujaconnect-api-he9b.onrender.com/api/v1';

const PLANETS = ['SHUKRA', 'SHANI', 'MANGAL', 'RAHU', 'KETU', 'CHANDRA', 'SURYA', 'GURU', 'BUDHA'];
const CONDITIONS = [
  'AFFLICTED',
  'DEBILITATED',
  'TRIK_HOUSE',
  'TRANSIT_STRESS',
  'MANGLIK',
  'KAAL_SARP',
  'SADE_SATI',
  'DASHA',
];

export default function AdminHoroscopePage() {
  const [rules, setRules] = useState<any[]>([]);
  const [pujas, setPujas] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [showModal, setShowModal] = useState(false);
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: '',
    planet: 'SHUKRA',
    conditionType: 'AFFLICTED',
    conditionConfigText: '{"includeTransitStress": true, "includeDasha": true}',
    pujaId: '',
    reasonTemplate: '',
    astrologicalExplanation: '',
    traditionalBenefitsText: '',
    priority: 10,
    isActive: true,
  });

  const loadAll = useCallback(async () => {
    const token = getClientToken();
    if (!token) return;
    try {
      setLoading(true);
      const [rulesRes, pujasRes, analyticsRes] = await Promise.all([
        fetch(`${API_BASE_URL}/admin/horoscope/rules`, {
          headers: { Authorization: `Bearer ${token}` },
        }).then((r) => (r.ok ? r.json() : null)),
        fetch(`${API_BASE_URL}/admin/pujas?limit=100`, {
          headers: { Authorization: `Bearer ${token}` },
        }).then((r) => (r.ok ? r.json() : null)),
        fetch(`${API_BASE_URL}/admin/horoscope/analytics`, {
          headers: { Authorization: `Bearer ${token}` },
        }).then((r) => (r.ok ? r.json() : null)),
      ]);

      const rulesList = Array.isArray(rulesRes) ? rulesRes : rulesRes?.data || [];
      const pujasList = pujasRes?.data?.pujas || pujasRes?.pujas || pujasRes?.data || [];
      const analyticsData = analyticsRes?.data || analyticsRes || null;

      setRules(Array.isArray(rulesList) ? rulesList : []);
      setPujas(Array.isArray(pujasList) ? pujasList : []);
      setAnalytics(analyticsData);
      if (Array.isArray(pujasList) && pujasList.length > 0 && !form.pujaId) {
        setForm((prev) => ({ ...prev, pujaId: pujasList[0].id }));
      }
    } catch (e) {
      console.error('Failed loading horoscope admin data:', e);
    } finally {
      setLoading(false);
    }
  }, [form.pujaId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openCreateModal = () => {
    setEditingRuleId(null);
    setForm({
      title: '',
      planet: 'SHUKRA',
      conditionType: 'AFFLICTED',
      conditionConfigText: '{"includeTransitStress": true, "includeDasha": true}',
      pujaId: pujas[0]?.id || '',
      reasonTemplate: '',
      astrologicalExplanation: '',
      traditionalBenefitsText: '',
      priority: 10,
      isActive: true,
    });
    setShowModal(true);
  };

  const openEditModal = (rule: any) => {
    setEditingRuleId(rule.id);
    setForm({
      title: rule.title || '',
      planet: rule.planet || 'SHUKRA',
      conditionType: rule.conditionType || 'AFFLICTED',
      conditionConfigText: JSON.stringify(rule.conditionConfig || {}),
      pujaId: rule.pujaId || pujas[0]?.id || '',
      reasonTemplate: rule.reasonTemplate || '',
      astrologicalExplanation: rule.astrologicalExplanation || '',
      traditionalBenefitsText: Array.isArray(rule.traditionalBenefits)
        ? rule.traditionalBenefits.join('\n')
        : '',
      priority: rule.priority || 10,
      isActive: Boolean(rule.isActive),
    });
    setShowModal(true);
  };

  const handleSaveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getClientToken();
    if (!token) return;

    let conditionConfig: any = {};
    try {
      conditionConfig = form.conditionConfigText.trim()
        ? JSON.parse(form.conditionConfigText)
        : {};
    } catch {
      setMsg({ type: 'error', text: 'Condition Config must be valid JSON.' });
      return;
    }

    const payload = {
      title: form.title.trim(),
      planet: form.planet,
      conditionType: form.conditionType,
      conditionConfig,
      pujaId: form.pujaId,
      reasonTemplate: form.reasonTemplate.trim(),
      astrologicalExplanation: form.astrologicalExplanation.trim(),
      traditionalBenefits: form.traditionalBenefitsText
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean),
      priority: Number(form.priority) || 10,
      isActive: form.isActive,
    };

    try {
      setSaving(true);
      const url = editingRuleId
        ? `${API_BASE_URL}/admin/horoscope/rules/${editingRuleId}`
        : `${API_BASE_URL}/admin/horoscope/rules`;
      const res = await fetch(url, {
        method: editingRuleId ? 'PATCH' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to save rule.');
      }
      setMsg({
        type: 'success',
        text: editingRuleId ? 'Recommendation rule updated.' : 'New recommendation rule created.',
      });
      setShowModal(false);
      await loadAll();
    } catch (e: any) {
      setMsg({ type: 'error', text: e?.message || 'Error saving rule.' });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleRule = async (rule: any) => {
    const token = getClientToken();
    if (!token) return;
    await fetch(`${API_BASE_URL}/admin/horoscope/rules/${rule.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ isActive: !rule.isActive }),
    });
    await loadAll();
  };

  const handleDeleteRule = async (ruleId: string) => {
    const token = getClientToken();
    if (!token) return;
    await fetch(`${API_BASE_URL}/admin/horoscope/rules/${ruleId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    await loadAll();
  };

  const summary = analytics?.summary || {};
  const recentLogs: any[] = Array.isArray(analytics?.recentLogs) ? analytics.recentLogs : [];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-stone-200 shadow-xs">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-stone-900 tracking-tight">
              Horoscope Recommendation Rules & Analytics
            </h1>
            <p className="text-xs text-stone-500 mt-0.5">
              Manage Vedic planetary conditions mapped to Pujas and track real recommendation conversion metrics
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs shadow-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Recommendation Rule</span>
          </button>
        </div>

        {msg && (
          <div
            className={`p-3.5 rounded-xl text-xs flex items-center justify-between ${
              msg.type === 'success'
                ? 'bg-emerald-50 border border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border border-rose-200 text-rose-900'
            }`}
          >
            <div className="flex items-center gap-2">
              {msg.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600" />
              )}
              <span className="font-medium">{msg.text}</span>
            </div>
            <button onClick={() => setMsg(null)} className="text-stone-500 font-bold">
              Dismiss
            </button>
          </div>
        )}

        {/* REAL DATABASE ANALYTICS CARDS */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-xs">
            <span className="text-[11px] font-semibold text-stone-500 block">
              Customer Kundalis
            </span>
            <p className="text-2xl font-bold text-stone-900 mt-1">
              {summary.totalCustomersWithKundali ?? 0}
            </p>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-xs">
            <span className="text-[11px] font-semibold text-stone-500 block">
              Recommendations Generated
            </span>
            <p className="text-2xl font-bold text-amber-700 mt-1">
              {summary.totalGenerated ?? 0}
            </p>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-xs">
            <span className="text-[11px] font-semibold text-stone-500 block">
              Pooja Selections
            </span>
            <p className="text-2xl font-bold text-blue-700 mt-1">
              {summary.totalSelected ?? 0}
            </p>
            <span className="text-[10px] text-stone-500">
              {summary.selectionRate ?? 0}% selection rate
            </span>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-xs">
            <span className="text-[11px] font-semibold text-stone-500 block">
              Confirmed Bookings
            </span>
            <p className="text-2xl font-bold text-emerald-700 mt-1">
              {summary.totalBooked ?? 0}
            </p>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-xs">
            <span className="text-[11px] font-semibold text-stone-500 block">
              Conversion Rate
            </span>
            <p className="text-2xl font-bold text-stone-900 mt-1 flex items-center gap-1">
              <TrendingUp className="w-5 h-5 text-emerald-600" />
              {summary.conversionRate ?? 0}%
            </p>
          </div>
        </div>

        {/* RULES TABLE */}
        <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="p-4 border-b border-stone-200 flex items-center justify-between">
            <h2 className="font-bold text-sm text-stone-900">
              Astrological Recommendation Rules ({rules.length})
            </h2>
          </div>

          {loading ? (
            <div className="py-16 text-center">
              <Loader2 className="w-6 h-6 text-amber-600 animate-spin mx-auto" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-stone-700">
                <thead className="bg-stone-50 text-stone-500 uppercase text-[10px] font-bold border-b border-stone-200">
                  <tr>
                    <th className="p-4">Rule Title</th>
                    <th className="p-4">Planet & Condition</th>
                    <th className="p-4">Mapped Pooja</th>
                    <th className="p-4">Triggers</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {rules.map((r) => (
                    <tr key={r.id} className="hover:bg-stone-50">
                      <td className="p-4">
                        <p className="font-bold text-stone-900">{r.title}</p>
                        <p className="text-[11px] text-stone-500 line-clamp-1">{r.reasonTemplate}</p>
                      </td>
                      <td className="p-4">
                        <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 font-bold text-[10px] mr-1">
                          {r.planet}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-stone-100 text-stone-700 font-semibold text-[10px]">
                          {r.conditionType}
                        </span>
                      </td>
                      <td className="p-4 font-semibold text-stone-900">
                        {r.puja?.title} (₹{Number(r.puja?.basePrice || 0).toLocaleString('en-IN')})
                      </td>
                      <td className="p-4 font-bold">{r._count?.logs ?? 0}</td>
                      <td className="p-4">
                        <button
                          type="button"
                          onClick={() => handleToggleRule(r)}
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                            r.isActive
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-stone-200 text-stone-600'
                          }`}
                        >
                          {r.isActive ? 'ACTIVE' : 'INACTIVE'}
                        </button>
                      </td>
                      <td className="p-4 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(r)}
                          className="p-1.5 rounded-lg border border-stone-200 hover:bg-stone-100 text-stone-700 cursor-pointer"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteRule(r.id)}
                          className="p-1.5 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-700 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* RECENT RECOMMENDATION LOGS */}
        <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="p-4 border-b border-stone-200">
            <h2 className="font-bold text-sm text-stone-900">
              Recent Customer Recommendations & Conversions ({recentLogs.length})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-stone-700">
              <thead className="bg-stone-50 text-stone-500 uppercase text-[10px] font-bold border-b border-stone-200">
                <tr>
                  <th className="p-4">Customer</th>
                  <th className="p-4">Recommended Pooja</th>
                  <th className="p-4">Matched Rule / Factors</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Linked Booking</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {recentLogs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-stone-400">
                      No recommendations generated yet. When customers view My Horoscope, live logs appear here.
                    </td>
                  </tr>
                ) : (
                  recentLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-stone-50">
                      <td className="p-4 font-semibold text-stone-900">
                        {log.customerProfile?.firstName} {log.customerProfile?.lastName}
                        <span className="block text-[10px] text-stone-400">
                          {log.customerProfile?.user?.email}
                        </span>
                      </td>
                      <td className="p-4 font-bold text-stone-900">{log.puja?.title}</td>
                      <td className="p-4">
                        <span className="font-semibold text-amber-800 block">
                          {log.rule?.title || 'Rule'}
                        </span>
                        <span className="text-[10px] text-stone-500">
                          {(log.chartFactors || []).join(' • ')}
                        </span>
                      </td>
                      <td className="p-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            log.status === 'BOOKED'
                              ? 'bg-emerald-100 text-emerald-800'
                              : log.status === 'SELECTED'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {log.status}
                        </span>
                      </td>
                      <td className="p-4 font-mono text-[11px]">
                        {log.booking
                          ? `#${log.booking.bookingNumber} (₹${Number(log.booking.totalAmount).toLocaleString('en-IN')})`
                          : '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Create / Edit Rule Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 border border-stone-200 shadow-2xl text-xs">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="font-bold text-sm text-stone-900">
                {editingRuleId ? 'Edit Horoscope Rule' : 'Create Horoscope Rule'}
              </h3>
              <button type="button" onClick={() => setShowModal(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveRule} className="space-y-3">
              <div>
                <label className="block font-semibold mb-1">Rule Title *</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Planet *</label>
                  <select
                    value={form.planet}
                    onChange={(e) => setForm({ ...form, planet: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300"
                  >
                    {PLANETS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Condition *</label>
                  <select
                    value={form.conditionType}
                    onChange={(e) => setForm({ ...form, conditionType: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300"
                  >
                    {CONDITIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">Mapped Pooja *</label>
                <select
                  required
                  value={form.pujaId}
                  onChange={(e) => setForm({ ...form, pujaId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300"
                >
                  {pujas.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} (₹{Number(p.basePrice).toLocaleString('en-IN')})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Reason Summary *</label>
                <input
                  type="text"
                  required
                  value={form.reasonTemplate}
                  onChange={(e) => setForm({ ...form, reasonTemplate: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Astrological Explanation *</label>
                <textarea
                  rows={2}
                  required
                  value={form.astrologicalExplanation}
                  onChange={(e) => setForm({ ...form, astrologicalExplanation: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Traditional Benefits (one per line)</label>
                <textarea
                  rows={2}
                  value={form.traditionalBenefitsText}
                  onChange={(e) => setForm({ ...form, traditionalBenefitsText: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Condition Config JSON</label>
                  <input
                    type="text"
                    value={form.conditionConfigText}
                    onChange={(e) => setForm({ ...form, conditionConfigText: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Priority</label>
                  <input
                    type="number"
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between pt-2">
                <label className="flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  />
                  <span>Active Rule</span>
                </label>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-amber-600 text-white font-bold rounded-xl cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Rule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
