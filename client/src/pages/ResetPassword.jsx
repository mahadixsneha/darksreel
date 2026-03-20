import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { HiLockClosed, HiEye, HiEyeOff } from 'react-icons/hi';

export default function ResetPassword() {
  const { token } = useParams();
  const navigate  = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm]   = useState('');
  const [showPwd, setShowPwd]   = useState(false);
  const [loading, setLoading]   = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirm) return toast.error('Passwords do not match');
    if (password.length < 6)  return toast.error('Minimum 6 characters');
    setLoading(true);
    try {
      await api.put(`/auth/reset-password/${token}`, { password });
      toast.success('Password reset! Please login.');
      navigate('/login');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Link expired. Request a new one.');
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background: '#0d0d0d' }}>
      <div className="w-full max-w-sm">
        <div className="card p-7" style={{ animation: 'slideUp 0.3s ease' }}>
          <div className="text-center mb-7">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl mb-5"
              style={{ background: 'rgba(255,45,85,0.1)', border: '1px solid rgba(255,45,85,0.2)' }}>
              <HiLockClosed className="w-7 h-7 text-brand" />
            </div>
            <h1 className="text-2xl font-black">New Password</h1>
            <p className="text-white/40 text-sm mt-2">Create a strong new password</p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="relative">
              <HiLockClosed className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/25 pointer-events-none" />
              <input type={showPwd ? 'text' : 'password'} placeholder="New password" className="input pl-11 pr-12"
                value={password} onChange={e => setPassword(e.target.value)} required />
              <button type="button" onClick={() => setShowPwd(v => !v)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-white/30 hover:text-white transition-colors">
                {showPwd ? <HiEyeOff className="w-4 h-4" /> : <HiEye className="w-4 h-4" />}
              </button>
            </div>
            <div className="relative">
              <HiLockClosed className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/25 pointer-events-none" />
              <input type="password" placeholder="Confirm password" className="input pl-11"
                value={confirm} onChange={e => setConfirm(e.target.value)} required />
            </div>
            {password && confirm && password !== confirm && <p className="text-red-400 text-xs">Passwords do not match</p>}
            <button type="submit" disabled={loading || (!!confirm && password !== confirm)} className="btn-primary w-full h-11 mt-1">
              {loading ? <span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Resetting...</span> : 'Reset Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
