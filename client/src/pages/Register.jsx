import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UserPlus, ShieldCheck } from 'lucide-react';

export default function Register() {
  const [role, setRole] = useState('farmer');
  const [form, setForm] = useState({
    name: '', phone: '', password: '', role: 'farmer',
    village: '', district: '', state: '', landSize: '',
    orgName: '', orgCode: '', orgContact: ''
  });
  const [error, setError] = useState('');
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await register(form);
      if (role === 'admin') {
        alert("Registration submitted! Your account is pending Super Admin approval.");
        navigate('/login');
      } else {
        navigate('/farmer');
      }
    } catch (e) {
      setError(e.response?.data?.error || 'Registration failed');
    }
  };

  return (
    <div className="max-w-3xl mx-auto mt-10 bg-white p-8 rounded-xl shadow-lg">
      <div className="flex flex-col items-center mb-8">
        <div className={`p-3 rounded-full text-white mb-4 transition-colors ${role === 'admin' ? 'bg-indigo-600' : 'bg-primary-500'}`}>
          {role === 'admin' ? <ShieldCheck size={32} /> : <UserPlus size={32} />}
        </div>
        <h2 className="text-2xl font-bold text-slate-800">
          {role === 'admin' ? 'Organization Admin Registration' : 'Farmer Registration'}
        </h2>
        <p className="text-slate-500 text-sm text-center">
          {role === 'admin'
            ? 'Register your organization. Access will be granted after Super Admin approval.'
            : 'Create your account to start booking your procurement slots'}
        </p>
      </div>

      <div className="flex justify-center gap-4 mb-8">
        <button
          onClick={() => { setRole('farmer'); setForm({...form, role: 'farmer'}); }}
          className={`px-6 py-2 rounded-full font-bold transition-all ${role === 'farmer' ? 'bg-primary-600 text-white shadow-md' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
        >
          Farmer
        </button>
        <button
          onClick={() => { setRole('admin'); setForm({...form, role: 'admin'}); }}
          className={`px-6 py-2 rounded-full font-bold transition-all ${role === 'admin' ? 'bg-indigo-600 text-white shadow-md' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
        >
          Organization Admin
        </button>
      </div>

      <form onSubmit={handleRegister} className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div className="space-y-1">
            <label className="block text-sm font-medium text-slate-700">Full Name</label>
            <input type="text" value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-primary-500" required />
          </div>
          <div className="space-y-1">
            <label className="block text-sm font-medium text-slate-700">Phone Number</label>
            <input type="text" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} className="w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-primary-500" required />
          </div>
          <div className="space-y-1">
            <label className="block text-sm font-medium text-slate-700">Password</label>
            <input type="password" value={form.password} onChange={e => setForm({...form, password: e.target.value})} className="w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-primary-500" required />
          </div>

          {role === 'admin' ? (
            <div className="space-y-4 p-4 bg-indigo-50 rounded-xl border border-indigo-100">
              <p className="text-xs font-black text-indigo-600 uppercase">Organization Details</p>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-600">Organization Name</label>
                <input name="orgName" value={form.orgName} onChange={e => setForm({...form, orgName: e.target.value})} className="w-full p-2 border rounded-lg outline-none" required />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-600">Organization Code</label>
                <input name="orgCode" value={form.orgCode} onChange={e => setForm({...form, orgCode: e.target.value})} className="w-full p-2 border rounded-lg outline-none" required />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-600">Contact Person</label>
                <input name="orgContact" value={form.orgContact} onChange={e => setForm({...form, orgContact: e.target.value})} className="w-full p-2 border rounded-lg outline-none" required />
              </div>
            </div>
          ) : (
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
              <p className="text-xs font-black text-slate-500 uppercase mb-1">Account Role</p>
              <p className="text-sm font-bold text-primary-600">Farmer Account</p>
            </div>
          )}
        </div>

        <div className="space-y-4">
          {role === 'farmer' && (
            <div className="space-y-1">
              <label className="block text-sm font-medium text-slate-700">Village</label>
              <input type="text" value={form.village} onChange={e => setForm({...form, village: e.target.value})} className="w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-primary-500" />
            </div>
          )}
          <div className="space-y-1">
            <label className="block text-sm font-medium text-slate-700">District</label>
            <input type="text" value={form.district} onChange={e => setForm({...form, district: e.target.value})} className="w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-primary-500" required />
          </div>
          <div className="space-y-1">
            <label className="block text-sm font-medium text-slate-700">State</label>
            <input type="text" value={form.state} onChange={e => setForm({...form, state: e.target.value})} className="w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-primary-500" required />
          </div>
          {role === 'farmer' && (
            <div className="space-y-1">
              <label className="block text-sm font-medium text-slate-700">Land Size (Acres)</label>
              <input type="number" value={form.landSize} onChange={e => setForm({...form, landSize: e.target.value})} className="w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-primary-500" />
            </div>
          )}
        </div>

        <div className="md:col-span-2">
          {error && <p className="text-red-500 text-sm mb-4">{error}</p>}
          <button type="submit" className={`w-full p-2 rounded-lg font-semibold text-white transition-colors ${role === 'admin' ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-primary-600 hover:bg-primary-700'}`}>
            {role === 'admin' ? 'Submit Organization Request' : 'Register as Farmer'}
          </button>
        </div>
      </form>
      <p className="text-center mt-6 text-sm text-slate-600">
        Already have an account? <Link to="/login" className="text-primary-600 font-semibold">Log in here</Link>
      </p>
    </div>
  );
}

