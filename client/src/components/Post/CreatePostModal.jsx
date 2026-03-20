import { useState, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { HiX, HiPhotograph, HiLocationMarker, HiUpload, HiVideoCamera } from 'react-icons/hi';

export default function CreatePostModal({ onClose }) {
  const [files, setFiles]     = useState([]);
  const [caption, setCaption] = useState('');
  const [visibility, setVis]  = useState('public');
  const [location, setLoc]    = useState('');
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const fileInputRef = useRef(null);
  const qc = useQueryClient();

  const handleFileChange = (e) => {
    const selected = Array.from(e.target.files || []);
    if (!selected.length) return;
    setFiles(prev => [...prev, ...selected].slice(0, 10));
    e.target.value = '';
  };

  const removeFile = (i) => setFiles(p => p.filter((_, j) => j !== i));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!files.length) return toast.error('Select at least one photo or video');
    setLoading(true);
    try {
      const fd = new FormData();
      files.forEach(f => fd.append('media', f));
      fd.append('caption', caption);
      fd.append('visibility', visibility);
      fd.append('location', location);
      await api.post('/posts', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (ev) => {
          if (ev.total) setProgress(Math.round((ev.loaded * 100) / ev.total));
        },
      });
      toast.success('Post shared!');
      qc.invalidateQueries({ queryKey: ['feed'] });
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed. Try again.');
    } finally { setLoading(false); setProgress(0); }
  };

  return (
    <div
      className="fixed inset-0 bg-black/85 z-50 flex items-end sm:items-center justify-center"
      onClick={onClose}
    >
      <div
        className="bg-[#111] border border-white/5 rounded-t-3xl sm:rounded-2xl w-full sm:max-w-lg shadow-2xl max-h-[92vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/5 sticky top-0 bg-[#111] z-10">
          <h2 className="font-bold text-lg">Create Post</h2>
          <button onClick={onClose} className="p-2 text-white/35 hover:text-white rounded-xl hover:bg-white/5">
            <HiX className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">

          {/* File picker - works on mobile */}
          <div>
            {files.length === 0 ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full border-2 border-dashed border-white/15 rounded-2xl py-10 flex flex-col items-center gap-3 hover:border-brand/50 hover:bg-brand/5 transition-all active:bg-brand/10"
              >
                <div className="flex gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center">
                    <HiPhotograph className="w-6 h-6 text-white/35" />
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center">
                    <HiVideoCamera className="w-6 h-6 text-white/35" />
                  </div>
                </div>
                <div className="text-center">
                  <p className="text-white/70 text-sm font-medium">Tap to select photos or videos</p>
                  <p className="text-white/25 text-xs mt-1">Up to 10 files</p>
                </div>
              </button>
            ) : (
              <div className="space-y-3">
                {/* Preview grid */}
                <div className="grid grid-cols-3 gap-2">
                  {files.map((f, i) => (
                    <div key={i} className="relative aspect-square rounded-xl overflow-hidden bg-white/5">
                      {f.type.startsWith('video/') ? (
                        <div className="w-full h-full flex flex-col items-center justify-center gap-1">
                          <HiVideoCamera className="w-7 h-7 text-white/50" />
                          <span className="text-[10px] text-white/35 truncate px-1 max-w-full">
                            {f.name.length > 12 ? f.name.slice(0, 12) + '…' : f.name}
                          </span>
                        </div>
                      ) : (
                        <img src={URL.createObjectURL(f)} alt="" className="w-full h-full object-cover" />
                      )}
                      <button
                        type="button"
                        onClick={() => removeFile(i)}
                        className="absolute top-1 right-1 w-6 h-6 bg-black/70 rounded-full flex items-center justify-center text-white text-xs font-bold"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  {files.length < 10 && (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="aspect-square rounded-xl border-2 border-dashed border-white/15 flex items-center justify-center hover:border-brand/50 transition-colors"
                    >
                      <HiUpload className="w-6 h-6 text-white/25" />
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Hidden file input - supports both image and video on mobile */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*"
              multiple
              className="hidden"
              onChange={handleFileChange}
            />
          </div>

          {/* Caption */}
          <textarea
            placeholder="Write a caption... #hashtags"
            className="input resize-none text-sm"
            rows={3}
            value={caption}
            onChange={e => setCaption(e.target.value)}
            maxLength={2200}
          />

          {/* Location */}
          <div className="relative">
            <HiLocationMarker className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/25 pointer-events-none" />
            <input
              placeholder="Add location (optional)"
              className="input pl-10 text-sm"
              value={location}
              onChange={e => setLoc(e.target.value)}
            />
          </div>

          {/* Visibility */}
          <select
            className="input text-sm"
            value={visibility}
            onChange={e => setVis(e.target.value)}
          >
            <option value="public">Public — Everyone can see</option>
            <option value="followers">Followers only</option>
            <option value="private">Private — Only me</option>
          </select>

          {/* Progress */}
          {loading && progress > 0 && (
            <div>
              <div className="flex justify-between text-xs text-white/35 mb-1">
                <span>Uploading...</span><span>{progress}%</span>
              </div>
              <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                <div className="h-full bg-brand rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading || !files.length}
            className="btn-primary w-full h-12 text-sm font-semibold disabled:opacity-40"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Uploading{progress > 0 ? ` ${progress}%` : '...'}
              </span>
            ) : 'Share Post'}
          </button>
        </form>
      </div>
    </div>
  );
}
