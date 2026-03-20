import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import api from '../../utils/api';
import { HiX, HiPaperAirplane } from 'react-icons/hi';

export default function StoryViewer({ groups, initialIdx, onClose }) {
  const [gIdx, setGIdx]   = useState(initialIdx);
  const [sIdx, setSIdx]   = useState(0);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused]     = useState(false);
  const [reply, setReply] = useState('');
  const timerRef = useRef(null);
  const group    = groups[gIdx];
  const story    = group?.stories?.[sIdx];

  useEffect(() => {
    if (!story) return;
    api.post(`/stories/${story._id}/view`).catch(() => {});
    setProgress(0);
    clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      if (paused) return;
      setProgress(p => {
        if (p >= 100) { clearInterval(timerRef.current); goNext(); return 0; }
        return p + 2;
      });
    }, 100);
    return () => clearInterval(timerRef.current);
  }, [gIdx, sIdx, paused]);

  const goNext = () => {
    if (!group) return;
    if (sIdx < group.stories.length - 1) setSIdx(p => p + 1);
    else if (gIdx < groups.length - 1) { setGIdx(p => p + 1); setSIdx(0); }
    else onClose();
  };

  const goPrev = () => {
    if (sIdx > 0) setSIdx(p => p - 1);
    else if (gIdx > 0) { setGIdx(p => p - 1); setSIdx(0); }
  };

  const sendReply = async (e) => {
    e.preventDefault();
    if (!reply.trim() || !group) return;
    try {
      const { data } = await api.get(`/messages/conversations/${group.user._id}/get-or-create`);
      await api.post(`/messages/${data.conversation._id}`, {
        text: reply,
        receiverId: group.user._id,
      });
      setReply('');
      setPaused(false);
      toast && toast.success('Reply sent!');
    } catch {}
  };

  if (!story || !group) return null;

  const mediaUrl = story.media?.url;
  const isVideo  = story.media?.type === 'video';

  return (
    <div
      className="fixed inset-0 bg-black z-[100] flex items-center justify-center"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-sm h-screen flex flex-col bg-black"
        onClick={e => e.stopPropagation()}
      >
        {/* Progress bars */}
        <div className="absolute top-3 left-3 right-3 flex gap-1 z-20">
          {group.stories.map((_, i) => (
            <div key={i} className="flex-1 h-0.5 bg-white/25 rounded-full overflow-hidden">
              <div
                className="h-full bg-white rounded-full"
                style={{
                  width: i < sIdx ? '100%' : i === sIdx ? `${progress}%` : '0%',
                  transition: i === sIdx ? 'none' : undefined,
                }}
              />
            </div>
          ))}
        </div>

        {/* Header */}
        <div className="absolute top-7 left-3 right-3 flex items-center justify-between z-20">
          <Link
            to={`/profile/${group.user.username}`}
            className="flex items-center gap-2"
            onClick={onClose}
          >
            <img
              src={group.user.avatar}
              alt=""
              className="w-8 h-8 rounded-full object-cover border border-white/30"
            />
            <span className="text-white text-sm font-semibold drop-shadow">{group.user.username}</span>
          </Link>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center bg-black/40 rounded-full backdrop-blur-sm text-white"
          >
            <HiX className="w-4 h-4" />
          </button>
        </div>

        {/* Media */}
        <div className="flex-1 relative overflow-hidden">
          {isVideo ? (
            <video
              key={mediaUrl}
              src={mediaUrl}
              className="w-full h-full object-cover"
              autoPlay
              loop
              muted
              playsInline
              onLoadedData={() => setPaused(false)}
            />
          ) : mediaUrl ? (
            <img
              key={mediaUrl}
              src={mediaUrl}
              alt=""
              className="w-full h-full object-cover"
              onLoad={() => setPaused(false)}
            />
          ) : (
            <div className="w-full h-full bg-[#111] flex items-center justify-center">
              <p className="text-white/35 text-sm">No media</p>
            </div>
          )}

          {/* Caption */}
          {story.caption && (
            <div className="absolute bottom-20 left-4 right-4">
              <p className="text-white text-sm bg-black/50 px-3 py-2 rounded-xl backdrop-blur-sm">
                {story.caption}
              </p>
            </div>
          )}
        </div>

        {/* Reply input */}
        <form
          onSubmit={sendReply}
          className="flex gap-2 p-3 pb-6 bg-gradient-to-t from-black/80 to-transparent"
          onClick={e => e.stopPropagation()}
        >
          <input
            value={reply}
            onChange={e => setReply(e.target.value)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
            placeholder={`Reply to ${group.user.username}...`}
            className="flex-1 bg-white/10 border border-white/20 rounded-full px-4 py-2.5 text-white text-sm placeholder-white/40 focus:outline-none focus:border-white/40"
          />
          {reply.trim() && (
            <button
              type="submit"
              className="w-10 h-10 rounded-full bg-brand flex items-center justify-center flex-shrink-0"
            >
              <HiPaperAirplane className="w-4 h-4 text-white" />
            </button>
          )}
        </form>

        {/* Navigation tap zones */}
        <button
          className="absolute left-0 top-16 bottom-24 w-1/3 z-10"
          onClick={(e) => { e.stopPropagation(); goPrev(); }}
        />
        <button
          className="absolute right-0 top-16 bottom-24 w-1/3 z-10"
          onClick={(e) => { e.stopPropagation(); goNext(); }}
        />
      </div>
    </div>
  );
}
