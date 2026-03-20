import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { formatDistance } from 'date-fns';

import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import {
  HiHeart, HiOutlineHeart, HiBookmark, HiOutlineBookmark,
  HiShare, HiArrowLeft, HiBadgeCheck, HiDotsHorizontal,
  HiTrash, HiPencil, HiX, HiReply, HiCheck, HiChat
} from 'react-icons/hi';
import PostSkeleton from '../components/common/PostSkeleton';
import toast from 'react-hot-toast';

export default function PostDetail() {
  const { id }       = useParams();
  const navigate     = useNavigate();
  const { user }     = useAuth();
  const { isOnline } = useSocket();
  const qc           = useQueryClient();

  const [comment, setComment]         = useState('');
  const [replyTo, setReplyTo]         = useState(null);
  const [imgIdx, setImgIdx]           = useState(0);
  const [zoom, setZoom]               = useState(false);
  const [showMenu, setShowMenu]       = useState(false);
  const [editing, setEditing]         = useState(false);
  const [editCaption, setEditCaption] = useState('');
  const [copied, setCopied]           = useState(false);
  const [post, setPost]               = useState(null);


  const { data, isLoading, error } = useQuery({
    queryKey: ['post', id],
    queryFn: () => api.get(`/posts/${id}`).then(r => r.data),
    enabled: !!id,
  });

  // Sync post state when data loads
  useEffect(() => {
    if (data?.post) {
      setPost(data.post);
      setEditCaption(data.post.caption || '');
    }
  }, [data]);

  if (isLoading) return (
    <div className="max-w-2xl mx-auto px-3 py-4">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-white/40 hover:text-white mb-4 text-sm">
        <HiArrowLeft className="w-4 h-4" /> Back
      </button>
      <PostSkeleton />
    </div>
  );

  if (error || !post) return (
    <div className="max-w-2xl mx-auto px-3 py-20 text-center">
      <p className="text-white/40 text-lg mb-4">Post not found</p>
      <button onClick={() => navigate(-1)} className="btn-primary text-sm px-6">Go Back</button>
    </div>
  );

  const isLiked      = post.likes?.includes?.(user?._id);
  const isSaved      = post.savedBy?.includes?.(user?._id);
  const isOwn        = post.author?._id === user?._id;
  const currentMedia = post.media?.[imgIdx];

  const handleLike = async () => {
    setPost(p => ({ ...p, likes: isLiked ? p.likes.filter(i => i !== user._id) : [...p.likes, user._id] }));
    await api.post(`/posts/${post._id}/like`).catch(() => {});
  };
  const handleSave = async () => {
    await api.post(`/posts/${post._id}/save`).catch(() => {});
    setPost(p => ({ ...p, savedBy: isSaved ? p.savedBy?.filter(i => i !== user._id) : [...(p.savedBy||[]), user._id] }));
  };
  const handleComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    try {
      const { data: d } = await api.post(`/posts/${post._id}/comment`, { text: comment });
      setPost(p => ({ ...p, comments: [...p.comments, d.comment] }));
      setComment(''); setReplyTo(null);
    } catch { toast.error('Error posting comment'); }
  };
  const handleDeleteComment = async (cid) => {
    await api.delete(`/posts/${post._id}/comment/${cid}`).catch(() => {});
    setPost(p => ({ ...p, comments: p.comments.filter(c => c._id !== cid) }));
  };
  const handleDelete = async () => {
    if (!confirm('Delete this post?')) return;
    await api.delete(`/posts/${post._id}`);
    toast.success('Deleted');
    qc.invalidateQueries({ queryKey: ['feed'] });
    navigate(-1);
  };
  const handleEdit = async (e) => {
    e.preventDefault();
    const { data: d } = await api.put(`/posts/${post._id}`, { caption: editCaption });
    setPost(p => ({ ...p, caption: d.post.caption, hashtags: d.post.hashtags }));
    setEditing(false); toast.success('Updated');
  };
  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ url });
      else { await navigator.clipboard.writeText(url); setCopied(true); toast.success('Link copied!'); setTimeout(() => setCopied(false), 2000); }
    } catch {}
  };

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-4 py-3">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-white/40 hover:text-white transition-colors mb-4 text-sm group">
        <HiArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" /> Back
      </button>

      <div className="card overflow-hidden sm:grid sm:grid-cols-2">
        {/* Media */}
        <div className="relative bg-black flex items-center justify-center min-h-[280px] sm:min-h-[500px]">
          {currentMedia?.type === 'video' ? (
            <video src={currentMedia.url} className="w-full h-full object-contain max-h-[500px]" controls playsInline />
          ) : (
            <img src={currentMedia?.url} alt="" className="w-full object-contain max-h-[500px] cursor-zoom-in" loading="lazy" onClick={() => setZoom(true)} />
          )}
          {post.media?.length > 1 && (
            <>
              {imgIdx > 0 && <button onClick={() => setImgIdx(i=>i-1)} className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/60 text-white rounded-full w-8 h-8 flex items-center justify-center text-lg">‹</button>}
              {imgIdx < post.media.length-1 && <button onClick={() => setImgIdx(i=>i+1)} className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/60 text-white rounded-full w-8 h-8 flex items-center justify-center text-lg">›</button>}
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                {post.media.map((_,i) => <button key={i} onClick={()=>setImgIdx(i)} className={`rounded-full transition-all ${i===imgIdx?'w-4 h-1.5 bg-white':'w-1.5 h-1.5 bg-white/40'}`}/>)}
              </div>
            </>
          )}
        </div>

        {/* Right panel */}
        <div className="flex flex-col" style={{ borderLeft: '1px solid rgba(255,255,255,0.05)', maxHeight: '500px' }}>
          {/* Author */}
          <div className="flex items-center justify-between p-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
            <Link to={`/profile/${post.author?.username}`} className="flex items-center gap-3">
              <div className="relative">
                <img src={post.author?.avatar} alt="" className="w-9 h-9 rounded-full object-cover" />
                {isOnline(post.author?._id) && <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-[#161616]" />}
              </div>
              <div>
                <div className="flex items-center gap-1">
                  <span className="font-semibold text-sm">{post.author?.username}</span>
                  {post.author?.isVerified && <HiBadgeCheck className="w-4 h-4 text-brand" />}
                </div>
                {post.location && <p className="text-xs text-white/30">{post.location}</p>}
              </div>
            </Link>
            <div className="relative">
              <button onClick={() => setShowMenu(!showMenu)} className="p-2 text-white/30 hover:text-white rounded-xl hover:bg-white/5">
                <HiDotsHorizontal className="w-5 h-5" />
              </button>
              {showMenu && (
                <div className="absolute right-0 top-10 bg-[#1e1e1e] border border-white/10 rounded-2xl shadow-xl z-10 py-1.5 w-44 overflow-hidden">
                  {isOwn && (
                    <>
                      <button onClick={() => { setEditing(true); setShowMenu(false); }} className="flex items-center gap-2 px-4 py-2.5 hover:bg-white/5 text-sm w-full text-left"><HiPencil className="w-4 h-4" /> Edit Caption</button>
                      <button onClick={handleDelete} className="flex items-center gap-2 px-4 py-2.5 hover:bg-red-500/10 text-sm text-red-400 w-full text-left"><HiTrash className="w-4 h-4" /> Delete</button>
                      <div className="border-t border-white/5 my-1" />
                    </>
                  )}
                  <button onClick={() => { handleShare(); setShowMenu(false); }} className="flex items-center gap-2 px-4 py-2.5 hover:bg-white/5 text-sm w-full text-left">
                    {copied ? <HiCheck className="w-4 h-4 text-green-400" /> : <HiShare className="w-4 h-4" />} Share
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Caption */}
          {post.caption && (
            <div className="px-4 py-3" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
              <p className="text-sm"><span className="font-semibold mr-2">{post.author?.username}</span><span className="text-white/70">{post.caption}</span></p>
              {post.hashtags?.length > 0 && <p className="text-sm text-brand mt-1">{post.hashtags.map(h=>`#${h}`).join(' ')}</p>}
              <p className="text-xs text-white/25 mt-1">{formatDistance(new Date(post.createdAt), new Date(), { addSuffix: true })}</p>
            </div>
          )}

          {/* Comments */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {post.comments?.length === 0 && <p className="text-white/25 text-sm text-center py-4">No comments yet</p>}
            {post.comments?.map(c => (
              <div key={c._id} className="flex items-start gap-2 group">
                <Link to={`/profile/${c.user?.username}`}><img src={c.user?.avatar} alt="" className="w-7 h-7 rounded-full object-cover flex-shrink-0 mt-0.5" /></Link>
                <div className="flex-1 min-w-0">
                  <p className="text-sm"><Link to={`/profile/${c.user?.username}`} className="font-semibold mr-1 hover:text-brand">{c.user?.username}</Link><span className="text-white/70">{c.text}</span></p>
                  <div className="flex items-center gap-3 mt-0.5">
                    <span className="text-xs text-white/25">{formatDistance(new Date(c.createdAt||Date.now()), new Date(), { addSuffix: true })}</span>
                    <button onClick={() => setReplyTo({ commentId: c._id, username: c.user?.username })} className="text-xs text-white/30 hover:text-white flex items-center gap-1"><HiReply className="w-3 h-3" />Reply</button>
                    {(c.user?._id === user?._id || isOwn) && <button onClick={() => handleDeleteComment(c._id)} className="text-xs text-white/20 hover:text-red-400 opacity-0 group-hover:opacity-100">Delete</button>}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Actions */}
          <div className="p-4 space-y-3" style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button onClick={handleLike} className={`flex items-center gap-1.5 transition-colors ${isLiked ? 'text-brand' : 'text-white/40 hover:text-white'}`}>
                  {isLiked ? <HiHeart className="w-6 h-6" /> : <HiOutlineHeart className="w-6 h-6" />}
                  <span className="text-sm font-medium">{post.likes?.length ?? 0}</span>
                </button>
                <button className="flex items-center gap-1.5 text-white/40 hover:text-white">
                  <HiChat className="w-6 h-6" />
                  <span className="text-sm font-medium">{post.comments?.length ?? 0}</span>
                </button>
                <button onClick={handleShare} className="text-white/40 hover:text-white">
                  {copied ? <HiCheck className="w-5 h-5 text-green-400" /> : <HiShare className="w-5 h-5" />}
                </button>
              </div>
              <button onClick={handleSave} className={`${isSaved ? 'text-brand' : 'text-white/40 hover:text-white'}`}>
                {isSaved ? <HiBookmark className="w-5 h-5" /> : <HiOutlineBookmark className="w-5 h-5" />}
              </button>
            </div>

            {replyTo && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl" style={{ background: 'rgba(255,45,85,0.08)', border: '1px solid rgba(255,45,85,0.2)' }}>
                <span className="text-xs text-brand">Replying to @{replyTo.username}</span>
                <button onClick={() => setReplyTo(null)} className="ml-auto"><HiX className="w-3 h-3 text-white/30" /></button>
              </div>
            )}

            <form onSubmit={handleComment} className="flex gap-2">
              <img src={user?.avatar} alt="" className="w-7 h-7 rounded-full object-cover flex-shrink-0" />
              <input value={comment} onChange={e => setComment(e.target.value)}
                placeholder={replyTo ? `Reply to @${replyTo.username}...` : 'Add a comment...'}
                className="input text-sm py-2 flex-1" />
              <button type="submit" disabled={!comment.trim()} className="text-brand font-semibold text-sm px-2 disabled:opacity-30">Post</button>
            </form>
          </div>
        </div>
      </div>

      {/* Zoom */}
      {zoom && (
        <div className="fixed inset-0 bg-black/95 z-50 flex items-center justify-center cursor-zoom-out" onClick={() => setZoom(false)}>
          <button className="absolute top-4 right-4 text-white p-2 bg-white/10 rounded-full"><HiX className="w-5 h-5" /></button>
          <img src={currentMedia?.url} alt="" className="max-w-full max-h-screen object-contain p-4" />
        </div>
      )}

      {/* Edit modal */}
      {editing && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4" onClick={() => setEditing(false)}>
          <div className="bg-[#161616] border border-white/5 rounded-2xl p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4"><h3 className="font-bold">Edit Caption</h3><button onClick={() => setEditing(false)}><HiX className="w-5 h-5 text-white/30" /></button></div>
            <form onSubmit={handleEdit} className="space-y-3">
              <textarea className="input resize-none h-28" value={editCaption} onChange={e => setEditCaption(e.target.value)} maxLength={2200} />
              <button type="submit" className="btn-primary w-full h-10 text-sm">Save</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
