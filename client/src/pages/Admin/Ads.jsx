import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import api from '../../utils/api';
import toast from 'react-hot-toast';
import { HiPlus, HiTrash, HiPencil, HiSpeakerphone, HiX } from 'react-icons/hi';

const blank = { title: '', type: 'banner', content: '', placement: 'feed', frequency: 5, isActive: true };

export default function AdminAds() {
  const qc = useQueryClient();
  const [form, setForm]     = useState(blank);
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const { data } = useQuery({ queryKey: ['admin-ads'], queryFn: () => api.get('/admin/ads').then(r => r.data) });
  const { data: analytics } = useQuery({ queryKey: ['ads-analytics'], queryFn: () => api.get('/admin/ads-analytics').then(r => r.data) });

  const submit = async (e) => {
    e.preventDefault();
    try {
      if (editing) { await api.put(`/admin/ads/${editing}`, form); toast.success('Ad updated'); }
      else { await api.post('/admin/ads', form); toast.success('Ad created!'); }
      qc.invalidateQueries({ queryKey: ['admin-ads', 'ads-analytics'] });
      setForm(blank); setEditing(null); setShowForm(false);
    } catch (err) { toast.error(err.response?.data?.message || 'Error'); }
  };

  const deleteAd = async (id) => {
    if (!confirm('Delete this ad?')) return;
    await api.delete(`/admin/ads/${id}`);
    qc.invalidateQueries({ queryKey: ['admin-ads'] });
    toast.success('Ad deleted');
  };

  const toggleAd = async (id, isActive) => {
    await api.put(`/admin/ads/${id}`, { isActive: !isActive });
    qc.invalidateQueries({ queryKey: ['admin-ads'] });
  };

  const openEdit = (ad) => {
    setForm({ title: ad.title, type: ad.type, content: ad.content, placement: ad.placement, frequency: ad.frequency, isActive: ad.isActive });
    setEditing(ad._id); setShowForm(true);
  };

  const f = k => ({ value: form[k], onChange: e => setForm(p => ({ ...p, [k]: e.target.value })) });

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto mt-14 md:mt-0">
      <div className="flex items-center gap-2 mb-5">
        <HiSpeakerphone className="w-5 h-5 text-brand" />
        <h1 className="text-xl md:text-2xl font-black">Ads Management</h1>
        <button onClick={() => { setForm(blank); setEditing(null); setShowForm(true); }}
          className="ml-auto btn-primary text-sm px-4 py-2 flex items-center gap-1.5">
          <HiPlus className="w-4 h-4" /> New Ad
        </button>
      </div>

      {/* Analytics */}
      {analytics && (
        <div className="grid grid-cols-3 gap-3 mb-5">
          {[
            { label: 'Impressions', value: analytics.totalImpressions?.toLocaleString() || '0' },
            { label: 'Clicks', value: analytics.totalClicks?.toLocaleString() || '0' },
            { label: 'CTR', value: `${analytics.ctr || 0}%`, accent: true },
          ].map(({ label, value, accent }) => (
            <div key={label} className="card p-3 md:p-4 text-center">
              <p className={`text-xl md:text-2xl font-black ${accent ? 'text-brand' : ''}`}>{value}</p>
              <p className="text-xs text-gray-500 mt-0.5">{label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Ads list */}
      <div className="space-y-3">
        {data?.ads?.map(ad => (
          <div key={ad._id} className="card p-4">
            <div className="flex items-start gap-3">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${ad.isActive ? 'bg-brand/10' : 'bg-white/5'}`}>
                <HiSpeakerphone className={`w-4 h-4 ${ad.isActive ? 'text-brand' : 'text-gray-600'}`} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-semibold text-sm">{ad.title}</p>
                  <span className="text-xs text-gray-500 bg-white/5 px-2 py-0.5 rounded-full capitalize">{ad.type}</span>
                  <span className="text-xs text-gray-500 bg-white/5 px-2 py-0.5 rounded-full capitalize">{ad.placement}</span>
                </div>
                <div className="flex items-center gap-4 mt-1 text-xs text-gray-600">
                  <span>{ad.impressions?.toLocaleString()} views</span>
                  <span>{ad.clicks?.toLocaleString()} clicks</span>
                </div>
              </div>
              <div className="flex items-center gap-1 flex-shrink-0">
                <button onClick={() => toggleAd(ad._id, ad.isActive)}
                  className={`relative w-9 h-5 rounded-full transition-colors ${ad.isActive ? 'bg-brand' : 'bg-white/10'}`}>
                  <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${ad.isActive ? 'translate-x-4' : 'translate-x-0.5'}`} />
                </button>
                <button onClick={() => openEdit(ad)} className="p-2 text-gray-500 hover:text-white rounded-lg hover:bg-white/5 transition-colors"><HiPencil className="w-4 h-4" /></button>
                <button onClick={() => deleteAd(ad._id)} className="p-2 text-gray-500 hover:text-red-400 rounded-lg hover:bg-red-400/10 transition-colors"><HiTrash className="w-4 h-4" /></button>
              </div>
            </div>
          </div>
        ))}
        {!data?.ads?.length && (
          <div className="text-center py-16 text-gray-600">
            <HiSpeakerphone className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p>No ads yet</p>
          </div>
        )}
      </div>

      {/* Create/Edit modal */}
      
        {showForm && (
          <div style={{ animation: 'fadeIn 0.2s ease' }}
            className="fixed inset-0 bg-black/70 z-50 flex items-end md:items-center justify-center p-4"
            onClick={() => setShowForm(false)}>
            <div style={{ animation: 'drawerUp 0.35s cubic-bezier(0.22,1,0.36,1)' }}
              className="bg-[#111] border border-white/5 rounded-2xl p-5 w-full max-w-lg max-h-[85vh] overflow-y-auto"
              onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold">{editing ? 'Edit Ad' : 'New Ad'}</h2>
                <button onClick={() => setShowForm(false)} className="text-gray-500 hover:text-white p-1"><HiX className="w-5 h-5" /></button>
              </div>
              <form onSubmit={submit} className="space-y-3">
                <input placeholder="Ad Title" className="input" required {...f('title')} />
                <div className="grid grid-cols-2 gap-2">
                  <select className="input" {...f('type')}>
                    {['banner','popup','video','native'].map(t => <option key={t} value={t} className="capitalize">{t}</option>)}
                  </select>
                  <select className="input" {...f('placement')}>
                    {['feed','reels','explore','profile','header','footer'].map(p => <option key={p} value={p} className="capitalize">{p}</option>)}
                  </select>
                </div>
                <textarea placeholder="Ad Content (HTML / embed code)" className="input resize-none h-28 font-mono text-xs" required {...f('content')} />
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs text-gray-500 mb-1 block">Show every N posts</label>
                    <input type="number" min="1" max="20" className="input" {...f('frequency')} />
                  </div>
                  <div className="flex flex-col justify-end">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <button type="button" onClick={() => setForm(p => ({ ...p, isActive: !p.isActive }))}
                        className={`relative w-10 h-5 rounded-full transition-colors ${form.isActive ? 'bg-brand' : 'bg-white/10'}`}>
                        <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${form.isActive ? 'translate-x-5' : 'translate-x-0.5'}`} />
                      </button>
                      <span className="text-sm">Active</span>
                    </label>
                  </div>
                </div>
                <button type="submit" className="btn-primary w-full h-11">{editing ? 'Update Ad' : 'Create Ad'}</button>
              </form>
            </div>
          </div>
        )}
      
    </div>
  );
}
