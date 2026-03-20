import { useState, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { HiX, HiFilm, HiUpload, HiPlay } from 'react-icons/hi';

export default function ReelUploadModal({ onClose }) {
  const [file, setFile]         = useState(null);
  const [preview, setPreview]   = useState(null);
  const [caption, setCaption]   = useState('');
  const [audioName, setAudioName] = useState('');
  const [loading, setLoading]   = useState(false);
  const [progress, setProgress] = useState(0);
  const fileRef = useRef(null);
  const qc      = useQueryClient();

  const handleFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.type.startsWith('video/')) {
      toast.error('Please select a video file (MP4, MOV, etc.)');
      return;
    }
    if (f.size > 100 * 1024 * 1024) {
      toast.error('Video must be under 100MB');
      return;
    }
    setFile(f);
    setPreview(URL.createObjectURL(f));
    e.target.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) return toast.error('Select a video first');
    setLoading(true);
    setProgress(1);
    try {
      const fd = new FormData();
      fd.append('video', file);
      fd.append('caption', caption);
      if (audioName.trim()) fd.append('audioName', audioName.trim());

      await api.post('/reels', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 4 * 60 * 1000, // 4 minute timeout
        onUploadProgress: (ev) => {
          if (ev.total) {
            setProgress(Math.round((ev.loaded * 100) / ev.total));
          }
        },
      });

      toast.success('Reel uploaded!');
      qc.invalidateQueries({ queryKey: ['reels'] });
      onClose();
    } catch (err) {
      const msg = err?.response?.data?.message
        || (err?.code === 'ECONNABORTED' ? 'Upload timed out. Try a smaller video.' : null)
        || 'Upload failed. Check your connection and try again.';
      toast.error(msg);
    } finally {
      setLoading(false);
      setProgress(0);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
      style={{ background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)' }}
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl overflow-hidden"
        style={{
          background: '#141414',
          border: '1px solid rgba(255,255,255,0.07)',
          maxHeight: '92vh',
          overflowY: 'auto',
          animation: 'drawerUp 0.35s cubic-bezier(0.22,1,0.36,1)',
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 sticky top-0 z-10"
          style={{ background: '#141414', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          <div className="flex items-center gap-2">
            <div style={{ width: 32, height: 32, borderRadius: 10, background: 'rgba(255,45,85,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <HiFilm style={{ width: 16, height: 16, color: '#ff2d55' }} />
            </div>
            <h2 className="font-bold text-base">Upload Reel</h2>
          </div>
          <button onClick={onClose}
            style={{ width: 32, height: 32, borderRadius: 10, background: 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'rgba(255,255,255,0.5)', border: 'none', cursor: 'pointer' }}>
            <HiX style={{ width: 16, height: 16 }} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-3">

          {/* Video selector */}
          {!file ? (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              style={{
                width: '100%',
                border: '2px dashed rgba(255,255,255,0.1)',
                borderRadius: 20,
                padding: '40px 20px',
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12,
                background: 'transparent', cursor: 'pointer',
                transition: 'border-color 0.2s, background 0.2s',
              }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(255,45,85,0.4)'; e.currentTarget.style.background = 'rgba(255,45,85,0.04)'; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)'; e.currentTarget.style.background = 'transparent'; }}
            >
              <div style={{ width: 56, height: 56, borderRadius: 16, background: 'rgba(255,45,85,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <HiUpload style={{ width: 24, height: 24, color: '#ff2d55' }} />
              </div>
              <div style={{ textAlign: 'center' }}>
                <p style={{ color: '#fff', fontWeight: 600, fontSize: 15, margin: 0 }}>Tap to select video</p>
                <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: 12, marginTop: 4 }}>MP4, MOV — max 100MB</p>
              </div>
            </button>
          ) : (
            <div style={{ position: 'relative', borderRadius: 16, overflow: 'hidden', background: '#000' }}>
              <video
                src={preview}
                style={{ width: '100%', maxHeight: 220, objectFit: 'contain', display: 'block' }}
                controls
                muted
                playsInline
              />
              <button
                type="button"
                onClick={() => { setFile(null); setPreview(null); }}
                style={{
                  position: 'absolute', top: 8, right: 8,
                  width: 30, height: 30, borderRadius: '50%',
                  background: 'rgba(0,0,0,0.7)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: '#fff', border: 'none', cursor: 'pointer',
                }}
              >
                <HiX style={{ width: 14, height: 14 }} />
              </button>
              <div style={{ position: 'absolute', bottom: 8, left: 8, background: 'rgba(0,0,0,0.6)', borderRadius: 8, padding: '3px 8px' }}>
                <span style={{ color: '#fff', fontSize: 11 }}>
                  {(file.size / (1024 * 1024)).toFixed(1)} MB
                </span>
              </div>
            </div>
          )}

          <input ref={fileRef} type="file" accept="video/*" className="hidden" onChange={handleFile} />

          {/* Caption */}
          <textarea
            placeholder="Write a caption... #hashtags"
            className="input resize-none text-sm"
            rows={3}
            value={caption}
            onChange={e => setCaption(e.target.value)}
            maxLength={2200}
          />

          {/* Audio name */}
          <input
            type="text"
            placeholder="Audio name (optional)"
            className="input text-sm"
            value={audioName}
            onChange={e => setAudioName(e.target.value)}
          />

          {/* Upload progress */}
          {loading && (
            <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: 14, padding: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.6)' }}>
                  {progress < 100 ? `Uploading to Cloudinary...` : 'Processing...'}
                </span>
                <span style={{ fontSize: 13, color: '#ff2d55', fontWeight: 600 }}>{progress}%</span>
              </div>
              <div style={{ height: 6, background: 'rgba(255,255,255,0.06)', borderRadius: 99, overflow: 'hidden' }}>
                <div style={{
                  height: '100%',
                  background: 'linear-gradient(90deg,#ff2d55,#ff6b35)',
                  borderRadius: 99,
                  width: `${progress}%`,
                  transition: 'width 0.3s ease',
                }} />
              </div>
              <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.25)', marginTop: 6 }}>
                Large videos may take 1-2 minutes. Please wait...
              </p>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading || !file}
            className="btn-primary w-full"
            style={{ height: 48, fontSize: 15 }}
          >
            {loading ? (
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.8s linear infinite', display: 'inline-block' }} />
                {progress > 0 ? `${progress}%` : 'Preparing...'}
              </span>
            ) : (
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <HiPlay style={{ width: 18, height: 18 }} />
                Upload Reel
              </span>
            )}
          </button>

          {/* File size warning */}
          {file && file.size > 50 * 1024 * 1024 && !loading && (
            <p style={{ fontSize: 12, color: 'rgba(255,200,0,0.8)', textAlign: 'center' }}>
              Large file ({(file.size/(1024*1024)).toFixed(0)}MB) — upload may take 2-3 minutes
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
