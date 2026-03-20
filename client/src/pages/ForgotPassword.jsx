import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { HiMail, HiArrowLeft, HiCheckCircle } from 'react-icons/hi';

export default function ForgotPassword() {
  const [email, setEmail]     = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent]       = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return toast.error('Enter your email');
    setLoading(true);
    try {
      await api.post('/auth/forgot-password', { email });
      setSent(true);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Error sending email');
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background: '#0d0d0d' }}>
      <div className="w-full max-w-sm">
        <div className="card p-7" style={{ animation: 'slideUp 0.3s ease' }}>
          {sent ? (
            <div className="text-center py-4">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl mb-5"
                style={{ background: 'rgba(52,211,153,0.1)', border: '1px solid rgba(52,211,153,0.2)' }}>
                <HiCheckCircle className="w-7 h-7 text-green-400" />
              </div>
              <h1 className="text-xl font-black mb-2">Check your email</h1>
              <p className="text-white/40 text-sm mb-6">We sent a reset link to <span className="text-white">{email}</span></p>
              <Link to="/login" className="btn-primary inline-flex w-full justify-center">Back to Login</Link>
            </div>
          ) : (
            <>
              <div className="text-center mb-7">
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl mb-5"
                  style={{ background: 'rgba(255,45,85,0.1)', border: '1px solid rgba(255,45,85,0.2)' }}>
                  <HiMail className="w-7 h-7 text-brand" />
                </div>
                <h1 className="text-2xl font-black">Forgot Password</h1>
                <p className="text-white/40 text-sm mt-2">Enter your email to receive a reset link</p>
              </div>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="relative">
                  <HiMail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/25 pointer-events-none" />
                  <input type="email" placeholder="Your email address" className="input pl-11"
                    value={email} onChange={e => setEmail(e.target.value)} required />
                </div>
                <button type="submit" disabled={loading} className="btn-primary w-full h-11">
                  {loading ? <span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Sending...</span> : 'Send Reset Link'}
                </button>
              </form>
            </>
          )}
          <Link to="/login" className="flex items-center justify-center gap-1 text-sm text-white/30 hover:text-white transition-colors mt-5">
            <HiArrowLeft className="w-4 h-4" /> Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
}
