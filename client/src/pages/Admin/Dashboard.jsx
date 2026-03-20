import { useQuery } from '@tanstack/react-query';
import api from '../../utils/api';
import { HiUsers, HiPhotograph, HiFilm, HiFlag, HiSpeakerphone, HiTrendingUp } from 'react-icons/hi';

const Stat = ({ icon: Icon, label, value, color, sub }) => (
  <div className="card p-5">
    <div className="flex items-center justify-between mb-3">
      <div className={`p-2.5 rounded-xl ${color}`}><Icon className="w-5 h-5 text-white" /></div>
    </div>
    <p className="text-2xl font-black">{value ?? '—'}</p>
    <p className="text-sm text-gray-500 mt-0.5">{label}</p>
    {sub && <p className="text-xs text-gray-600 mt-1">{sub}</p>}
  </div>
);

const MiniBar = ({ value, max, color }) => (
  <div className="h-1.5 bg-white/5 rounded-full overflow-hidden mt-2">
    <div className={`h-full ${color} rounded-full transition-all`} style={{ width: `${Math.min(100, (value / (max || 1)) * 100)}%` }} />
  </div>
);

export default function Dashboard() {
  const { data } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: () => api.get('/admin/dashboard').then(r => r.data),
  });
  const s = data?.stats;

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center gap-2 mb-6">
        <HiTrendingUp className="w-6 h-6 text-brand" />
        <h1 className="text-2xl font-black">Admin Dashboard</h1>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <Stat icon={HiUsers}        label="Total Users"   value={s?.users}          color="bg-blue-500/20"   />
        <Stat icon={HiPhotograph}   label="Posts"         value={s?.posts}          color="bg-green-500/20"  />
        <Stat icon={HiFilm}         label="Reels"         value={s?.reels}          color="bg-purple-500/20" />
        <Stat icon={HiFlag}         label="Pending Reports" value={s?.pendingReports} color="bg-red-500/20"  />
        <Stat icon={HiSpeakerphone} label="Active Ads"    value={s?.activeAds}      color="bg-brand/20"      />
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        {/* Recent Users */}
        <div className="card p-5">
          <h2 className="font-bold mb-4 text-sm uppercase tracking-wide text-gray-400">Recent Users</h2>
          <div className="space-y-3">
            {!data?.recentUsers?.length && <p className="text-gray-600 text-sm text-center py-4">No users yet</p>}
            {data?.recentUsers?.map(u => (
              <div key={u._id} className="flex items-center gap-3">
                <img src={u.avatar} alt="" className="w-9 h-9 rounded-full object-cover" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{u.username}</p>
                  <p className="text-xs text-gray-600 capitalize">{u.role?.replace('_',' ')}</p>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                  u.role === 'super_admin' ? 'bg-brand/20 text-brand' :
                  u.role === 'admin' ? 'bg-yellow-500/20 text-yellow-400' :
                  u.role === 'moderator' ? 'bg-blue-500/20 text-blue-400' :
                  'bg-white/5 text-gray-500'}`}>
                  {u.role?.replace('_',' ')}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Pending Reports */}
        <div className="card p-5">
          <h2 className="font-bold mb-4 text-sm uppercase tracking-wide text-gray-400">Pending Reports</h2>
          <div className="space-y-3">
            {data?.recentReports?.length === 0 && (
              <div className="text-center py-6">
                <HiFlag className="w-8 h-8 text-gray-700 mx-auto mb-2" />
                <p className="text-gray-600 text-sm">No pending reports</p>
              </div>
            )}
            {data?.recentReports?.map(r => (
              <div key={r._id} className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-red-500/10 flex items-center justify-center flex-shrink-0">
                  <HiFlag className="w-4 h-4 text-red-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm capitalize font-medium">{r.reason?.replace('_',' ')}</p>
                  <p className="text-xs text-gray-500 truncate">by {r.reporter?.username}</p>
                </div>
                <span className="text-xs text-yellow-400 bg-yellow-400/10 px-2 py-0.5 rounded-full capitalize">{r.status}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Platform overview */}
        <div className="card p-5 md:col-span-2">
          <h2 className="font-bold mb-4 text-sm uppercase tracking-wide text-gray-400">Platform Overview</h2>
          <div className="grid grid-cols-3 gap-6">
            {[
              { label: 'Posts per User', value: s?.users ? (s.posts / s.users).toFixed(1) : 0, max: 10, color: 'bg-green-500' },
              { label: 'Report Rate', value: s?.posts ? ((s.pendingReports / s.posts) * 100).toFixed(1) + '%' : '0%', max: 100, color: 'bg-red-500', raw: s?.posts ? (s.pendingReports / s.posts) * 100 : 0 },
              { label: 'Active Ads', value: s?.activeAds || 0, max: 20, color: 'bg-brand' },
            ].map(item => (
              <div key={item.label}>
                <p className="text-2xl font-black">{item.value}</p>
                <p className="text-xs text-gray-500 mt-0.5">{item.label}</p>
                <MiniBar value={item.raw ?? item.value} max={item.max} color={item.color} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
