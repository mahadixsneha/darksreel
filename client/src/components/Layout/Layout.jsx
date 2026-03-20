import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import MobileNav from './MobileNav';
import AdminSidebar from '../Admin/AdminSidebar';

export default function Layout({ isAdmin = false }) {
  return (
    <div className="flex min-h-screen" style={{ background: '#0d0d0d' }}>
      {isAdmin ? <AdminSidebar /> : <Sidebar />}
      <main className={`
        flex-1 w-full min-w-0
        ${isAdmin ? 'md:ml-64 pt-14 md:pt-0' : 'md:ml-64 lg:ml-72'}
        pb-24 md:pb-8
      `}>
        <Outlet />
      </main>
      {!isAdmin && <MobileNav />}
    </div>
  );
}
