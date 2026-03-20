import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { HiMail } from 'react-icons/hi';

export default function VerifyEmail() {
  const { fetchMe } = useAuth();
  const navigate    = useNavigate();
  const [otp, setOtp]         = useState('');
  const [loading, setLoading] = useState(false);

  const handleVerify = async (e) => {
    e.preventDefault();
    if (otp.length !== 6) return toast.error('Enter the 6-digit code');
    setLoading(true);
    try {
      await api.post('/auth/verify-email', { otp });
      await fetchMe();
      toast.success('Email verified!');
      navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid or expired code');
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background: '#0d0d0d' }}>
      <div className="w-full max-w-sm">
        <div className="card p-8 text-center" style={{ animation: 'slideUp 0.3s ease' }}>
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl mb-5"
            style={{ background: 'rgba(255,45,85,0.1)', border: '1px solid rgba(255,45,85,0.2)' }}>
            <HiMail className="w-7 h-7 text-brand" />
          </div>
          <h1 className="text-2xl font-black mb-2">Verify Email</h1>
          <p className="text-white/40 text-sm mb-6">Enter the 6-digit code sent to your email</p>
          <form onSubmit={handleVerify} className="space-y-4">
            <input
              type="text" inputMode="numeric" placeholder="000000"
              className="input text-center text-2xl tracking-[0.5em] font-bold"
              maxLength={6} value={otp}
              onChange={e => setOtp(e.target.value.replace(/\D/g, ''))} required
            />
            <button type="submit" disabled={loading || otp.length !== 6} className="btn-primary w-full h-11">
              {loading ? <span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Verifying...</span> : 'Verify Email'}
            </button>
          </form>
          <button onClick={() => api.post('/auth/resend-otp').then(() => toast.success('Code sent!')).catch(() => toast.error('Could not resend'))}
            className="mt-4 text-sm text-brand hover:text-brand/80 transition-colors">
            Resend Code
          </button>
          <p className="text-xs text-white/20 mt-4">
            Skip for now —{' '}
            <button onClick={() => navigate('/')} className="text-white/30 hover:text-white transition-colors">Go Home</button>
          </p>
        </div>
      </div>
    </div>
  );
}
