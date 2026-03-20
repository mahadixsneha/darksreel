import { useState, useEffect } from 'react';
import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import {
  HiHome, HiSearch, HiChat, HiBell, HiPlusCircle,
  HiFilm, HiBookmark, HiCog, HiUser, HiLogout, HiX
} from 'react-icons/hi';
import { useSocket } from '../../context/SocketContext';
import { useAuth } from '../../context/AuthContext';
import CreatePostModal from '../Post/CreatePostModal';
import toast from 'react-hot-toast';

const mainItems = [
  { to: '/',              icon: HiHome,   label: 'Home',   end: true },
  { to: '/explore',       icon: HiSearch, label: 'Explore' },
  { to: null,             icon: HiPlusCircle, label: 'Post', isCreate: true },
  { to: '/messages',      icon: HiChat,   label: 'Chat' },
  { to: '/notifications', icon: HiBell,   label: 'Alerts', badge: true },
];

const menuItems = [
  { to: null,        icon: HiUser,     label: 'My Profile',  dynamic: true },
  { to: '/reels',    icon: HiFilm,     label: 'Reels' },
  { to: '/saved',    icon: HiBookmark, label: 'Saved' },
  { to: '/settings', icon: HiCog,      label: 'Settings' },
];

export default function MobileNav() {
  const { unreadCount }     = useSocket();
  const { user, logout }    = useAuth();
  const navigate            = useNavigate();
  const location            = useLocation();
  const [showCreate, setShowCreate] = useState(false);
  const [menuOpen, setMenuOpen]     = useState(false);
  const [closing, setClosing]       = useState(false);

  // Close menu on route change
  useEffect(() => { closeMenu(); }, [location.pathname]);

  const closeMenu = () => {
    if (!menuOpen) return;
    setClosing(true);
    setTimeout(() => { setMenuOpen(false); setClosing(false); }, 280);
  };

  const openMenu = () => { setMenuOpen(true); setClosing(false); };

  const handleLogout = async () => {
    closeMenu();
    setTimeout(async () => {
      await logout();
      toast.success('Logged out');
      navigate('/login');
    }, 300);
  };

  const profileTo = `/profile/${user?.username}`;

  return (
    <>
      {/* ── Bottom Nav ── */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-50 md:hidden"
        style={{
          background: 'rgba(10,10,10,0.97)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          borderTop: '1px solid rgba(255,255,255,0.06)',
          paddingBottom: 'env(safe-area-inset-bottom, 6px)',
        }}
      >
        <div className="flex items-center justify-around pt-2 pb-1 px-1">

          {mainItems.map(({ to, icon: Icon, label, end, badge, isCreate }) => {
            if (isCreate) return (
              <button key="create" onClick={() => setShowCreate(true)}
                className="flex flex-col items-center gap-1 px-2 outline-none">
                <div style={{
                  width: 48, height: 48,
                  background: 'linear-gradient(135deg,#ff2d55,#ff6b35)',
                  borderRadius: 16,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  marginTop: -20,
                  boxShadow: '0 8px 24px rgba(255,45,85,0.45)',
                  border: '3px solid rgba(10,10,10,0.97)',
                  transition: 'transform 0.15s',
                }}>
                  <Icon style={{ width: 22, height: 22, color: '#fff' }} />
                </div>
                <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)', marginTop: 2 }}>{label}</span>
              </button>
            );

            return (
              <NavLink key={to} to={to} end={end}
                className={({ isActive }) =>
                  `flex flex-col items-center gap-0.5 px-3 py-1 min-w-[44px] outline-none transition-all duration-200 ${isActive ? 'text-white' : 'text-white/35'}`
                }>
                {({ isActive }) => (
                  <>
                    <div className="relative">
                      <div style={{
                        padding: 6, borderRadius: 12,
                        background: isActive ? 'rgba(255,45,85,0.12)' : 'transparent',
                        transition: 'all 0.2s',
                      }}>
                        <Icon style={{
                          width: 23, height: 23,
                          color: isActive ? '#ff2d55' : undefined,
                          transition: 'color 0.2s',
                        }} />
                      </div>
                      {badge && unreadCount > 0 && (
                        <span className="absolute -top-0.5 -right-0.5 bg-brand text-white text-[8px] font-bold rounded-full min-w-[14px] h-3.5 flex items-center justify-center px-0.5">
                          {unreadCount > 9 ? '9+' : unreadCount}
                        </span>
                      )}
                    </div>
                    <span style={{ fontSize: 10, fontWeight: isActive ? 600 : 400, transition: 'all 0.2s' }}>
                      {label}
                    </span>
                  </>
                )}
              </NavLink>
            );
          })}

          {/* Hamburger */}
          <button
            onClick={menuOpen ? closeMenu : openMenu}
            className={`flex flex-col items-center gap-0.5 px-3 py-1 min-w-[44px] outline-none transition-all duration-200 ${menuOpen ? 'text-white' : 'text-white/35'}`}
            aria-label="Menu"
          >
            <div style={{ padding: 6, borderRadius: 12, background: menuOpen ? 'rgba(255,255,255,0.07)' : 'transparent', transition: 'all 0.2s' }}>
              <span className={`flex flex-col gap-[5px] ${menuOpen ? 'ham-open' : ''}`} style={{ width: 22 }}>
                <span className="ham-line ham-top" style={{ color: menuOpen ? '#fff' : undefined }} />
                <span className="ham-line ham-mid" style={{ color: menuOpen ? '#fff' : undefined }} />
                <span className="ham-line ham-bottom" style={{ color: menuOpen ? '#fff' : undefined }} />
              </span>
            </div>
            <span style={{ fontSize: 10, fontWeight: menuOpen ? 600 : 400, transition: 'all 0.2s' }}>Menu</span>
          </button>

        </div>
      </nav>

      {/* ── Hamburger Menu Drawer ── */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-[55] md:hidden"
          onClick={closeMenu}
          style={{ animation: closing ? 'fadeOut 0.28s ease forwards' : 'fadeIn 0.2s ease' }}
        >
          {/* Backdrop */}
          <div style={{
            position: 'absolute', inset: 0,
            background: 'rgba(0,0,0,0.65)',
            backdropFilter: 'blur(4px)',
            WebkitBackdropFilter: 'blur(4px)',
          }} />

          {/* Drawer panel */}
          <div
            onClick={e => e.stopPropagation()}
            style={{
              position: 'absolute',
              bottom: 0, left: 0, right: 0,
              background: '#141414',
              borderTop: '1px solid rgba(255,255,255,0.07)',
              borderRadius: '28px 28px 0 0',
              paddingBottom: 'env(safe-area-inset-bottom, 16px)',
              animation: closing ? 'drawerDown 0.28s ease-in forwards' : 'drawerUp 0.38s cubic-bezier(0.22,1,0.36,1)',
            }}
          >
            {/* Drag handle */}
            <div style={{ display: 'flex', justifyContent: 'center', padding: '12px 0 4px' }}>
              <div style={{ width: 36, height: 4, background: 'rgba(255,255,255,0.12)', borderRadius: 99 }} />
            </div>

            {/* User card */}
            {user && (
              <Link to={profileTo} onClick={closeMenu}
                style={{
                  display: 'flex', alignItems: 'center', gap: 14,
                  padding: '12px 20px 14px',
                  margin: '4px 12px',
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.06)',
                  borderRadius: 20,
                  textDecoration: 'none',
                  transition: 'background 0.15s',
                }}
              >
                <div style={{ position: 'relative', flexShrink: 0 }}>
                  <img src={user.avatar} alt=""
                    style={{ width: 46, height: 46, borderRadius: '50%', objectFit: 'cover',
                      border: '2px solid rgba(255,45,85,0.4)' }} />
                  <div style={{
                    position: 'absolute', bottom: 0, right: 0,
                    width: 12, height: 12, background: '#22c55e',
                    borderRadius: '50%', border: '2px solid #141414',
                  }} />
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <p style={{ fontWeight: 700, fontSize: 15, color: '#fff', margin: 0 }}>{user.username}</p>
                  <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.4)', margin: 0, marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {user.fullName || user.email}
                  </p>
                </div>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0, opacity: 0.3 }}>
                  <path d="M9 18l6-6-6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </Link>
            )}

            {/* Menu items */}
            <div style={{ padding: '8px 12px' }}>
              {menuItems.map(({ to, icon: Icon, label, dynamic }) => {
                const href = dynamic ? profileTo : to;
                return (
                  <Link key={label} to={href} onClick={closeMenu}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 14,
                      padding: '13px 12px',
                      borderRadius: 16,
                      textDecoration: 'none',
                      color: 'rgba(255,255,255,0.75)',
                      transition: 'background 0.15s, color 0.15s',
                    }}
                    onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; e.currentTarget.style.color = '#fff'; }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'rgba(255,255,255,0.75)'; }}
                  >
                    <div style={{
                      width: 40, height: 40, borderRadius: 12,
                      background: 'rgba(255,255,255,0.05)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      flexShrink: 0,
                    }}>
                      <Icon style={{ width: 20, height: 20, color: 'rgba(255,255,255,0.5)' }} />
                    </div>
                    <span style={{ fontWeight: 500, fontSize: 15 }}>{label}</span>
                  </Link>
                );
              })}
            </div>

            {/* Divider */}
            <div style={{ height: 1, background: 'rgba(255,255,255,0.05)', margin: '0 20px' }} />

            {/* Logout */}
            <div style={{ padding: '8px 12px 4px' }}>
              <button onClick={handleLogout}
                style={{
                  display: 'flex', alignItems: 'center', gap: 14,
                  padding: '13px 12px', width: '100%',
                  borderRadius: 16, cursor: 'pointer',
                  background: 'transparent', border: 'none',
                  color: '#ff4444',
                  transition: 'background 0.15s',
                }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,68,68,0.08)'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
              >
                <div style={{
                  width: 40, height: 40, borderRadius: 12,
                  background: 'rgba(255,68,68,0.1)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  flexShrink: 0,
                }}>
                  <HiLogout style={{ width: 20, height: 20, color: '#ff4444' }} />
                </div>
                <span style={{ fontWeight: 500, fontSize: 15 }}>Logout</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {showCreate && <CreatePostModal onClose={() => setShowCreate(false)} />}
    </>
  );
}
