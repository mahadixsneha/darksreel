import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import { formatDistance } from 'date-fns';
import { HiFlag } from 'react-icons/hi';

const statusColors = {
  pending:   'text-yellow-400 bg-yellow-400/10',
  reviewed:  'text-blue-400  bg-blue-400/10',
  resolved:  'text-green-400 bg-green-400/10',
  dismissed: 'text-gray-400  bg-gray-400/10',
};

export default function AdminReports() {
  const qc = useQueryClient();
  const [status, setStatus] = useState('pending');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-reports', status],
    queryFn: () => api.get(`/admin/reports?status=${status}`).then(r => r.data),
  });

  const review = async (id, newStatus) => {
    await api.put(`/admin/reports/${id}`, { status: newStatus, reviewNote: 'Reviewed by admin' });
    qc.invalidateQueries({ queryKey: ['admin-reports'] });
    toast.success('Report updated');
  };

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto mt-14 md:mt-0">
      <div className="flex items-center gap-2 mb-5">
        <HiFlag className="w-5 h-5 text-brand" />
        <h1 className="text-xl md:text-2xl font-black">Reports</h1>
      </div>

      {/* Status tabs */}
      <div className="flex gap-2 mb-5 overflow-x-auto scrollbar-none pb-1">
        {['pending','reviewed','resolved','dismissed'].map(s => (
          <button key={s} onClick={() => setStatus(s)}
            className={`px-4 py-2 rounded-xl text-sm capitalize transition-all whitespace-nowrap flex-shrink-0 ${status === s ? 'bg-brand text-white font-semibold' : 'bg-white/5 text-gray-400 hover:text-white'}`}>
            {s}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {isLoading && Array.from({ length: 3 }).map((_, i) => <div key={i} className="card p-4 h-20 shimmer" />)}

        {data?.reports?.map(r => (
          <div key={r._id} className="card p-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-red-500/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                <HiFlag className="w-4 h-4 text-red-400" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span className="text-sm font-semibold capitalize">{r.reason?.replace('_',' ')}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${statusColors[r.status]}`}>{r.status}</span>
                  <span className="text-xs text-gray-500 capitalize bg-white/5 px-2 py-0.5 rounded-full">{r.targetType}</span>
                </div>
                <p className="text-xs text-gray-500">
                  By <span className="text-gray-300">{r.reporter?.username}</span>
                  {r.reporter && <img src={r.reporter.avatar} alt="" className="inline w-4 h-4 rounded-full ml-1 align-middle" />}
                </p>
                {r.description && <p className="text-xs text-gray-600 mt-1 line-clamp-2">{r.description}</p>}
                <p className="text-xs text-gray-700 mt-1">{formatDistance(new Date(r.createdAt), new Date(), { addSuffix: true })}</p>
              </div>
            </div>
            {r.status === 'pending' && (
              <div className="flex gap-2 mt-3 ml-12">
                <button onClick={() => review(r._id, 'resolved')} className="flex-1 py-2 bg-green-500/20 text-green-400 text-xs rounded-xl hover:bg-green-500/30 font-medium transition-colors">Resolve</button>
                <button onClick={() => review(r._id, 'dismissed')} className="flex-1 py-2 bg-gray-500/20 text-gray-400 text-xs rounded-xl hover:bg-gray-500/30 font-medium transition-colors">Dismiss</button>
              </div>
            )}
          </div>
        ))}

        {!isLoading && !data?.reports?.length && (
          <div className="text-center py-16 text-gray-600">
            <HiFlag className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p>No {status} reports</p>
          </div>
        )}
      </div>
    </div>
  );
}
