import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatDistance } from 'date-fns';
import {
  HiHeart, HiOutlineHeart, HiChat, HiOutlineBookmark,
  HiBookmark, HiShare, HiDotsHorizontal, HiTrash, HiPencil,
  HiBadgeCheck, HiCheck, HiReply, HiX
} from 'react-icons/hi';
import { useQueryClient } from '@tanstack/react-query';
import api from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import toast from 'react-hot-toast';

const safeDistance = (date) => {
  try { return formatDistance(new Date(date), new Date(), { addSuffix: true }); }
  catch { return 'recently'; }
};

export default function PostCard({ post: initialPost }) {
  const [post, setPost]           = useState(initialPost);
  const [showComments, setShowComments] = useState(false);
  const [comment, setComment]     = useState('');
  const [replyTo, setReplyTo]     = useState(null);
  const [showMenu, setShowMenu]   = useState(false);
  const [imgIdx, setImgIdx]       = useState(0);
  const [editing, setEditing]     = useState(false);
  const [editCaption, setEditCaption] = useState(post.caption || '');
  const [copied, setCopied]       = useState(false);
  const [liked, setLiked]         = useState(false); // optimistic
  const { user }                  = useAuth();
  const { isOnline }              = useSocket();
  const qc                        = useQueryClient();

  const isLiked    = post.likes?.includes?.(user?._id);
  const isSaved    = post.savedBy?.includes?.(user?._id);
  const isOwn      = post.author?._id === user?._id;
  const likesCount = post.likes?.length ?? 0;
  const currentMedia = post.media?.[imgIdx];

  const handleLike = async () => {
    setPost(p => ({
      ...p,
      likes: isLiked ? p.likes.filter(id => id !== user._id) : [...(p.likes||[]), user._id],
    }));
    await api.post(`/posts/${post._id}/like`).catch(() => {});
  };

  const handleSave = async () => {
    try {
      await api.post(`/posts/${post._id}/save`);
      setPost(p => ({
        ...p,
        savedBy: isSaved ? p.savedBy?.filter(id => id !== user._id) : [...(p.savedBy||[]), user._id],
      }));
    } catch { toast.error('Error saving'); }
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    try {
      const { data } = await api.post(`/posts/${post._id}/comment`, { text: comment });
      setPost(p => ({ ...p, comments: [...(p.comments||[]), data.comment] }));
      setComment(''); setReplyTo(null);
    } catch { toast.error('Error posting comment'); }
  };

  const handleDeleteComment = async (cid) => {
    await api.delete(`/posts/${post._id}/comment/${cid}`).catch(() => {});
    setPost(p => ({ ...p, comments: p.comments.filter(c => c._id !== cid) }));
  };

  const handleDelete = async () => {
    if (!confirm('Delete this post?')) return;
    try {
      await api.delete(`/posts/${post._id}`);
      toast.success('Deleted');
      qc.invalidateQueries({ queryKey: ['feed'] });
      qc.invalidateQueries({ queryKey: ['explore-posts'] });
    } catch { toast.error('Error'); }
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.put(`/posts/${post._id}`, { caption: editCaption });
      setPost(p => ({ ...p, caption: data.post.caption, hashtags: data.post.hashtags }));
      setEditing(false); toast.success('Updated');
    } catch { toast.error('Update failed'); }
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/post/${post._id}`;
    try {
      if (navigator.share) await navigator.share({ url });
      else { await navigator.clipboard.writeText(url); setCopied(true); toast.success('Link copied!'); setTimeout(() => setCopied(false), 2000); }
    } catch {}
  };

  return (
    <article className="card overflow-hidden" style={{ animation: 'fadeIn 0.3s ease' }}>

      {/* Header */}
      <div className="flex items-center justify-between p-4">
        <Link to={`/profile/${post.author?.username}`} className="flex items-center gap-3">
          <div className="relative">
            <div className={post.author?.isVerified ? 'story-ring' : ''} style={post.author?.isVerified ? { padding: 2, borderRadius: '50%' } : {}}>
              <img src={post.author?.avatar} alt="" className="w-9 h-9 rounded-full object-cover" loading="lazy"
                style={post.author?.isVerified ? { border: '2px solid #0d0d0d', borderRadius: '50%' } : {}} />
            </div>
            {isOnline(post.author?._id) && (
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-[#161616]" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-1">
              <span className="text-sm font-semibold">{post.author?.username}</span>
              {post.author?.isVerified && <HiBadgeCheck className="w-4 h-4 text-brand" />}
            </div>
            {post.location && <p className="text-xs text-white/30">{post.location}</p>}
          </div>
        </Link>

        <div className="relative">
          <button onClick={() => setShowMenu(!showMenu)}
            className="p-2 text-white/30 hover:text-white rounded-xl hover:bg-white/5 transition-colors">
            <HiDotsHorizontal className="w-5 h-5" />
          </button>
          {showMenu && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setShowMenu(false)} />
              <div className="absolute right-0 top-10 bg-[#1e1e1e] border border-white/10 rounded-2xl shadow-xl z-20 py-1.5 w-44 overflow-hidden"
                style={{ animation: 'scaleIn 0.15s ease' }}>
                {isOwn && (
                  <>
                    <button onClick={() => { setEditing(true); setShowMenu(false); }}
                      className="flex items-center gap-2 px-4 py-2.5 hover:bg-white/5 text-sm w-full text-left">
                      <HiPencil className="w-4 h-4" /> Edit Caption
                    </button>
                    <button onClick={handleDelete}
                      className="flex items-center gap-2 px-4 py-2.5 hover:bg-red-500/10 text-sm text-red-400 w-full text-left">
                      <HiTrash className="w-4 h-4" /> Delete Post
                    </button>
                    <div className="border-t border-white/5 my-1" />
                  </>
                )}
                <button onClick={() => { handleShare(); setShowMenu(false); }}
                  className="flex items-center gap-2 px-4 py-2.5 hover:bg-white/5 text-sm w-full text-left">
                  {copied ? <HiCheck className="w-4 h-4 text-green-400" /> : <HiShare className="w-4 h-4" />}
                  {copied ? 'Copied!' : 'Share Post'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Edit modal */}
      {editing && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4" onClick={() => setEditing(false)}>
          <div className="bg-[#161616] border border-white/5 rounded-2xl p-6 w-full max-w-md" onClick={e => e.stopPropagation()}
            style={{ animation: 'scaleIn 0.2s ease' }}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold">Edit Caption</h3>
              <button onClick={() => setEditing(false)} className="text-white/30 hover:text-white"><HiX className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleEdit} className="space-y-3">
              <textarea className="input resize-none h-28" value={editCaption} onChange={e => setEditCaption(e.target.value)} maxLength={2200} />
              <button type="submit" className="btn-primary w-full h-11 text-sm">Save Changes</button>
            </form>
          </div>
        </div>
      )}

      {/* Media */}
      {post.media?.length > 0 && (
        <div className="relative bg-black select-none">
          {currentMedia?.type === 'video' ? (
            <video src={currentMedia.url} className="w-full max-h-[560px] object-contain" controls playsInline />
          ) : (
            <img src={currentMedia?.url} alt="" className="w-full max-h-[560px] object-contain" loading="lazy" />
          )}
          {post.media.length > 1 && (
            <>
              {imgIdx > 0 && (
                <button onClick={() => setImgIdx(i => i-1)}
                  className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/60 text-white rounded-full w-8 h-8 flex items-center justify-center text-lg">‹</button>
              )}
              {imgIdx < post.media.length - 1 && (
                <button onClick={() => setImgIdx(i => i+1)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/60 text-white rounded-full w-8 h-8 flex items-center justify-center text-lg">›</button>
              )}
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                {post.media.map((_, i) => (
                  <button key={i} onClick={() => setImgIdx(i)}
                    className={`rounded-full transition-all ${i === imgIdx ? 'w-4 h-1.5 bg-white' : 'w-1.5 h-1.5 bg-white/40'}`} />
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-4">
            <button onClick={handleLike}
              className={`flex items-center gap-1.5 transition-all active:scale-110 ${isLiked ? 'text-brand' : 'text-white/40 hover:text-white'}`}>
              {isLiked ? <HiHeart className="w-6 h-6" /> : <HiOutlineHeart className="w-6 h-6" />}
              <span className="text-sm font-medium">{likesCount}</span>
            </button>
            <button onClick={() => setShowComments(!showComments)}
              className="flex items-center gap-1.5 text-white/40 hover:text-white transition-colors">
              <HiChat className="w-6 h-6" />
              <span className="text-sm font-medium">{post.comments?.length ?? 0}</span>
            </button>
            <button onClick={handleShare} className="text-white/40 hover:text-white transition-colors">
              {copied ? <HiCheck className="w-5 h-5 text-green-400" /> : <HiShare className="w-5 h-5" />}
            </button>
          </div>
          <button onClick={handleSave} className={`transition-colors ${isSaved ? 'text-brand' : 'text-white/40 hover:text-white'}`}>
            {isSaved ? <HiBookmark className="w-5 h-5" /> : <HiOutlineBookmark className="w-5 h-5" />}
          </button>
        </div>

        {post.caption && (
          <p className="text-sm">
            <Link to={`/profile/${post.author?.username}`} className="font-semibold mr-2 hover:text-brand transition-colors">{post.author?.username}</Link>
            <span className="text-white/70">{post.caption}</span>
          </p>
        )}
        {post.hashtags?.length > 0 && (
          <p className="text-sm text-brand mt-1">{post.hashtags.map(h => `#${h}`).join(' ')}</p>
        )}
        <p className="text-xs text-white/25 mt-2">{safeDistance(post.createdAt)}</p>

        {/* Comments */}
        {showComments && (
          <div className="mt-3 pt-3" style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
            <div className="space-y-3 max-h-52 overflow-y-auto mb-3 pr-1 no-scrollbar">
              {post.comments?.length === 0 && <p className="text-xs text-white/25 text-center py-2">No comments yet</p>}
              {post.comments?.map(c => (
                <div key={c._id} className="flex items-start gap-2 group">
                  <img src={c.user?.avatar} alt="" className="w-6 h-6 rounded-full object-cover flex-shrink-0 mt-0.5" loading="lazy" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm">
                      <Link to={`/profile/${c.user?.username}`} className="font-semibold mr-1 hover:text-brand">{c.user?.username}</Link>
                      <span className="text-white/70">{c.text}</span>
                    </p>
                    <div className="flex items-center gap-3 mt-0.5">
                      <span className="text-xs text-white/25">{safeDistance(c.createdAt)}</span>
                      <button onClick={() => setReplyTo({ commentId: c._id, username: c.user?.username })}
                        className="text-xs text-white/30 hover:text-white flex items-center gap-1">
                        <HiReply className="w-3 h-3" />Reply
                      </button>
                      {(c.user?._id === user?._id || isOwn) && (
                        <button onClick={() => handleDeleteComment(c._id)}
                          className="text-xs text-white/20 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all">
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {replyTo && (
              <div className="flex items-center gap-2 mb-2 px-3 py-1.5 rounded-xl"
                style={{ background: 'rgba(255,45,85,0.08)', border: '1px solid rgba(255,45,85,0.2)' }}>
                <span className="text-xs text-brand">@{replyTo.username}</span>
                <button onClick={() => setReplyTo(null)} className="ml-auto"><HiX className="w-3 h-3 text-white/30" /></button>
              </div>
            )}

            <form onSubmit={handleComment} className="flex items-center gap-2">
              <img src={user?.avatar} alt="" className="w-7 h-7 rounded-full object-cover flex-shrink-0" />
              <input value={comment} onChange={e => setComment(e.target.value)}
                placeholder={replyTo ? `Reply to @${replyTo.username}...` : 'Add a comment...'}
                className="input text-sm py-2 flex-1" />
              <button type="submit" disabled={!comment.trim()}
                className="text-brand font-semibold text-sm px-2 disabled:opacity-30">Post</button>
            </form>
          </div>
        )}
      </div>
    </article>
  );
}
