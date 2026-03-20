import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { HiMoon, HiSun, HiLockClosed, HiUser, HiEye, HiEyeOff, HiCheckCircle } from 'react-icons/hi';

export default function Settings() {
  const { user, updateUser } = useAuth();
  const [pwForm, setPwForm]  = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [showPw, setShowPw]  = useState({ current: false, new: false, confirm: false });
  const [loading, setLoading] = useState(false);
  const [pwSuccess, setPwSuccess] = useState(false);

  const handleTheme = async (theme) => {
    document.documentElement.classList.remove('dark', 'light');
    document.documentElement.classList.add(theme);
    try {
      await api.put('/users/profile', { theme });
      updateUser({ theme });
      toast.success(`${theme === 'dark' ? 'Dark' : 'Light'} mode`);
    } catch { toast.error('Could not save theme'); }
  };

  const handleChangePwd = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirm) return toast.error('Passwords do not match');
    if (pwForm.newPassword.length < 6) return toast.error('Min 6 characters');
    if (pwForm.currentPassword === pwForm.newPassword) return toast.error('New password must be different');
    setLoading(true);
    try {
      await api.put('/users/change-password', { currentPassword: pwForm.currentPassword, newPassword: pwForm.newPassword });
      toast.success('Password changed!');
      setPwForm({ currentPassword: '', newPassword: '', confirm: '' });
      setPwSuccess(true);
      setTimeout(() => setPwSuccess(false), 3000);
    } catch (err) { toast.error(err.response?.data?.message || 'Incorrect current password'); }
    finally { setLoading(false); }
  };

  const toggle = (k) => setShowPw(p => ({ ...p, [k]: !p[k] }));

  return (
    <div className="max-w-lg mx-auto px-4 py-6 space-y-4">
      <h1 className="text-xl font-bold">Settings</h1>

      {/* Theme */}
      <div className="card p-5">
        <h2 className="font-semibold mb-4 flex items-center gap-2 text-sm uppercase tracking-wide text-white/50">
          Appearance
        </h2>
        <div className="grid grid-cols-2 gap-3">
          {[
            { value: 'dark',  label: 'Dark',  icon: HiMoon },
            { value: 'light', label: 'Light', icon: HiSun },
          ].map(({ value, label, icon: Icon }) => (
            <button key={value} onClick={() => handleTheme(value)}
              className="flex items-center gap-3 p-4 rounded-2xl border transition-all"
              style={{
                border: user?.theme === value ? '1px solid rgba(255,45,85,0.4)' : '1px solid rgba(255,255,255,0.06)',
                background: user?.theme === value ? 'rgba(255,45,85,0.08)' : 'rgba(255,255,255,0.02)',
              }}>
              <Icon className={`w-5 h-5 ${user?.theme === value ? 'text-brand' : 'text-white/40'}`} />
              <span className={`text-sm font-medium ${user?.theme === value ? 'text-white' : 'text-white/50'}`}>{label} Mode</span>
              {user?.theme === value && <span className="ml-auto w-2 h-2 rounded-full bg-brand" />}
            </button>
          ))}
        </div>
      </div>

      {/* Password */}
      <div className="card p-5">
        <h2 className="font-semibold mb-4 flex items-center gap-2 text-sm uppercase tracking-wide text-white/50">
          <HiLockClosed className="w-4 h-4" /> Change Password
        </h2>
        {pwSuccess ? (
          <div className="flex items-center gap-3 py-4">
            <HiCheckCircle className="w-6 h-6 text-green-400" />
            <span className="text-green-400 text-sm font-medium">Password updated successfully!</span>
          </div>
        ) : (
          <form onSubmit={handleChangePwd} className="space-y-3">
            {[
              { field: 'currentPassword', placeholder: 'Current password',     k: 'current' },
              { field: 'newPassword',     placeholder: 'New password (min 6)', k: 'new' },
              { field: 'confirm',         placeholder: 'Confirm new password', k: 'confirm' },
            ].map(({ field, placeholder, k }) => (
              <div key={field} className="relative">
                <input type={showPw[k] ? 'text' : 'password'} placeholder={placeholder}
                  className="input pr-12" value={pwForm[field]}
                  onChange={e => setPwForm(p => ({ ...p, [field]: e.target.value }))} required />
                <button type="button" onClick={() => toggle(k)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-white/30 hover:text-white transition-colors">
                  {showPw[k] ? <HiEyeOff className="w-4 h-4" /> : <HiEye className="w-4 h-4" />}
                </button>
              </div>
            ))}
            {pwForm.newPassword && pwForm.confirm && pwForm.newPassword !== pwForm.confirm && (
              <p className="text-red-400 text-xs">Passwords do not match</p>
            )}
            <button type="submit" disabled={loading} className="btn-primary w-full h-11 text-sm">
              {loading ? <span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Updating...</span> : 'Update Password'}
            </button>
          </form>
        )}
      </div>

      {/* Account Info */}
      <div className="card p-5">
        <h2 className="font-semibold mb-4 flex items-center gap-2 text-sm uppercase tracking-wide text-white/50">
          <HiUser className="w-4 h-4" /> Account Info
        </h2>
        <div className="space-y-0">
          {[
            { label: 'Username', value: user?.username },
            { label: 'Email',    value: user?.email },
            { label: 'Role',     value: user?.role?.replace('_',' '), accent: true },
            { label: 'Verified', value: user?.isEmailVerified ? 'Yes' : 'No', color: user?.isEmailVerified ? 'text-green-400' : 'text-yellow-400' },
          ].map(({ label, value, accent, color }) => (
            <div key={label} className="flex items-center justify-between py-3"
              style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
              <span className="text-sm text-white/40">{label}</span>
              <span className={`text-sm font-medium capitalize ${accent ? 'text-brand' : color || 'text-white'}`}>{value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
