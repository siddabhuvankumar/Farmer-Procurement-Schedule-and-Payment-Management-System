import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogIn } from 'lucide-react';

export default function Login() {
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await login(phone, password);
      navigate('/farmer'); // Default, will be redirected by ProtectedRoute
    } catch (e) {
      setError(e.response?.data?.error || 'Login failed');
    }
  };

  return (
    <div className="max-w-md mx-auto mt-20 bg-white p-8 rounded-xl shadow-lg">
      <div className="flex flex-col items-center mb-8">
        <div className="bg-primary-500 p-3 rounded-full text-white mb-4">
          <LogIn size={32} />
        </div>
        <h2 className="text-2xl font-bold text-slate-800">Farmer Portal Login</h2>
        <p className="text-slate-500 text-sm">Enter credentials to access your bookings</p>
      </div>
      <form onSubmit={handleLogin} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Phone Number</label>
          <input
            type="text" value={phone} onChange={e => setPhone(e.target.value)}
            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
            placeholder="9000000001" required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
          <input
            type="password" value={password} onChange={e => setPassword(e.target.value)}
            className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
            placeholder="••••••••" required
          />
        </div>
        {error && <p className="text-red-500 text-sm">{error}</p>}
        <button type="submit" className="w-full bg-primary-600 hover:bg-primary-700 text-white p-2 rounded-lg font-semibold transition-colors">
          Sign In
        </button>
      </form>
      <p className="text-center mt-6 text-sm text-slate-600">
        Don't have an account? <Link to="/register" className="text-primary-600 font-semibold">Register here</Link>
      </p>
    </div>
  );
}
