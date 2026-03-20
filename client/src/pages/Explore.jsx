import { useState } from 'react';
import { useQuery, useInfiniteQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import { HiSearch, HiHeart, HiBadgeCheck, HiFilm, HiX } from 'react-icons/hi';

export default function Explore() {
  const [q, setQ] = useState('');

  const { data: posts, isLoading } = useQuery({
    queryKey: ['explore-posts'],
    queryFn:  () => api.get('/posts/explore?limit=60').then(r => r.data.posts),
  });

  const { data: users, isFetching: searchLoading } = useQuery({
    queryKey: ['search-users', q],
    queryFn:  () => q.trim() ? api.get(`/users/search?q=${encodeURIComponent(q)}`).then(r => r.data.users) : Promise.resolve([]),
    enabled:  q.trim().length > 0,
  });

  const hashtagPosts = useQuery({
    queryKey: ['hashtag-posts', q],
    queryFn:  () => q.startsWith('#')
      ? api.get(`/posts/explore?hashtag=${encodeURIComponent(q.slice(1))}&limit=60`).then(r => r.data.posts)
      : Promise.resolve([]),
    enabled: q.startsWith('#') && q.length > 1,
  });

  const isHashtag = q.startsWith('#');
  const showResults = q.trim().length > 0;
  const displayPosts = isHashtag ? (hashtagPosts.data || []) : posts;

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-4 py-4">
      {/* Search */}
      <div className="relative mb-5">
        <HiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30 w-5 h-5" />
        <input value={q} onChange={e => setQ(e.target.value)}
          placeholder="Search users or #hashtags..."
          className="input pl-12 pr-10" />
        {q && (
          <button onClick={() => setQ('')} className="absolute right-4 top-1/2 -translate-y-1/2 text-white/30 hover:text-white">
            <HiX className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* User search results */}
      {showResults && !isHashtag && (
        <div className="mb-5">
          {searchLoading && (
            <div className="space-y-2">
              {[1,2,3].map(i => (
                <div key={i} className="card p-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full shimmer flex-shrink-0" />
                  <div className="flex-1 space-y-2"><div className="h-3 shimmer rounded w-1/3" /><div className="h-2 shimmer rounded w-1/4" /></div>
                </div>
              ))}
            </div>
          )}
          {!searchLoading && users?.length === 0 && (
            <p className="text-white/30 text-sm text-center py-6">No users found for "{q}"</p>
          )}
          {users && users.length > 0 && (
            <div className="card overflow-hidden mb-4" style={{ animation: 'fadeIn 0.2s ease' }}>
              {users.map((u, i) => (
                <Link key={u._id} to={`/profile/${u.username}`}
                  className="flex items-center gap-3 px-4 py-3.5 hover:bg-white/[0.03] transition-colors"
                  style={{ borderBottom: i < users.length-1 ? '1px solid rgba(255,255,255,0.04)' : 'none' }}>
                  <img src={u.avatar} alt="" className="w-10 h-10 rounded-full object-cover" loading="lazy" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1">
                      <p className="font-semibold text-sm">{u.username}</p>
                      {u.isVerified && <HiBadgeCheck className="w-4 h-4 text-brand flex-shrink-0" />}
                    </div>
                    {u.fullName && <p className="text-xs text-white/30 truncate">{u.fullName}</p>}
                  </div>
                  <span className="text-xs text-white/20 flex-shrink-0">{u.followers?.length ?? 0} followers</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Hashtag label */}
      {isHashtag && q.length > 1 && (
        <div className="flex items-center gap-2 mb-4">
          <span className="text-brand font-bold text-lg">{q}</span>
          <span className="text-white/30 text-sm">{hashtagPosts.data?.length ?? 0} posts</span>
        </div>
      )}

      {/* Posts grid */}
      {isLoading && !showResults && (
        <div className="grid grid-cols-3 gap-1">
          {Array.from({ length: 12 }).map((_, i) => <div key={i} className="aspect-square shimmer rounded-xl" />)}
        </div>
      )}

      {displayPosts && (
        <div className="grid grid-cols-3 gap-1">
          {displayPosts.map(p => (
            <Link key={p._id} to={`/post/${p._id}`}
              className="aspect-square overflow-hidden rounded-xl relative group"
              style={{ background: 'rgba(255,255,255,0.03)' }}>
              {p.media?.[0]?.type === 'video' ? (
                <>
                  <video src={p.media[0].url} className="w-full h-full object-cover" />
                  <div className="absolute top-2 right-2"><HiFilm className="w-4 h-4 text-white drop-shadow" /></div>
                </>
              ) : (
                <img src={p.media?.[0]?.url} alt="" className="w-full h-full object-cover" loading="lazy" />
              )}
              <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2"
                style={{ background: 'rgba(0,0,0,0.5)' }}>
                <HiHeart className="w-5 h-5 text-white" />
                <span className="text-white font-bold text-sm">{p.likes?.length ?? 0}</span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {displayPosts?.length === 0 && !isLoading && (
        <div className="text-center py-16 text-white/25">
          <p className="text-sm">No posts found</p>
        </div>
      )}
    </div>
  );
}
