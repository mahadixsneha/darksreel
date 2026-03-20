import { useEffect } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useInView } from 'react-intersection-observer';
import api from '../utils/api';
import PostCard from '../components/Post/PostCard';
import StoryBar from '../components/Story/StoryBar';
import PostSkeleton from '../components/common/PostSkeleton';
import { HiUserGroup } from 'react-icons/hi';

export default function Home() {
  const { ref, inView } = useInView();

  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } = useInfiniteQuery({
    queryKey: ['feed'],
    queryFn: async ({ pageParam = 1 }) => {
      const { data } = await api.get(`/posts/feed?page=${pageParam}&limit=10`);
      return data;
    },
    getNextPageParam: (last, pages) => last.hasMore ? pages.length + 1 : undefined,
  });

  useEffect(() => {
    if (inView && hasNextPage && !isFetchingNextPage) fetchNextPage();
  }, [inView, hasNextPage, isFetchingNextPage]);

  const posts = data?.pages?.flatMap(p => p.posts) ?? [];

  return (
    <div className="max-w-2xl mx-auto px-3 sm:px-4 py-3 sm:py-4">
      <StoryBar />
      <div className="mt-3 sm:mt-4 space-y-3 sm:space-y-4">
        {isLoading && Array.from({ length: 3 }).map((_, i) => <PostSkeleton key={i} />)}

        {!isLoading && posts.length === 0 && (
          <div className="card p-10 sm:p-14 text-center">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-white/[0.04] mb-4">
              <HiUserGroup className="w-7 h-7 text-white/25" />
            </div>
            <p className="font-semibold text-white/70">No posts yet</p>
            <p className="text-white/30 text-sm mt-1">Follow people to see their posts here</p>
          </div>
        )}

        {posts.map(post => <PostCard key={post._id} post={post} />)}

        <div ref={ref} className="h-4">
          {isFetchingNextPage && <PostSkeleton />}
        </div>
      </div>
    </div>
  );
}
