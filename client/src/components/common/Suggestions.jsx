import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { useState } from 'react';
import { HiBadgeCheck } from 'react-icons/hi';

export default function Suggestions() {
  const { data, refetch } = useQuery({
    queryKey: ['suggestions'],
    queryFn: () => api.get('/users/suggestions').then(r => r.data),
  });
  const [followed, setFollowed] = useState(new Set());

  const handleFollow = async (id) => {
    try {
      await api.post(`/users/${id}/follow`);
      setFollowed(p => new Set([...p, id]));
    } catch { toast.error('Error following user'); }
  };

  if (!data?.users?.length) return null;

  return (
    <div className="card p-4">
      <p className="text-xs text-white/35 font-semibold uppercase tracking-wider mb-4">Suggested For You</p>
      <div className="space-y-3">
        {data.users.slice(0, 5).map(u => (
          <div key={u._id} className="flex items-center justify-between gap-2">
            <Link to={`/profile/${u.username}`} className="flex items-center gap-2.5 min-w-0">
              <img src={u.avatar} alt="" className="w-8 h-8 rounded-full object-cover flex-shrink-0" loading="lazy" />
              <div className="min-w-0">
                <div className="flex items-center gap-1">
                  <p className="text-sm font-medium truncate">{u.username}</p>
                  {u.isVerified && <HiBadgeCheck className="w-3.5 h-3.5 text-brand flex-shrink-0" />}
                </div>
                <p className="text-xs text-white/25">{u.followers?.length ?? 0} followers</p>
              </div>
            </Link>
            {followed.has(u._id)
              ? <span className="text-xs text-white/35 flex-shrink-0">Following</span>
              : <button onClick={() => handleFollow(u._id)}
                  className="text-brand text-xs font-semibold hover:text-brand/80 transition-colors flex-shrink-0">
                  Follow
                </button>
            }
          </div>
        ))}
      </div>
    </div>
  );
}
