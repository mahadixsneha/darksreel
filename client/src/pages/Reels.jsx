import { useState, useRef, useEffect } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { HiHeart, HiOutlineHeart, HiChat, HiShare, HiVolumeUp, HiVolumeOff, HiFilm, HiPlus, HiCheck } from 'react-icons/hi';
import { HiBadgeCheck } from 'react-icons/hi';

import ReelUploadModal from '../components/Post/ReelUploadModal';

function ReelItem({ reel: initialReel, isActive }) {
  const { user } = useAuth();
  const videoRef  = useRef(null);
  const [reel, setReel]     = useState(initialReel);
  const [muted, setMuted]   = useState(true);
  const [copied, setCopied] = useState(false);
  const isLiked = reel.likes?.includes?.(user?._id);

  useEffect(() => {
    if (!videoRef.current) return;
    if (isActive) {
      videoRef.current.play().catch(() => {});
      api.post(`/reels/${reel._id}/view`).catch(() => {});
    } else {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
  }, [isActive]);

  const handleLike = async () => {
    setReel(r => ({ ...r, likes: isLiked ? r.likes.filter(id => id !== user._id) : [...(r.likes||[]), user._id] }));
    await api.post(`/reels/${reel._id}/like`).catch(() => {});
  };

  const handleShare = async () => {
    const url = window.location.origin + '/reels';
    try {
      if (navigator.share) await navigator.share({ url });
      else { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    } catch {}
  };

  return (
    <div className="reel-item relative h-screen w-full flex items-center justify-center bg-black"
      style={{ scrollSnapAlign: 'start' }}>
      <video ref={videoRef} src={reel.video?.url} className="h-full w-full object-cover" loop playsInline muted={muted}
        onClick={() => videoRef.current?.paused ? videoRef.current.play() : videoRef.current.pause()} />

      <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-black/70 via-transparent to-black/10" />

      {/* Right actions */}
      <div className="absolute right-4 bottom-36 flex flex-col items-center gap-6">
        <button onClick={handleLike} className="flex flex-col items-center gap-1">
          {isLiked ? <HiHeart className="w-8 h-8 text-brand drop-shadow-lg" /> : <HiOutlineHeart className="w-8 h-8 text-white drop-shadow-lg" />}
          <span className="text-white text-xs font-medium">{reel.likes?.length ?? 0}</span>
        </button>

        <button className="flex flex-col items-center gap-1">
          <HiChat className="w-8 h-8 text-white drop-shadow-lg" />
          <span className="text-white text-xs font-medium">{reel.comments?.length ?? 0}</span>
        </button>

        <button onClick={handleShare} className="flex flex-col items-center gap-1">
          {copied ? <HiCheck className="w-7 h-7 text-green-400" /> : <HiShare className="w-7 h-7 text-white drop-shadow-lg" />}
          <span className="text-white text-xs font-medium">{copied ? 'Copied' : 'Share'}</span>
        </button>

        <button onClick={() => setMuted(p => !p)}>
          {muted ? <HiVolumeOff className="w-7 h-7 text-white drop-shadow-lg" /> : <HiVolumeUp className="w-7 h-7 text-white drop-shadow-lg" />}
        </button>
      </div>

      {/* Bottom info */}
      <div className="absolute bottom-24 left-4 right-20">
        <Link to={`/profile/${reel.author?.username}`} className="flex items-center gap-2 mb-2">
          <img src={reel.author?.avatar} alt="" className="w-9 h-9 rounded-full border-2 border-white/50 object-cover" />
          <span className="text-white font-semibold drop-shadow">{reel.author?.username}</span>
          {reel.author?.isVerified && <HiBadgeCheck className="text-brand w-4 h-4" />}
        </Link>
        {reel.caption && <p className="text-white text-sm leading-relaxed line-clamp-2 drop-shadow">{reel.caption}</p>}
        {reel.audio?.name && (
          <p className="text-white/70 text-xs mt-1.5 flex items-center gap-1">
            <span className="w-1.5 h-1.5 bg-white/70 rounded-full animate-pulse" />
            {reel.audio.name}{reel.audio.artist ? ` · ${reel.audio.artist}` : ''}
          </p>
        )}
      </div>
    </div>
  );
}

export default function Reels() {
  const [activeIdx, setActiveIdx]   = useState(0);
  const [showUpload, setShowUpload] = useState(false);
  const containerRef = useRef(null);

  const { data, fetchNextPage, hasNextPage } = useInfiniteQuery({
    queryKey: ['reels'],
    queryFn: ({ pageParam = 1 }) => api.get(`/reels/feed?page=${pageParam}&limit=10`).then(r => r.data),
    getNextPageParam: (last, pages) => last.hasMore ? pages.length + 1 : undefined,
  });

  const reels = data?.pages?.flatMap(p => p.reels) ?? [];

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const handler = () => {
      const idx = Math.round(el.scrollTop / window.innerHeight);
      setActiveIdx(idx);
      if (idx >= reels.length - 3 && hasNextPage) fetchNextPage();
    };
    el.addEventListener('scroll', handler, { passive: true });
    return () => el.removeEventListener('scroll', handler);
  }, [reels.length, hasNextPage]);

  return (
    <>
      {/* Upload button */}
      <button onClick={() => setShowUpload(true)}
        className="fixed top-4 right-4 z-40 w-10 h-10 bg-brand rounded-full flex items-center justify-center shadow-lg md:top-6 md:right-6 hover:bg-brand/90 transition-colors">
        <HiPlus className="w-5 h-5 text-white" />
      </button>

      {reels.length === 0 ? (
        <div className="flex items-center justify-center h-screen">
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-white/5 mb-4">
              <HiFilm className="w-8 h-8 text-white/25" />
            </div>
            <p className="text-white/50 font-medium">No reels yet</p>
            <button onClick={() => setShowUpload(true)} className="btn-primary mt-4 text-sm px-6">Upload First Reel</button>
          </div>
        </div>
      ) : (
        <div ref={containerRef} className="h-screen overflow-y-scroll" style={{ scrollSnapType: 'y mandatory' }}>
          {reels.map((reel, i) => <ReelItem key={reel._id} reel={reel} isActive={i === activeIdx} />)}
        </div>
      )}

      {showUpload && <ReelUploadModal onClose={() => setShowUpload(false)} />}
    </>
  );
}
