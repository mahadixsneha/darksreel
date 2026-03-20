export default function PostSkeleton() {
  return (
    <div className="card overflow-hidden">
      <div className="flex items-center gap-3 p-4">
        <div className="w-10 h-10 rounded-full shimmer flex-shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-3 shimmer rounded-lg w-1/3" />
          <div className="h-2 shimmer rounded-lg w-1/4" />
        </div>
      </div>
      <div className="h-72 shimmer" />
      <div className="p-4 space-y-2.5">
        <div className="flex gap-4">
          <div className="h-6 w-6 shimmer rounded-full" />
          <div className="h-6 w-6 shimmer rounded-full" />
          <div className="h-6 w-6 shimmer rounded-full" />
        </div>
        <div className="h-3 shimmer rounded-lg w-1/4" />
        <div className="h-3 shimmer rounded-lg w-3/4" />
        <div className="h-3 shimmer rounded-lg w-1/2" />
      </div>
    </div>
  );
}
