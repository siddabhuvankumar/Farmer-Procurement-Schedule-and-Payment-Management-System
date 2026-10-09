import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UserPlus } from 'lucide-react';

export default function Register() {
  const [form, setForm] = useState({
    name: '', phone: '', password: '', role: 'farmer',
    village: '', district: '', state: '', landSize: ''
  });
  const [error, setError] = useState('');
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await register(form);
      navigate('/farmer');
    } catch (e) {
      setError(e.response?.data?.error || 'Registration failed');
    }
  };

  return (
    <div className="max-w-2xl mx-auto mt-10 bg-white p-8 rounded-xl shadow-lg">
      <div className="flex flex-col items-center mb-8">
        <div className="bg-primary-500 p-3 rounded-full text-white mb-4">
          <UserPlus size={32} />
        </div>
        <h2 className="text-2xl font-bold text-slate-800">Create Account</h2>
        <p className="text-slate-500 text-sm">Register to book your procurement slots</p>
      </div>
      <form onSubmit={handleRegister} className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
            <input
              type="text" value={form.name} onChange={e => setForm({...form, name: e.target.value})}
              className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Phone Number</label>
            <input
              type="text" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})}
              className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
            <input
              type="password" value={form.password} onChange={e => setForm({...form, password: e.target.value})}
              className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none" required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Role</label>
            <select
              value={form.role} onChange={e => setForm({...form, role: e.target.value})}
              className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
            >
              <option value="farmer">Farmer</option>
              <option value="officer">Procurement Officer</option>
              <option value="admin">Admin</option>
            </select>
          </div>
        </div>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Village</label>
            <input
              type="text" value={form.village} onChange={e => setForm({...form, village: e.target.value})}
              className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">District</label>
            <input
              type="text" value={form.district} onChange={e => setForm({...form, district: e.target.value})}
              className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">State</label>
            <input
              type="text" value={form.state} onChange={e => setForm({...form, state: e.target.value})}
              className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Land Size (Acres)</label>
            <input
              type="number" value={form.landSize} onChange={e => setForm({...form, landSize: e.target.value})}
              className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
            />
          </div>
        </div>
        <div className="md:col-span-2">
          {error && <p className="text-red-500 text-sm mb-4">{error}</p>}
          <button type="submit" className="w-full bg-primary-600 hover:bg-primary-700 text-white p-2 rounded-lg font-semibold transition-colors">
            Register Account
          </button>
        </div>
      </form>
      <p className="text-center mt-6 text-sm text-slate-600">
        Already have an account? <Link to="/login" className="text-primary-600 font-semibold">Log in here</Link>
      </p>
    </div>
  );
}
