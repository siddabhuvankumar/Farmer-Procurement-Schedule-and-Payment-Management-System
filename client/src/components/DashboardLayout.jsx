import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  MapPin,
  Users,
  ClipboardList,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronRight,
  Wheat
} from 'lucide-react';

export default function DashboardLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const menuItems = {
    admin: [
      { name: 'Overview', path: '/admin', icon: LayoutDashboard },
      { name: 'Centres', path: '/admin?section=centres', icon: MapPin },
      { name: 'System Logs', path: '/admin?section=reports', icon: ClipboardList },
      { name: 'User Management', path: '/admin?section=officers', icon: Users },
    ],
    officer: [
      { name: 'Queue Management', path: '/officer', icon: ClipboardList },
      { name: 'My Centre', path: '/officer/centre', icon: MapPin },
      { name: 'Daily Stats', path: '/officer/stats', icon: LayoutDashboard },
    ],
    farmer: [
      { name: 'My Bookings', path: '/farmer?section=bookings', icon: ClipboardList },
      { name: 'Book a Slot', path: '/farmer?section=book', icon: LayoutDashboard },
      { name: 'Centre Finder', path: '/farmer?section=centres', icon: MapPin },
    ],
  };

  menuItems.super_admin = [
    { name: 'Organizations', path: '/superadmin?section=organizations', icon: LayoutDashboard },
    { name: 'Reports & Audit', path: '/superadmin?section=oversight', icon: ClipboardList },
  ];
  const currentMenu = menuItems[user?.role] || [];
  const isActive = (path) => location.pathname + location.search === path || (path === '/admin?section=overview' && location.pathname === '/admin');

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar Overlay for mobile */}
      {!isSidebarOpen && (
        <button
          onClick={() => setIsSidebarOpen(true)}
          className="fixed top-4 left-4 z-50 p-2 bg-white border rounded-lg shadow-sm md:hidden"
        >
          <Menu size={20} />
        </button>
      )}

      {/* Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200 transition-transform duration-300 ease-in-out
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        md:relative md:translate-x-0 md:transition-all md:overflow-hidden
        ${isSidebarOpen ? 'md:w-64' : 'md:w-0 md:border-r-0'}
      `}>
        <div className="h-full flex flex-col">
          {/* Logo Area */}
          <div className="p-6 flex items-center gap-3 border-b border-slate-100">
            <div className="bg-primary-600 p-2 rounded-xl text-white shadow-lg shadow-primary-200">
              <Wheat size={24} />
            </div>
            <span className="font-black text-slate-800 text-xl tracking-tight">
              AgriSlot <span className="text-primary-600">PRO</span>
            </span>
            <button
              onClick={() => setIsSidebarOpen(false)}
              className="md:hidden ml-auto p-1 text-slate-400 hover:text-slate-600"
            >
              <X size={20} />
            </button>
          </div>

          {/* Nav Links */}
          <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
            <div className="px-3 py-2 text-xs font-bold text-slate-400 uppercase tracking-wider">
              Main Menu
            </div>
            {currentMenu.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => { if (window.innerWidth < 768) setIsSidebarOpen(false); }}
                className={`
                  flex items-center justify-between px-3 py-2.5 rounded-lg transition-all group
                  ${isActive(item.path)
                    ? 'bg-primary-50 text-primary-700 font-bold shadow-sm'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}
                `}
              >
                <div className="flex items-center gap-3">
                  <item.icon size={20} className={isActive(item.path) ? 'text-primary-600' : 'text-slate-400 group-hover:text-slate-600'} />
                  <span className="text-sm">{item.name}</span>
                </div>
                {isActive(item.path) && <ChevronRight size={16} />}
              </Link>
            ))}

            <div className="pt-8 px-3 py-2 text-xs font-bold text-slate-400 uppercase tracking-wider">
              System
            </div>
            <Link
              to="#"
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-all group"
            >
              <Settings size={20} className="text-slate-400 group-hover:text-slate-600" />
              <span className="text-sm">Settings</span>
            </Link>
          </nav>

          {/* User Profile / Logout */}
          <div className="p-4 border-t border-slate-100 bg-slate-50/50">
            <div className="flex items-center gap-3 mb-4 px-2">
              <div className="w-10 h-10 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center font-bold text-sm border-2 border-white shadow-sm">
                {user?.name?.charAt(0).toUpperCase() || 'U'}
              </div>
              <div className="overflow-hidden">
                <p className="text-sm font-bold text-slate-800 truncate">{user?.name}</p>
                <p className="text-[10px] text-slate-500 uppercase font-bold">{user?.role}</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold text-red-500 hover:bg-red-50 transition-all border border-transparent hover:border-red-100"
            >
              <LogOut size={18} />
              Logout
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="hidden md:flex p-2 rounded-lg text-slate-400 hover:bg-slate-50 hover:text-slate-600 transition-colors"
            >
              <Menu size={20} />
            </button>
            <h1 className="text-lg font-bold text-slate-800">
              {currentMenu.find(i => isActive(i.path))?.name || 'Dashboard'}
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex flex-col text-right">
              <span className="text-xs font-bold text-slate-800">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })}</span>
              <span className="text-[10px] text-slate-400 font-medium">Session Active</span>
            </div>
            <div className="w-8 h-8 rounded-full bg-slate-200 border-2 border-white shadow-sm" />
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-6">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
