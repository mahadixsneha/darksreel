import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import api from '../../utils/api';
import { HiX, HiBadgeCheck } from 'react-icons/hi';

export default function FollowListModal({ username, type, onClose }) {
  const { data, isLoading } = useQuery({
    queryKey: ['profile', username],
    queryFn:  () => api.get(`/users/${username}`).then(r => r.data),
  });

  const list = type === 'followers' ? data?.user?.followers : data?.user?.following;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 sm:p-4"
      style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)', animation: 'fadeIn 0.2s ease' }}
      onClick={onClose}>
      <div
        className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl overflow-hidden"
        style={{ background: '#161616', border: '1px solid rgba(255,255,255,0.07)', animation: 'drawerUp 0.35s cubic-bezier(0.22,1,0.36,1)', maxHeight: '75vh' }}
        onClick={e => e.stopPropagation()}>

        {/* Handle */}
        <div className="flex justify-center pt-3 pb-1 sm:hidden">
          <div className="w-10 h-1 rounded-full" style={{ background: 'rgba(255,255,255,0.12)' }} />
        </div>

        <div className="flex items-center justify-between px-5 py-4"
          style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          <h3 className="font-bold capitalize">{type}</h3>
          <button onClick={onClose} className="text-white/30 hover:text-white p-1 rounded-xl hover:bg-white/5">
            <HiX className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto no-scrollbar" style={{ maxHeight: '60vh' }}>
          {isLoading && (
            <div className="flex justify-center py-10">
              <div className="w-6 h-6 border-2 border-brand border-t-transparent rounded-full animate-spin" />
            </div>
          )}
          {!isLoading && !list?.length && (
            <p className="text-white/25 text-center py-12 text-sm">No {type} yet</p>
          )}
          {list?.map(u => (
            <Link key={u._id} to={`/profile/${u.username}`} onClick={onClose}
              className="flex items-center gap-3 px-5 py-3.5 hover:bg-white/[0.03] transition-colors">
              <div className="relative">
                <img src={u.avatar} alt="" className="w-10 h-10 rounded-full object-cover" loading="lazy" />
                {u.isOnline && <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-[#161616]" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1">
                  <p className="font-semibold text-sm truncate">{u.username}</p>
                  {u.isVerified && <HiBadgeCheck className="w-3.5 h-3.5 text-brand flex-shrink-0" />}
                </div>
                {u.fullName && <p className="text-xs text-white/30 truncate">{u.fullName}</p>}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
