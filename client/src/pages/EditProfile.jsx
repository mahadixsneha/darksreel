import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { HiCamera, HiGlobe, HiLockClosed, HiUser, HiIdentification } from 'react-icons/hi';

export default function EditProfile() {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    fullName:  user?.fullName  || '',
    bio:       user?.bio       || '',
    website:   user?.website   || '',
    isPrivate: user?.isPrivate || false,
  });
  const [avatar, setAvatar]             = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [cover, setCover]               = useState(null);
  const [coverPreview, setCoverPreview] = useState(null);
  const [loading, setLoading]           = useState(false);

  const set = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }));

  const handleAvatar = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 10 * 1024 * 1024) return toast.error('Avatar must be under 10MB');
    setAvatar(f);
    setAvatarPreview(URL.createObjectURL(f));
  };

  const handleCover = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 20 * 1024 * 1024) return toast.error('Cover must be under 20MB');
    setCover(f);
    setCoverPreview(URL.createObjectURL(f));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (avatar) fd.append('avatar', avatar);
      if (cover)  fd.append('coverImage', cover);
      const { data } = await api.put('/users/profile', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      updateUser(data.user);
      toast.success('Profile updated!');
      navigate(`/profile/${data.user.username}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    } finally { setLoading(false); }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      <h1 className="text-xl font-bold mb-5">Edit Profile</h1>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Cover */}
        <div className="relative h-36 rounded-2xl overflow-hidden" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
          {coverPreview || user?.coverImage
            ? <img src={coverPreview || user.coverImage} alt="" className="w-full h-full object-cover" />
            : <div className="w-full h-full" style={{ background: 'linear-gradient(135deg,rgba(255,45,85,0.08),transparent)' }} />
          }
          <label className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 hover:opacity-100 cursor-pointer transition-opacity rounded-2xl">
            <div className="flex items-center gap-2 text-white text-sm font-medium">
              <HiCamera className="w-5 h-5" /> Change Cover
            </div>
            <input type="file" accept="image/*" className="hidden" onChange={handleCover} />
          </label>
        </div>

        {/* Avatar */}
        <div className="flex items-end gap-4 -mt-8 px-2">
          <div className="relative w-20 h-20 flex-shrink-0">
            <img src={avatarPreview || user?.avatar} alt=""
              className="w-20 h-20 rounded-full object-cover border-4 border-[#0d0d0d]" />
            <label className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-full opacity-0 hover:opacity-100 cursor-pointer transition-opacity">
              <HiCamera className="w-5 h-5 text-white" />
              <input type="file" accept="image/*" className="hidden" onChange={handleAvatar} />
            </label>
          </div>
          <div className="mb-1">
            <p className="font-semibold text-sm">{user?.username}</p>
            <p className="text-xs text-white/30">Tap photo to change</p>
          </div>
        </div>

        <div className="card p-5 space-y-4">
          {[
            { k: 'fullName', icon: HiIdentification, placeholder: 'Your full name',       label: 'Full Name',    type: 'text' },
            { k: 'website',  icon: HiGlobe,          placeholder: 'https://example.com',  label: 'Website',      type: 'url' },
          ].map(({ k, icon: Icon, placeholder, label, type }) => (
            <div key={k}>
              <label className="text-xs text-white/30 uppercase tracking-wide mb-1.5 block">{label}</label>
              <div className="relative">
                <Icon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/25 pointer-events-none" />
                <input type={type} placeholder={placeholder} className="input pl-11" value={form[k]} onChange={set(k)} />
              </div>
            </div>
          ))}

          <div>
            <label className="text-xs text-white/30 uppercase tracking-wide mb-1.5 block">Bio</label>
            <textarea placeholder="Write a short bio..." className="input resize-none text-sm" rows={3}
              maxLength={150} value={form.bio} onChange={set('bio')} />
            <p className="text-xs text-white/20 text-right mt-1">{form.bio.length}/150</p>
          </div>

          <div className="flex items-center justify-between py-1">
            <div className="flex items-center gap-3">
              <HiLockClosed className="w-4 h-4 text-white/30" />
              <div>
                <p className="text-sm font-medium">Private Account</p>
                <p className="text-xs text-white/25">Only followers can see your posts</p>
              </div>
            </div>
            <button type="button" onClick={() => setForm(p => ({ ...p, isPrivate: !p.isPrivate }))}
              className="relative w-11 h-6 rounded-full transition-colors flex-shrink-0"
              style={{ background: form.isPrivate ? '#ff2d55' : 'rgba(255,255,255,0.1)' }}>
              <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${form.isPrivate ? 'translate-x-6' : 'translate-x-1'}`} />
            </button>
          </div>
        </div>

        <button type="submit" disabled={loading} className="btn-primary w-full h-12 text-sm">
          {loading
            ? <span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Saving...</span>
            : 'Save Changes'
          }
        </button>
      </form>
    </div>
  );
}
