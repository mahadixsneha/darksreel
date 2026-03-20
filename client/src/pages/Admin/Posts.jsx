import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { HiTrash, HiFlag, HiFilm, HiPhotograph } from 'react-icons/hi';
import { Link } from 'react-router-dom';

export default function AdminPosts() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['admin-posts'],
    queryFn: () => api.get('/admin/posts?limit=50').then(r => r.data),
  });

  const deletePost = async (id) => {
    if (!confirm('Delete this post?')) return;
    await api.delete(`/posts/${id}`);
    qc.invalidateQueries({ queryKey: ['admin-posts'] });
    toast.success('Post deleted');
  };

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto mt-14 md:mt-0">
      <div className="flex items-center gap-2 mb-6">
        <HiPhotograph className="w-5 h-5 text-brand" />
        <h1 className="text-xl md:text-2xl font-black">Manage Posts</h1>
        <span className="text-sm text-gray-500 ml-auto">{data?.total ?? 0} posts</span>
      </div>

      {isLoading && (
        <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-1.5">
          {Array.from({ length: 12 }).map((_, i) => <div key={i} className="aspect-square shimmer rounded-xl" />)}
        </div>
      )}

      <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-1.5">
        {data?.posts?.map(p => (
          <div key={p._id} className="relative group aspect-square rounded-xl overflow-hidden bg-white/5">
            {p.media?.[0]?.type === 'video' ? (
              <>
                <div className="w-full h-full flex items-center justify-center bg-white/5">
                  <HiFilm className="w-8 h-8 text-gray-600" />
                </div>
                <div className="absolute top-1.5 right-1.5"><HiFilm className="w-3.5 h-3.5 text-white drop-shadow" /></div>
              </>
            ) : (
              <img src={p.media?.[0]?.url} alt="" className="w-full h-full object-cover" loading="lazy" />
            )}
            {p.isFlagged && <div className="absolute top-1.5 left-1.5"><HiFlag className="w-3.5 h-3.5 text-red-400 drop-shadow" /></div>}

            {/* Hover overlay */}
            <div className="absolute inset-0 bg-black/80 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2 p-2">
              <p className="text-white text-xs font-semibold truncate w-full text-center">@{p.author?.username}</p>
              <div className="flex items-center gap-3 text-xs text-gray-300">
                <span className="flex items-center gap-0.5">❤ {p.likes?.length ?? 0}</span>
              </div>
              <button onClick={() => deletePost(p._id)}
                className="bg-red-500 hover:bg-red-400 text-white text-xs px-3 py-1.5 rounded-lg flex items-center gap-1 transition-colors">
                <HiTrash className="w-3 h-3" /> Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {!isLoading && !data?.posts?.length && (
        <div className="text-center py-16 text-gray-600">
          <HiPhotograph className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>No posts found</p>
        </div>
      )}
    </div>
  );
}
