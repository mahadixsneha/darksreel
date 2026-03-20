import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import {
  HiHome, HiSearch, HiFilm, HiChat, HiBell,
  HiBookmark, HiCog, HiLogout, HiPlus
} from 'react-icons/hi';
import { useState } from 'react';
import CreatePostModal from '../Post/CreatePostModal';
import toast from 'react-hot-toast';

const navItems = [
  { to: '/',              icon: HiHome,     label: 'Home' },
  { to: '/explore',       icon: HiSearch,   label: 'Explore' },
  { to: '/reels',         icon: HiFilm,     label: 'Reels' },
  { to: '/messages',      icon: HiChat,     label: 'Messages' },
  { to: '/notifications', icon: HiBell,     label: 'Alerts', badge: true },
  { to: '/saved',         icon: HiBookmark, label: 'Saved' },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const { unreadCount }  = useSocket();
  const navigate         = useNavigate();
  const [showCreate, setShowCreate] = useState(false);

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out');
    navigate('/login');
  };

  return (
    <>
      <aside className="hidden md:flex fixed left-0 top-0 h-screen w-64 lg:w-72 flex-col px-3 py-6 z-40"
        style={{ background: '#0d0d0d', borderRight: '1px solid rgba(255,255,255,0.05)' }}>

        {/* Logo */}
        <NavLink to="/" className="flex items-center gap-3 px-3 mb-6 group">
          <div style={{
            width: 36, height: 36, borderRadius: 12,
            background: 'linear-gradient(135deg,rgba(255,45,85,0.15),rgba(255,107,53,0.1))',
            border: '1px solid rgba(255,45,85,0.2)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
            transition: 'all 0.2s',
          }}>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14H9V8h2v8zm4 0h-2V8h2v8z" fill="#ff2d55"/>
            </svg>
          </div>
          <div>
            <h1 className="text-[17px] font-black leading-none tracking-tight" style={{ color: '#fff' }}>
              MrDevil<span style={{ color: '#ff2d55' }}>Ex</span>
            </h1>
            <p className="text-[9px] uppercase tracking-[0.2em] mt-0.5" style={{ color: 'rgba(255,255,255,0.25)' }}>Social</p>
          </div>
        </NavLink>

        {/* Create Post */}
        <button onClick={() => setShowCreate(true)}
          className="mx-1 mb-5 flex items-center justify-center gap-2 h-10 rounded-2xl font-semibold text-sm text-white transition-all active:scale-95"
          style={{ background: 'linear-gradient(135deg,#ff2d55,#ff6b35)', boxShadow: '0 4px 16px rgba(255,45,85,0.25)' }}>
          <HiPlus className="w-4 h-4" /> Create Post
        </button>

        {/* Nav */}
        <nav className="flex-1 space-y-0.5 overflow-y-auto no-scrollbar">
          {navItems.map(({ to, icon: Icon, label, badge }) => (
            <NavLink key={to} to={to} end={to === '/'}
              className={({ isActive }) =>
                `nav-item ${isActive ? 'nav-item-active' : ''}`
              }>
              {({ isActive }) => (
                <>
                  <div className="relative flex-shrink-0">
                    <Icon className={`w-5 h-5 transition-colors ${isActive ? 'text-brand' : ''}`} />
                    {badge && unreadCount > 0 && (
                      <span className="absolute -top-1.5 -right-1.5 bg-brand text-white text-[9px] font-bold rounded-full min-w-[16px] h-4 flex items-center justify-center px-0.5">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </div>
                  <span>{label}</span>
                  {isActive && (
                    <span className="ml-auto w-1 h-4 rounded-full bg-brand opacity-80" />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Bottom */}
        <div className="space-y-0.5 mt-2 pt-3" style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
          <NavLink to="/settings" className={({ isActive }) => `nav-item ${isActive ? 'nav-item-active' : ''}`}>
            <HiCog className="w-5 h-5" />
            <span>Settings</span>
          </NavLink>

          {user && (
            <div className="flex items-center gap-3 px-3 py-2 mt-2 rounded-2xl" style={{ background: 'rgba(255,255,255,0.02)' }}>
              <NavLink to={`/profile/${user.username}`} className="flex items-center gap-3 flex-1 min-w-0">
                <img src={user.avatar} alt="" className="w-8 h-8 rounded-full object-cover flex-shrink-0"
                  style={{ border: '2px solid rgba(255,45,85,0.25)' }} />
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate" style={{ color: '#fff' }}>{user.username}</p>
                  <p className="text-[11px] truncate" style={{ color: 'rgba(255,255,255,0.3)' }}>{user.fullName || user.email}</p>
                </div>
              </NavLink>
              <button onClick={handleLogout} className="btn-ghost p-2 rounded-xl text-red-400 hover:text-red-300 hover:bg-red-500/10" title="Logout">
                <HiLogout className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </aside>

      {showCreate && <CreatePostModal onClose={() => setShowCreate(false)} />}
    </>
  );
}
