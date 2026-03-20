import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { HiBadgeCheck, HiLockClosed, HiGlobe, HiShare, HiCheck, HiChat } from 'react-icons/hi';
import toast from 'react-hot-toast';
import FollowListModal from '../components/common/FollowListModal';

export default function Profile() {
  const { username } = useParams();
  const { user: me } = useAuth();
  const { isOnline } = useSocket();
  const navigate     = useNavigate();
  const qc           = useQueryClient();
  const [followLoading, setFollowLoading] = useState(false);
  const [followModal, setFollowModal]     = useState(null);
  const [copied, setCopied]               = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['profile', username],
    queryFn:  () => api.get(`/users/${username}`).then(r => r.data),
  });
  const { data: postsData } = useQuery({
    queryKey: ['user-posts', username],
    queryFn:  () => api.get(`/users/${username}/posts`).then(r => r.data),
    enabled:  !!data?.user && !data?.isPrivate,
  });

  const handleFollow = async () => {
    if (!data?.user) return;
    setFollowLoading(true);
    try {
      await api.post(`/users/${data.user._id}/follow`);
      qc.invalidateQueries({ queryKey: ['profile', username] });
      toast.success(data.isFollowing ? 'Unfollowed' : 'Following!');
    } catch { toast.error('Error'); }
    finally { setFollowLoading(false); }
  };

  // Start a conversation and go to messages
  const handleMessage = async () => {
    if (!data?.user) return;
    try {
      const { data: convData } = await api.get(`/messages/conversations/${data.user._id}/get-or-create`);
      navigate(`/messages/${convData.conversation._id}`);
    } catch {
      toast.error('Could not open chat');
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: username, url });
      else { await navigator.clipboard.writeText(url); setCopied(true); toast.success('Link copied!'); setTimeout(() => setCopied(false), 2000); }
    } catch {}
  };

  if (isLoading) return (
    <div className="max-w-3xl mx-auto px-4 py-4">
      <div className="h-44 shimmer rounded-3xl mb-4" />
      <div className="flex items-center gap-4 px-4">
        <div className="w-20 h-20 rounded-full shimmer -mt-10" />
        <div className="flex-1 space-y-2 mt-2"><div className="h-4 shimmer rounded w-1/3" /><div className="h-3 shimmer rounded w-1/4" /></div>
      </div>
    </div>
  );
  if (!data?.user) return <div className="text-center py-20 text-white/30">User not found</div>;

  const { user, isFollowing, isOwn, isFollowingBack } = data;
  const online = isOnline(user._id);

  return (
    <div className="max-w-3xl mx-auto pb-6">
      {/* Cover */}
      <div className="h-44 overflow-hidden rounded-b-3xl">
        {user.coverImage
          ? <img src={user.coverImage} alt="" className="w-full h-full object-cover" />
          : <div className="w-full h-full" style={{ background: 'linear-gradient(135deg,rgba(255,45,85,0.15),rgba(255,107,53,0.05))' }} />
        }
      </div>

      <div className="px-4 pb-4">
        {/* Avatar + actions */}
        <div className="flex items-end justify-between -mt-10 mb-4">
          <div className="relative">
            <img src={user.avatar} alt="" className="w-20 h-20 rounded-full object-cover border-4 border-[#0d0d0d]"
              style={{ boxShadow: '0 0 0 2px rgba(255,45,85,0.2)' }} />
            {online && <span className="absolute bottom-1 right-1 w-3.5 h-3.5 bg-green-500 rounded-full border-2 border-[#0d0d0d]" />}
          </div>

          <div className="flex items-center gap-2 mb-1">
            {isOwn ? (
              <>
                <Link to="/edit-profile" className="btn-outline text-sm px-4 py-2">Edit Profile</Link>
                <button onClick={handleShare} className="btn-outline text-sm px-3 py-2">
                  {copied ? <HiCheck className="w-4 h-4 text-green-400" /> : <HiShare className="w-4 h-4" />}
                </button>
              </>
            ) : (
              <>
                {/* Follow / Unfollow */}
                <button onClick={handleFollow} disabled={followLoading}
                  className={`text-sm px-5 py-2 rounded-2xl font-semibold transition-all ${isFollowing ? 'btn-outline' : 'btn-primary'}`}>
                  {followLoading
                    ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin inline-block" />
                    : isFollowing ? 'Unfollow' : 'Follow'
                  }
                </button>

                {/* Message button */}
                <button onClick={handleMessage}
                  className="btn-outline text-sm px-3 py-2 flex items-center gap-1.5">
                  <HiChat className="w-4 h-4" />
                  <span className="hidden sm:inline">Message</span>
                </button>

                <button onClick={handleShare} className="btn-outline text-sm px-3 py-2">
                  {copied ? <HiCheck className="w-4 h-4 text-green-400" /> : <HiShare className="w-4 h-4" />}
                </button>
              </>
            )}
          </div>
        </div>

        {/* Info */}
        <div className="flex items-center gap-2 mb-1 flex-wrap">
          <h1 className="text-xl font-black">{user.username}</h1>
          {user.isVerified && <HiBadgeCheck className="text-brand w-5 h-5" />}
          {user.isPrivate && <HiLockClosed className="text-white/30 w-4 h-4" />}
          {online && <span className="text-xs text-green-400 font-medium px-2 py-0.5 bg-green-400/10 rounded-full">Online</span>}
          {/* Follow back indicator */}
          {!isOwn && isFollowingBack && (
            <span className="text-xs text-white/30 bg-white/5 px-2 py-0.5 rounded-full">Follows you</span>
          )}
        </div>
        {user.fullName && <p className="text-white/50 text-sm mb-1">{user.fullName}</p>}
        {user.bio && <p className="text-sm text-white/80 mb-2 leading-relaxed">{user.bio}</p>}
        {user.website && (
          <a href={user.website} target="_blank" rel="noopener noreferrer"
            className="flex items-center gap-1 text-brand text-sm hover:underline w-fit mb-3">
            <HiGlobe className="w-3.5 h-3.5" />
            {user.website.replace(/^https?:\/\//, '')}
          </a>
        )}

        {/* Stats */}
        <div className="flex gap-6 mt-4">
          <div className="text-center">
            <p className="font-bold text-lg leading-tight">{user.postsCount ?? 0}</p>
            <p className="text-xs text-white/30">Posts</p>
          </div>
          <button onClick={() => setFollowModal('followers')} className="text-center hover:opacity-70 transition-opacity">
            <p className="font-bold text-lg leading-tight">{user.followers?.length ?? 0}</p>
            <p className="text-xs text-white/30">Followers</p>
          </button>
          <button onClick={() => setFollowModal('following')} className="text-center hover:opacity-70 transition-opacity">
            <p className="font-bold text-lg leading-tight">{user.following?.length ?? 0}</p>
            <p className="text-xs text-white/30">Following</p>
          </button>
        </div>
      </div>

      {/* Posts grid */}
      {data.isPrivate && !isOwn ? (
        <div className="text-center py-16 text-white/25 border-t border-white/5">
          <HiLockClosed className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="font-medium">This account is private</p>
          <p className="text-sm text-white/20 mt-1">Follow to see their posts</p>
        </div>
      ) : (
        <>
          <div className="border-t border-white/5" />
          <div className="grid grid-cols-3 gap-0.5 mt-0.5">
            {postsData?.posts?.map(p => (
              <Link key={p._id} to={`/post/${p._id}`} className="aspect-square overflow-hidden relative group" style={{ background: 'rgba(255,255,255,0.03)' }}>
                {p.media?.[0]?.type === 'video'
                  ? <video src={p.media[0].url} className="w-full h-full object-cover" />
                  : <img src={p.media?.[0]?.url} alt="" className="w-full h-full object-cover" loading="lazy" />
                }
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity" style={{ background: 'rgba(0,0,0,0.4)' }} />
              </Link>
            ))}
            {!postsData?.posts?.length && (
              <div className="col-span-3 text-center py-16 text-white/20 text-sm">No posts yet</div>
            )}
          </div>
        </>
      )}

      
        {followModal && (
          <FollowListModal username={username} type={followModal} onClose={() => setFollowModal(null)} />
        )}
      
    </div>
  );
}
