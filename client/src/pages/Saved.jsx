import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import { HiBookmark, HiFilm } from 'react-icons/hi';

export default function Saved() {
  const { data, isLoading } = useQuery({
    queryKey: ['saved'],
    queryFn:  () => api.get('/posts/saved').then(r => r.data),
  });

  return (
    <div className="max-w-3xl mx-auto px-3 sm:px-4 py-4">
      <div className="flex items-center gap-2 mb-5">
        <HiBookmark className="w-5 h-5 text-brand" />
        <h1 className="text-xl font-bold">Saved Posts</h1>
        {data?.posts?.length > 0 && <span className="text-white/25 text-sm ml-auto">{data.posts.length} posts</span>}
      </div>

      {isLoading && (
        <div className="grid grid-cols-3 gap-1">
          {Array.from({ length: 6 }).map((_, i) => <div key={i} className="aspect-square shimmer rounded-xl" />)}
        </div>
      )}

      {!isLoading && !data?.posts?.length && (
        <div className="card p-14 text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl mb-4"
            style={{ background: 'rgba(255,255,255,0.04)' }}>
            <HiBookmark className="w-7 h-7 text-white/20" />
          </div>
          <p className="text-white/50 font-medium">No saved posts</p>
          <p className="text-white/20 text-sm mt-1">Tap the bookmark on any post to save it here</p>
        </div>
      )}

      {data?.posts?.length > 0 && (
        <div className="grid grid-cols-3 gap-1">
          {data.posts.map(p => (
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
              <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity"
                style={{ background: 'rgba(0,0,0,0.4)' }} />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
