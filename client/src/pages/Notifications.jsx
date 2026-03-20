import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useSocket } from '../context/SocketContext';
import api from '../utils/api';
import { formatDistance } from 'date-fns';
import { HiHeart, HiChat, HiUserAdd, HiBell, HiFilm, HiAtSymbol, HiCheck } from 'react-icons/hi';
import toast from 'react-hot-toast';

const typeIcon = {
  like:           { icon: HiHeart,    color: '#f87171', bg: 'rgba(248,113,113,0.1)' },
  comment:        { icon: HiChat,     color: '#60a5fa', bg: 'rgba(96,165,250,0.1)' },
  follow:         { icon: HiUserAdd,  color: '#34d399', bg: 'rgba(52,211,153,0.1)' },
  follow_request: { icon: HiUserAdd,  color: '#fbbf24', bg: 'rgba(251,191,36,0.1)' },
  reel_like:      { icon: HiFilm,     color: '#a78bfa', bg: 'rgba(167,139,250,0.1)' },
  mention:        { icon: HiAtSymbol, color: '#ff2d55', bg: 'rgba(255,45,85,0.1)' },
  system:         { icon: HiBell,     color: '#9ca3af', bg: 'rgba(156,163,175,0.1)' },
};

const typeText = {
  like:           'liked your post',
  comment:        'commented on your post',
  follow:         'started following you',
  follow_request: 'requested to follow you',
  reel_like:      'liked your reel',
  mention:        'mentioned you',
};

export default function Notifications() {
  const { clearUnread, newNotif } = useSocket();
  const qc = useQueryClient();
  const [acceptedIds, setAcceptedIds] = useState(new Set());

  const { data, refetch } = useQuery({
    queryKey: ['notifications'],
    queryFn:  () => api.get('/notifications').then(r => r.data),
  });

  // Mark as read when page opens
  useEffect(() => {
    if (data) {
      api.put('/notifications/read').catch(() => {});
      clearUnread();
    }
  }, [data]);

  // Refetch when new notification arrives
  useEffect(() => {
    if (newNotif) refetch();
  }, [newNotif]);

  const handleAcceptFollow = async (senderId) => {
    try {
      await api.post(`/users/${senderId}/accept-follow`);
      setAcceptedIds(p => new Set([...p, senderId]));
      qc.invalidateQueries({ queryKey: ['notifications'] });
      toast.success('Follow request accepted!');
    } catch { toast.error('Error'); }
  };

  const notifications = data?.notifications || [];

  return (
    <div className="max-w-xl mx-auto px-3 sm:px-4 py-4">
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-xl font-bold">Notifications</h1>
        {data?.unreadCount > 0 && (
          <span className="text-xs text-white/30">{data.unreadCount} unread</span>
        )}
      </div>

      <div className="space-y-1">
        {notifications.length === 0 && (
          <div className="card p-14 text-center">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl mb-4" style={{ background: 'rgba(255,255,255,0.04)' }}>
              <HiBell className="w-7 h-7 text-white/20" />
            </div>
            <p className="text-white/50 font-medium">No notifications yet</p>
            <p className="text-white/20 text-sm mt-1">We'll notify you when something happens</p>
          </div>
        )}

        {notifications.map(n => {
          const t = typeIcon[n.type] || typeIcon.system;
          const Icon = t.icon;
          const isFollowReq = n.type === 'follow_request';
          const accepted = acceptedIds.has(n.sender?._id);

          return (
            <div key={n._id}
              className="flex items-center gap-3 p-4 rounded-2xl transition-colors"
              style={{ background: !n.isRead ? 'rgba(255,255,255,0.025)' : 'transparent', border: !n.isRead ? '1px solid rgba(255,255,255,0.05)' : '1px solid transparent' }}>

              <div className="relative flex-shrink-0">
                {n.sender ? (
                  <Link to={`/profile/${n.sender.username}`}>
                    <img src={n.sender.avatar} alt="" className="w-10 h-10 rounded-full object-cover" loading="lazy" />
                  </Link>
                ) : (
                  <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ background: t.bg }}>
                    <Icon style={{ width: 20, height: 20, color: t.color }} />
                  </div>
                )}
                <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full flex items-center justify-center border-2 border-[#0d0d0d]"
                  style={{ background: t.bg }}>
                  <Icon style={{ width: 10, height: 10, color: t.color }} />
                </div>
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-sm">
                  {n.sender && (
                    <Link to={`/profile/${n.sender.username}`} className="font-semibold hover:text-brand transition-colors mr-1">
                      {n.sender.username}
                    </Link>
                  )}
                  <span className="text-white/50">{typeText[n.type] || n.message}</span>
                </p>
                <p className="text-xs text-white/20 mt-0.5">
                  {formatDistance(new Date(n.createdAt), new Date(), { addSuffix: true })}
                </p>
              </div>

              {isFollowReq && n.sender && (
                <button onClick={() => handleAcceptFollow(n.sender._id)} disabled={accepted}
                  className={`flex-shrink-0 flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-xl transition-all ${accepted ? 'bg-white/5 text-white/30' : 'bg-brand hover:bg-brand/90 text-white'}`}>
                  {accepted ? <><HiCheck className="w-3 h-3" />Accepted</> : 'Accept'}
                </button>
              )}

              {!isFollowReq && n.post?.media?.[0] && (
                <Link to={`/post/${n.post._id}`} className="flex-shrink-0">
                  <img src={n.post.media[0].url} alt="" className="w-11 h-11 rounded-xl object-cover" loading="lazy" />
                </Link>
              )}

              {!n.isRead && <div className="w-2 h-2 rounded-full bg-brand flex-shrink-0" />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
