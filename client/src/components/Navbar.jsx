import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Wheat, LogOut, User } from 'lucide-react';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="bg-white border-b border-slate-200 px-6 py-3 flex justify-between items-center sticky top-0 z-40">
      <Link to="/" className="flex items-center gap-2">
        <div className="bg-primary-600 p-1.5 rounded-lg text-white">
          <Wheat size={20} />
        </div>
        <span className="font-black text-slate-800 text-lg tracking-tight">AgriSlot <span className="text-primary-600">PRO</span></span>
      </Link>

      {user && (
        <div className="flex items-center gap-4">
          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-slate-100 rounded-full text-xs font-semibold text-slate-600 border border-slate-200">
            <User size={14} />
            {user.name} ({user.role})
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-1 text-sm font-bold text-red-500 hover:text-red-600 transition-colors"
          >
            <LogOut size={16} /> Logout
          </button>
        </div>
      )}
    </nav>
  );
}
