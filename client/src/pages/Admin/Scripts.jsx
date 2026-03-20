import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import api from '../../utils/api';
import toast from 'react-hot-toast';
import { HiPlus, HiTrash, HiPencil, HiCode, HiX } from 'react-icons/hi';

const blank = { name: '', code: '', type: 'js', placement: 'footer', isActive: true };

export default function AdminScripts() {
  const qc = useQueryClient();
  const [form, setForm]       = useState(blank);
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const { data } = useQuery({ queryKey: ['admin-scripts'], queryFn: () => api.get('/admin/scripts').then(r => r.data) });

  const submit = async (e) => {
    e.preventDefault();
    try {
      if (editing) { await api.put(`/admin/scripts/${editing}`, form); toast.success('Script updated'); }
      else { await api.post('/admin/scripts', form); toast.success('Script created!'); }
      qc.invalidateQueries({ queryKey: ['admin-scripts'] });
      setForm(blank); setEditing(null); setShowForm(false);
    } catch (err) { toast.error(err.response?.data?.message || 'Error'); }
  };

  const deleteScript = async (id) => {
    if (!confirm('Delete this script?')) return;
    await api.delete(`/admin/scripts/${id}`);
    qc.invalidateQueries({ queryKey: ['admin-scripts'] });
    toast.success('Deleted');
  };

  const openEdit = (s) => {
    setForm({ name: s.name, code: s.code, type: s.type, placement: s.placement, isActive: s.isActive });
    setEditing(s._id); setShowForm(true);
  };

  const f = k => ({ value: form[k], onChange: e => setForm(p => ({ ...p, [k]: e.target.value })) });

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto mt-14 md:mt-0">
      <div className="flex items-center gap-2 mb-5">
        <HiCode className="w-5 h-5 text-brand" />
        <h1 className="text-xl md:text-2xl font-black">Scripts</h1>
        <button onClick={() => { setForm(blank); setEditing(null); setShowForm(true); }}
          className="ml-auto btn-primary text-sm px-4 py-2 flex items-center gap-1.5">
          <HiPlus className="w-4 h-4" /> New Script
        </button>
      </div>

      <div className="space-y-3">
        {data?.scripts?.map(s => (
          <div key={s._id} className="card p-4 flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${s.isActive ? 'bg-brand/10' : 'bg-white/5'}`}>
              <HiCode className={`w-4 h-4 ${s.isActive ? 'text-brand' : 'text-gray-600'}`} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm">{s.name}</p>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-xs text-gray-500 bg-white/5 px-2 py-0.5 rounded-full">{s.type}</span>
                <span className="text-xs text-gray-500 bg-white/5 px-2 py-0.5 rounded-full capitalize">{s.placement}</span>
                {!s.isActive && <span className="text-xs text-gray-600">Inactive</span>}
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button onClick={() => openEdit(s)} className="p-2 text-gray-500 hover:text-white rounded-lg hover:bg-white/5"><HiPencil className="w-4 h-4" /></button>
              <button onClick={() => deleteScript(s._id)} className="p-2 text-gray-500 hover:text-red-400 rounded-lg hover:bg-red-400/10"><HiTrash className="w-4 h-4" /></button>
            </div>
          </div>
        ))}
        {!data?.scripts?.length && (
          <div className="text-center py-16 text-gray-600">
            <HiCode className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p>No scripts yet</p>
          </div>
        )}
      </div>

      
        {showForm && (
          <div style={{ animation: 'fadeIn 0.2s ease' }}
            className="fixed inset-0 bg-black/70 z-50 flex items-end md:items-center justify-center p-4"
            onClick={() => setShowForm(false)}>
            <div style={{ animation: 'drawerUp 0.35s cubic-bezier(0.22,1,0.36,1)' }}
              className="bg-[#111] border border-white/5 rounded-2xl p-5 w-full max-w-lg max-h-[85vh] overflow-y-auto"
              onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold">{editing ? 'Edit Script' : 'New Script'}</h2>
                <button onClick={() => setShowForm(false)} className="text-gray-500 hover:text-white p-1"><HiX className="w-5 h-5" /></button>
              </div>
              <form onSubmit={submit} className="space-y-3">
                <input placeholder="Script Name" className="input" required {...f('name')} />
                <div className="grid grid-cols-2 gap-2">
                  <select className="input" {...f('type')}><option value="js">JavaScript</option><option value="html">HTML</option></select>
                  <select className="input" {...f('placement')}>
                    {['header','footer','home','explore','profile','reels','all'].map(p => <option key={p} value={p} className="capitalize">{p}</option>)}
                  </select>
                </div>
                <textarea placeholder="Script code..." className="input resize-none h-40 font-mono text-xs" required {...f('code')} />
                <label className="flex items-center gap-3 cursor-pointer">
                  <button type="button" onClick={() => setForm(p => ({ ...p, isActive: !p.isActive }))}
                    className={`relative w-10 h-5 rounded-full transition-colors ${form.isActive ? 'bg-brand' : 'bg-white/10'}`}>
                    <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${form.isActive ? 'translate-x-5' : 'translate-x-0.5'}`} />
                  </button>
                  <span className="text-sm">Active</span>
                </label>
                <button type="submit" className="btn-primary w-full h-11">{editing ? 'Update' : 'Create Script'}</button>
              </form>
            </div>
          </div>
        )}
      
    </div>
  );
}
