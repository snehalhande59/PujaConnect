'use client';

import React, { useState, useEffect, useCallback } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import {
  Plus as PlusRaw,
  Search as SearchRaw,
  Edit2 as Edit2Raw,
  Trash2 as Trash2Raw,
  Eye as EyeRaw,
  CheckCircle2 as CheckCircle2Raw,
  Clock as ClockRaw,
  FileText as FileTextRaw,
  Sparkles as SparklesRaw,
} from 'lucide-react';

const Plus = PlusRaw as any;
const Search = SearchRaw as any;
const Edit2 = Edit2Raw as any;
const Trash2 = Trash2Raw as any;
const Eye = EyeRaw as any;
const CheckCircle2 = CheckCircle2Raw as any;
const Clock = ClockRaw as any;
const FileText = FileTextRaw as any;
const Sparkles = SparklesRaw as any;

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || 'https://pujaconnect-api-he9b.onrender.com/api/v1';

const CATEGORIES = [
  'All',
  'Daily Horoscope',
  'Festivals & Vrat',
  'Spiritual Articles',
  "Today's Puja",
  'Daily Mantra',
  'Panchang & Muhurat',
  'Astrology Tips',
  'Devotional Videos',
];

export default function AdminFeedManagementPage() {
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [langFilter, setLangFilter] = useState('All');
  const [showModal, setShowModal] = useState(false);
  const [editingPost, setEditingPost] = useState<any>(null);
  const [message, setMessage] = useState<string | null>(null);

  const [form, setForm] = useState({
    title: '',
    category: 'Spiritual Articles',
    shortDescription: '',
    content: '',
    coverImage: '',
    author: 'DevSutra Editorial',
    language: 'mr',
    publishedAt: new Date().toISOString().slice(0, 10),
    status: 'PUBLISHED',
    featured: false,
    tags: '',
  });

  const getToken = () =>
    typeof window !== 'undefined' ? localStorage.getItem('token') || '' : '';

  const loadPosts = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}/feed/admin`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (res.ok) {
        const json = await res.json();
        const data = json?.data ?? json;
        setPosts(Array.isArray(data) ? data : []);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  const openCreate = () => {
    setEditingPost(null);
    setForm({
      title: '',
      category: 'Spiritual Articles',
      shortDescription: '',
      content: '',
      coverImage: '',
      author: 'DevSutra Editorial',
      language: 'mr',
      publishedAt: new Date().toISOString().slice(0, 10),
      status: 'PUBLISHED',
      featured: false,
      tags: '',
    });
    setShowModal(true);
  };

  const openEdit = (post: any) => {
    setEditingPost(post);
    setForm({
      title: post.title || '',
      category: post.category || 'Spiritual Articles',
      shortDescription: post.shortDescription || '',
      content: post.content || '',
      coverImage: post.coverImage || '',
      author: post.author || 'DevSutra Editorial',
      language: post.language || 'mr',
      publishedAt: post.publishedAt || new Date().toISOString().slice(0, 10),
      status: post.status || 'PUBLISHED',
      featured: Boolean(post.featured),
      tags: post.tags || '',
    });
    setShowModal(true);
  };

  const handleSave = async (targetStatus?: string) => {
    if (!form.title.trim() || !form.shortDescription.trim() || !form.content.trim()) {
      setMessage('Title, Short Description, and Full Content are required.');
      return;
    }
    const payload = { ...form, status: targetStatus || form.status };
    const url = editingPost
      ? `${API_BASE}/feed/admin/${editingPost.id}`
      : `${API_BASE}/feed/admin`;
    const method = editingPost ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getToken()}`,
      },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      setShowModal(false);
      setMessage(editingPost ? 'Feed post updated.' : 'Feed post saved.');
      loadPosts();
    } else {
      setMessage('Failed to save feed post.');
    }
  };

  const handleTogglePublish = async (post: any) => {
    const nextStatus = post.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
    await fetch(`${API_BASE}/feed/admin/${post.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getToken()}`,
      },
      body: JSON.stringify({ status: nextStatus }),
    });
    loadPosts();
  };

  const handleDelete = async (post: any) => {
    if (!window.confirm(`Delete "${post.title}" permanently?`)) return;
    await fetch(`${API_BASE}/feed/admin/${post.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    loadPosts();
  };

  const filtered = posts.filter((p) => {
    if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
    if (statusFilter !== 'All' && p.status !== statusFilter) return false;
    if (langFilter !== 'All' && (p.language || 'mr') !== langFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      if (!String(p.title || '').toLowerCase().includes(q) && !String(p.shortDescription || '').toLowerCase().includes(q)) {
        return false;
      }
    }
    return true;
  });

  const totalCount = posts.length;
  const publishedCount = posts.filter((p) => p.status === 'PUBLISHED').length;
  const draftCount = posts.filter((p) => p.status === 'DRAFT').length;
  const scheduledCount = posts.filter((p) => p.status === 'SCHEDULED').length;

  return (
    <AdminLayout>
      <div className="p-6 max-w-7xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-amber-600" />
              Content Management → Feed Management
            </h1>
            <p className="text-sm text-slate-500">
              Create, edit, publish, schedule, and manage DevSutra Customer Feed posts.
            </p>
          </div>
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 bg-teal-700 hover:bg-teal-800 text-white px-4 py-2.5 rounded-lg text-sm font-semibold"
          >
            <Plus className="w-4 h-4" /> Add New Post
          </button>
        </div>

        {message && (
          <div className="mb-4 px-4 py-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-sm flex justify-between">
            <span>{message}</span>
            <button onClick={() => setMessage(null)} className="font-bold">×</button>
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-xl border p-4">
            <div className="text-xs text-slate-500 flex items-center gap-1"><FileText className="w-3.5 h-3.5" /> Total Posts</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{totalCount}</div>
          </div>
          <div className="bg-white rounded-xl border p-4">
            <div className="text-xs text-emerald-600 flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> Published</div>
            <div className="text-2xl font-bold text-emerald-700 mt-1">{publishedCount}</div>
          </div>
          <div className="bg-white rounded-xl border p-4">
            <div className="text-xs text-amber-600 flex items-center gap-1"><Eye className="w-3.5 h-3.5" /> Drafts</div>
            <div className="text-2xl font-bold text-amber-700 mt-1">{draftCount}</div>
          </div>
          <div className="bg-white rounded-xl border p-4">
            <div className="text-xs text-blue-600 flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> Scheduled</div>
            <div className="text-2xl font-bold text-blue-700 mt-1">{scheduledCount}</div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl border p-4 mb-6 flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search feed posts..."
              className="w-full pl-9 pr-3 py-2 border rounded-lg text-sm"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="border rounded-lg px-3 py-2 text-sm"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border rounded-lg px-3 py-2 text-sm"
          >
            <option value="All">All Status</option>
            <option value="PUBLISHED">Published</option>
            <option value="DRAFT">Draft</option>
            <option value="SCHEDULED">Scheduled</option>
          </select>
          <select
            value={langFilter}
            onChange={(e) => setLangFilter(e.target.value)}
            className="border rounded-lg px-3 py-2 text-sm"
          >
            <option value="All">All Languages</option>
            <option value="mr">Marathi</option>
            <option value="hi">Hindi</option>
            <option value="en">English</option>
          </select>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl border overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">Loading feed posts...</div>
          ) : filtered.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No feed posts found. Click &ldquo;Add New Post&rdquo; to publish content to Customer Feed.
            </div>
          ) : (
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b text-slate-600">
                <tr>
                  <th className="p-3">Title</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Language</th>
                  <th className="p-3">Publish Date</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filtered.map((post) => (
                  <tr key={post.id} className="hover:bg-slate-50">
                    <td className="p-3 font-medium text-slate-900">{post.title}</td>
                    <td className="p-3 text-slate-600">{post.category}</td>
                    <td className="p-3 uppercase text-xs font-semibold text-slate-500">{post.language || 'mr'}</td>
                    <td className="p-3 text-slate-500">{post.publishedAt}</td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                          post.status === 'PUBLISHED'
                            ? 'bg-emerald-100 text-emerald-700'
                            : post.status === 'SCHEDULED'
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {post.status}
                      </span>
                    </td>
                    <td className="p-3 text-right space-x-2">
                      <button
                        onClick={() => handleTogglePublish(post)}
                        className="text-xs font-semibold text-teal-700 hover:underline"
                      >
                        {post.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                      </button>
                      <button onClick={() => openEdit(post)} className="text-slate-600 hover:text-slate-900 inline-flex">
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleDelete(post)} className="text-red-600 hover:text-red-800 inline-flex">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Add / Edit Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
              <h2 className="text-lg font-bold mb-4">
                {editingPost ? 'Edit Feed Post' : 'Add New Feed Post'}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="md:col-span-2">
                  <label className="text-xs font-semibold text-slate-600">Post Title *</label>
                  <input
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2 text-sm mt-1"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Category *</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2 text-sm mt-1"
                  >
                    {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Language</label>
                  <select
                    value={form.language}
                    onChange={(e) => setForm({ ...form, language: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2 text-sm mt-1"
                  >
                    <option value="mr">Marathi</option>
                    <option value="hi">Hindi</option>
                    <option value="en">English</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Author Name</label>
                  <input
                    value={form.author}
                    onChange={(e) => setForm({ ...form, author: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2 text-sm mt-1"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600">Publish Date</label>
                  <input
                    type="date"
                    value={form.publishedAt}
                    onChange={(e) => setForm({ ...form, publishedAt: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2 text-sm mt-1"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="text-xs font-semibold text-slate-600">Cover Image (Upload or URL)</label>
                  <div className="flex flex-wrap items-center gap-2 mt-1">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => setForm((prev) => ({ ...prev, coverImage: String(reader.result || '') }));
                        reader.readAsDataURL(file);
                      }}
                      className="text-xs"
                    />
                  </div>
                  <input
                    value={form.coverImage}
                    onChange={(e) => setForm({ ...form, coverImage: e.target.value })}
                    placeholder="Or paste image URL (https://...)"
                    className="w-full border rounded-lg px-3 py-2 text-sm mt-1"
                  />
                  {form.coverImage ? (
                    <img src={form.coverImage} alt="Preview" className="mt-2 h-24 w-40 object-cover rounded-lg border" />
                  ) : null}
                </div>
                <div className="md:col-span-2">
                  <label className="text-xs font-semibold text-slate-600">Short Description *</label>
                  <textarea
                    rows={2}
                    value={form.shortDescription}
                    onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2 text-sm mt-1"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="text-xs font-semibold text-slate-600">Full Content *</label>
                  <textarea
                    rows={5}
                    value={form.content}
                    onChange={(e) => setForm({ ...form, content: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2 text-sm mt-1"
                  />
                </div>
              </div>
              <div className="flex flex-wrap justify-end gap-2 mt-5">
                <button
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-lg border text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleSave('DRAFT')}
                  className="px-4 py-2 rounded-lg bg-amber-100 text-amber-900 text-sm font-semibold"
                >
                  Save as Draft
                </button>
                <button
                  onClick={() => handleSave('PUBLISHED')}
                  className="px-4 py-2 rounded-lg bg-teal-700 text-white text-sm font-semibold"
                >
                  Publish Now
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
