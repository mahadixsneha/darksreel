import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

import { HiBan, HiTrash, HiBadgeCheck, HiPlus, HiSearch, HiX } from 'react-icons/hi';

const roleColors = {
  user: 'text-gray-400 bg-gray-400/10',
  moderator: 'text-blue-400 bg-blue-400/10',
  admin: 'text-yellow-400 bg-yellow-400/10',
  super_admin: 'text-brand bg-brand/10',
};

export default function AdminUsers() {
  const { user: me } = useAuth();
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [role, setRole]     = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [newUser, setNewUser] = useState({ username: '', email: '', password: '', role: 'moderator', forcePasswordChange: false });
  const hierarchy = { user: 0, moderator: 1, admin: 2, super_admin: 3 };

  const { data, isLoading } = useQuery({
    queryKey: ['admin-users', search, role],
    queryFn: () => api.get(`/admin/users?search=${search}&role=${role}&limit=50`).then(r => r.data),
  });

  const banUser = async (id, isBanned) => {
    const reason = isBanned ? '' : prompt('Ban reason (required):');
    if (!isBanned && !reason?.trim()) return;
    await api.put(`/admin/users/${id}`, { isBanned: !isBanned, banReason: reason || '' });
    qc.invalidateQueries({ queryKey: ['admin-users'] });
    toast.success(isBanned ? 'User unbanned' : 'User banned');
  };

  const deleteUser = async (id) => {
    if (!confirm('Delete this user permanently?')) return;
    await api.delete(`/admin/users/${id}`);
    qc.invalidateQueries({ queryKey: ['admin-users'] });
    toast.success('User deleted');
  };

  const verifyUser = async (id, isVerified) => {
    await api.put(`/admin/users/${id}`, { isVerified: !isVerified });
    qc.invalidateQueries({ queryKey: ['admin-users'] });
    toast.success(isVerified ? 'Verification removed' : 'User verified');
  };

  const createAdmin = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/users', newUser);
      toast.success('Created!');
      setShowCreate(false);
      setNewUser({ username: '', email: '', password: '', role: 'moderator', forcePasswordChange: false });
      qc.invalidateQueries({ queryKey: ['admin-users'] });
    } catch (err) { toast.error(err.response?.data?.message || 'Error'); }
  };

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto mt-14 md:mt-0">
      <div className="flex items-center gap-3 mb-5 flex-wrap">
        <h1 className="text-xl md:text-2xl font-black">Manage Users</h1>
        <span className="text-sm text-gray-500">{data?.total ?? 0} total</span>
        {['admin','super_admin'].includes(me?.role) && (
          <button onClick={() => setShowCreate(true)} className="ml-auto btn-primary text-sm px-4 py-2 flex items-center gap-1.5">
            <HiPlus className="w-4 h-4" /> Add Admin
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-4 flex-wrap">
        <div className="relative flex-1 min-w-[160px]">
          <HiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search users..." className="input pl-9 h-10 text-sm" />
        </div>
        <select value={role} onChange={e => setRole(e.target.value)} className="input h-10 text-sm w-auto min-w-[120px]">
          <option value="">All Roles</option>
          <option value="user">User</option>
          <option value="moderator">Moderator</option>
          <option value="admin">Admin</option>
          <option value="super_admin">Super Admin</option>
        </select>
      </div>

      {/* Users list */}
      <div className="space-y-2">
        {isLoading && Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="card p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full shimmer flex-shrink-0" />
            <div className="flex-1 space-y-2"><div className="h-3 shimmer rounded w-1/3" /><div className="h-2 shimmer rounded w-1/4" /></div>
          </div>
        ))}

        {data?.users?.map(u => (
          <div key={u._id} className="card p-3 md:p-4 flex items-center gap-3">
            <img src={u.avatar} alt="" className="w-10 h-10 rounded-full object-cover flex-shrink-0" loading="lazy" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-semibold text-sm">{u.username}</p>
                {u.isBanned && <span className="text-xs text-red-400 bg-red-400/10 px-1.5 py-0.5 rounded-md">Banned</span>}
                {u.isVerified && <span className="text-xs text-brand bg-brand/10 px-1.5 py-0.5 rounded-md">Verified</span>}
              </div>
              <p className="text-xs text-gray-500 truncate">{u.email}</p>
            </div>
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize flex-shrink-0 hidden sm:block ${roleColors[u.role] || roleColors.user}`}>
              {u.role?.replace('_',' ')}
            </span>
            <div className="flex items-center gap-1 flex-shrink-0">
              <button onClick={() => verifyUser(u._id, u.isVerified)}
                title={u.isVerified ? 'Remove verification' : 'Verify user'}
                className={`p-2 rounded-lg transition-colors ${u.isVerified ? 'text-brand bg-brand/10' : 'text-gray-500 hover:text-brand hover:bg-brand/10'}`}>
                <HiBadgeCheck className="w-4 h-4" />
              </button>
              {u.role !== 'super_admin' && (
                <>
                  <button onClick={() => banUser(u._id, u.isBanned)}
                    title={u.isBanned ? 'Unban' : 'Ban'}
                    className={`p-2 rounded-lg transition-colors ${u.isBanned ? 'text-yellow-400 bg-yellow-400/10' : 'text-gray-500 hover:text-yellow-400 hover:bg-yellow-400/10'}`}>
                    <HiBan className="w-4 h-4" />
                  </button>
                  {me?.role === 'super_admin' && (
                    <button onClick={() => deleteUser(u._id)} title="Delete"
                      className="p-2 rounded-lg text-gray-500 hover:text-red-400 hover:bg-red-400/10 transition-colors">
                      <HiTrash className="w-4 h-4" />
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        ))}

        {!isLoading && !data?.users?.length && (
          <div className="text-center py-16 text-gray-600"><p>No users found</p></div>
        )}
      </div>

      {/* Create modal */}
      
        {showCreate && (
          <div style={{ animation: 'fadeIn 0.2s ease' }}
            className="fixed inset-0 bg-black/70 z-50 flex items-end md:items-center justify-center p-4"
            onClick={() => setShowCreate(false)}>
            <div style={{ animation: 'drawerUp 0.35s cubic-bezier(0.22,1,0.36,1)' }}
              className="bg-[#111] border border-white/5 rounded-2xl p-6 w-full max-w-md"
              onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-bold text-lg">Create Admin / Moderator</h2>
                <button onClick={() => setShowCreate(false)} className="text-gray-500 hover:text-white p-1"><HiX className="w-5 h-5" /></button>
              </div>
              <form onSubmit={createAdmin} className="space-y-3">
                <input placeholder="Username" className="input" required value={newUser.username} onChange={e=>setNewUser(p=>({...p,username:e.target.value}))} />
                <input placeholder="Email" type="email" className="input" required value={newUser.email} onChange={e=>setNewUser(p=>({...p,email:e.target.value}))} />
                <input placeholder="Password" type="password" className="input" required value={newUser.password} onChange={e=>setNewUser(p=>({...p,password:e.target.value}))} />
                <select className="input" value={newUser.role} onChange={e=>setNewUser(p=>({...p,role:e.target.value}))}>
                  <option value="moderator">Moderator</option>
                  {me?.role === 'super_admin' && <option value="admin">Admin</option>}
                </select>
                <label className="flex items-center gap-3 cursor-pointer py-1">
                  <button type="button" onClick={() => setNewUser(p=>({...p,forcePasswordChange:!p.forcePasswordChange}))}
                    className={`relative w-10 h-5 rounded-full transition-colors ${newUser.forcePasswordChange ? 'bg-brand' : 'bg-white/10'}`}>
                    <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${newUser.forcePasswordChange ? 'translate-x-5' : 'translate-x-0.5'}`} />
                  </button>
                  <span className="text-sm text-gray-300">Force password change on first login</span>
                </label>
                <button type="submit" className="btn-primary w-full h-11">Create</button>
              </form>
            </div>
          </div>
        )}
      
    </div>
  );
}
