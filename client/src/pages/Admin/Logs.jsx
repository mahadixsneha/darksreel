import { useQuery } from '@tanstack/react-query';
import api from '../../utils/api';
import { formatDistance } from 'date-fns';
import { HiClipboardList } from 'react-icons/hi';

export default function AdminLogs() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-logs'],
    queryFn: () => api.get('/admin/logs').then(r => r.data),
  });

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto mt-14 md:mt-0">
      <div className="flex items-center gap-2 mb-5">
        <HiClipboardList className="w-5 h-5 text-brand" />
        <h1 className="text-xl md:text-2xl font-black">Activity Logs</h1>
      </div>
      <div className="space-y-2">
        {isLoading && Array.from({ length: 6 }).map((_, i) => <div key={i} className="card p-4 h-16 shimmer" />)}
        {data?.logs?.map(log => (
          <div key={log._id} className="card p-3 md:p-4 flex items-center gap-3">
            <img src={log.admin?.avatar} alt="" className="w-8 h-8 rounded-full object-cover flex-shrink-0" loading="lazy" />
            <div className="flex-1 min-w-0">
              <p className="text-sm"><span className="font-semibold">{log.admin?.username}</span>{' '}
                <span className="text-gray-400">{log.action?.replace('_',' ')}</span>
              </p>
              <p className="text-xs text-gray-600 mt-0.5">{formatDistance(new Date(log.createdAt), new Date(), { addSuffix: true })}</p>
            </div>
            <span className="text-xs text-gray-600 bg-white/5 px-2 py-0.5 rounded-full capitalize flex-shrink-0 hidden sm:block">
              {log.targetType || 'system'}
            </span>
          </div>
        ))}
        {!isLoading && !data?.logs?.length && (
          <div className="text-center py-16 text-gray-600">
            <HiClipboardList className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p>No activity logs yet</p>
          </div>
        )}
      </div>
    </div>
  );
}
