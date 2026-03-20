import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { HiChartBar, HiUsers, HiPhotograph, HiFlag, HiSpeakerphone, HiCode, HiClipboardList, HiArrowLeft, HiMenu, HiX, HiShieldCheck } from 'react-icons/hi';
import { useAuth } from '../../context/AuthContext';

const items = [
  { to: '/admin',         label: 'Dashboard', icon: HiChartBar,       end: true },
  { to: '/admin/users',   label: 'Users',     icon: HiUsers },
  { to: '/admin/posts',   label: 'Posts',     icon: HiPhotograph },
  { to: '/admin/reports', label: 'Reports',   icon: HiFlag },
  { to: '/admin/ads',     label: 'Ads',       icon: HiSpeakerphone,   minRole: 'admin' },
  { to: '/admin/scripts', label: 'Scripts',   icon: HiCode,           minRole: 'super_admin' },
  { to: '/admin/logs',    label: 'Logs',      icon: HiClipboardList,  minRole: 'admin' },
];

const hierarchy = { user: 0, moderator: 1, admin: 2, super_admin: 3 };

export default function AdminSidebar() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const level = hierarchy[user?.role] ?? 0;
  const [open, setOpen] = useState(false);
  const visibleItems = items.filter(i => !i.minRole || level >= (hierarchy[i.minRole] ?? 0));

  const NavContent = () => (
    <>
      <div className="flex items-center gap-3 px-3 mb-6">
        <div className="w-9 h-9 rounded-xl bg-brand/10 border border-brand/20 flex items-center justify-center">
          <HiShieldCheck className="w-5 h-5 text-brand" />
        </div>
        <div>
          <h1 className="text-lg font-black leading-none">Admin<span className="text-brand">Panel</span></h1>
          <p className="text-[10px] text-brand uppercase tracking-widest capitalize mt-0.5">{user?.role?.replace('_',' ')}</p>
        </div>
      </div>
      <nav className="flex-1 space-y-0.5">
        {visibleItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-sm ${isActive ? 'bg-brand text-white font-semibold' : 'text-white/50 hover:bg-white/[0.03] hover:text-white'}`
            }>
            <Icon className="w-5 h-5" />{label}
          </NavLink>
        ))}
      </nav>
      <button onClick={() => navigate('/')}
        className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-white/50 hover:bg-white/[0.03] hover:text-white transition-all text-sm mt-2 border-t border-white/5 pt-4">
        <HiArrowLeft className="w-5 h-5" /> Back to App
      </button>
    </>
  );

  return (
    <>
      {/* Desktop */}
      <aside className="hidden md:flex fixed left-0 top-0 h-screen w-64 bg-[#080808] border-r border-white/5 flex-col px-3 py-6 z-40">
        <NavContent />
      </aside>

      {/* Mobile top bar */}
      <div className="fixed top-0 left-0 right-0 h-14 bg-[#080808] border-b border-white/5 flex items-center px-4 z-40 md:hidden">
        <button onClick={() => setOpen(true)} className="p-2 text-white/50 hover:text-white">
          <HiMenu className="w-6 h-6" />
        </button>
        <h1 className="ml-3 font-bold">Admin<span className="text-brand">Panel</span></h1>
        <button onClick={() => navigate('/')} className="ml-auto text-white/35 hover:text-white text-sm flex items-center gap-1">
          <HiArrowLeft className="w-4 h-4" /> App
        </button>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 md:hidden" onClick={() => setOpen(false)}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div className="absolute left-0 top-0 bottom-0 w-72 bg-[#0d0d0d] border-r border-white/5 flex flex-col px-3 py-6" onClick={e => e.stopPropagation()}>
            <button onClick={() => setOpen(false)} className="absolute top-4 right-4 text-white/35 hover:text-white p-1">
              <HiX className="w-5 h-5" />
            </button>
            <NavContent />
          </div>
        </div>
      )}
    </>
  );
}
