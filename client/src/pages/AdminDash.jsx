import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/api';
import {
  Plus,
  MapPin,
  Users,
  Activity,
  ShieldCheck,
  MoreVertical,
  Building2,
  Search
} from 'lucide-react';

export default function AdminDash() {
  const { user } = useAuth();
  const [centres, setCentres] = useState([]);
  const [showCentreForm, setShowCentreForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [newCentre, setNewCentre] = useState({ name: '', code: '', address: '', district: '', state: '', dailyCapacity: 100 });

  useEffect(() => {
    fetchCentres();
  }, []);

  async function fetchCentres() {
    try {
      const { data } = await api.get('/centres');
      setCentres(data.centres);
    } catch (e) {
      console.error('Failed to fetch centres');
    }
  }

  async function handleCreateCentre(e) {
    e.preventDefault();
    try {
      await api.post('/centres', newCentre);
      setCentres([...centres, { ...newCentre, _id: 'new' }]);
      setShowCentreForm(false);
    } catch (e) { alert('Failed to create centre'); }
  }

  const filteredCentres = centres.filter(c =>
    (c.name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (c.code?.toLowerCase() || '').includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8">
      {/* Top Stats Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard
          icon={<Building2 size={20} />}
          label="Total Centres"
          value={centres.length}
          trend="+2 this month"
          color="blue"
        />
        <StatCard
          icon={<Users size={20} />}
          label="Registered Farmers"
          value="1,284"
          trend="+12% growth"
          color="green"
        />
        <StatCard
          icon={<Activity size={20} />}
          label="Active Bookings"
          value="452"
          trend="Live today"
          color="amber"
        />
        <StatCard
          icon={<ShieldCheck size={20} />}
          label="System Health"
          value="99.9%"
          trend="All systems go"
          color="slate"
        />
      </div>

      {/* Centres Management Section */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h3 className="text-xl font-bold text-slate-800">Procurement Centres</h3>
            <p className="text-sm text-slate-500">Manage collection points and their capacities</p>
          </div>
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="relative flex-1 sm:flex-none">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input
                type="text"
                placeholder="Search centres..."
                className="pl-9 pr-4 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary-500 w-full"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
              />
            </div>
            <button
              onClick={() => setShowCentreForm(true)}
              className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg font-bold text-sm flex items-center gap-2 transition-all shadow-sm shadow-primary-200"
            >
              <Plus size={18} /> Add Centre
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 p-6">
          {filteredCentres.map(c => (
            <div key={c._id} className="group bg-slate-50 hover:bg-white p-5 rounded-xl border border-slate-200 transition-all hover:shadow-md hover:border-primary-200">
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white rounded-lg border border-slate-200 text-primary-600 group-hover:bg-primary-50 transition-colors">
                    <MapPin size={20} />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-800">{c.name}</h4>
                    <p className="text-[10px] font-bold text-slate-400 uppercase">{c.code}</p>
                  </div>
                </div>
                <button className="p-1 text-slate-400 hover:text-slate-600">
                  <MoreVertical size={16} />
                </button>
              </div>

              <div className="space-y-3 mb-6">
                <div className="flex items-center gap-3 text-sm text-slate-600">
                  <MapPin size={14} className="text-slate-400" />
                  <span className="truncate">{c.district}, {c.state}</span>
                </div>
                <div className="flex items-center justify-between p-2 bg-white rounded-lg border border-slate-100">
                  <div className="flex items-center gap-2">
                    <Users size={14} className="text-slate-400" />
                    <span className="text-xs text-slate-500">Daily Capacity</span>
                  </div>
                  <span className="text-xs font-bold text-slate-700">{c.dailyCapacity} farmers</span>
                </div>
              </div>

              <button className="w-full py-2 text-xs font-bold text-primary-600 border border-primary-200 rounded-lg hover:bg-primary-50 transition-all">
                Configure Slots
              </button>
            </div>
          ))}
          {filteredCentres.length === 0 && (
            <div className="col-span-full py-12 text-center">
              <div className="inline-flex p-4 bg-slate-100 rounded-full text-slate-400 mb-4">
                <Search size={32} />
              </div>
              <p className="text-slate-500 font-medium">No centres found matching your search.</p>
            </div>
          )}
        </div>
      </div>

      {showCentreForm && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-8 max-w-lg w-full shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="text-2xl font-bold text-slate-800">New Procurement Centre</h3>
                <p className="text-sm text-slate-500">Register a new collection point in the system</p>
              </div>
              <button onClick={() => setShowCentreForm(false)} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors">✕</button>
            </div>
            <form onSubmit={handleCreateCentre} className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-500 uppercase">Centre Name</label>
                  <input value={newCentre.name} onChange={e => setNewCentre({...newCentre, name: e.target.value})} className="w-full p-2.5 border rounded-lg outline-none focus:ring-2 focus:ring-primary-500 text-sm" required />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-500 uppercase">Unique Code</label>
                  <input value={newCentre.code} onChange={e => setNewCentre({...newCentre, code: e.target.value})} className="w-full p-2.5 border rounded-lg outline-none focus:ring-2 focus:ring-primary-500 text-sm" required />
                </div>
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-500 uppercase">Address</label>
                <input value={newCentre.address} onChange={e => setNewCentre({...newCentre, address: e.target.value})} className="w-full p-2.5 border rounded-lg outline-none focus:ring-2 focus:ring-primary-500 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-500 uppercase">District</label>
                  <input value={newCentre.district} onChange={e => setNewCentre({...newCentre, district: e.target.value})} className="w-full p-2.5 border rounded-lg outline-none focus:ring-2 focus:ring-primary-500 text-sm" />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-500 uppercase">State</label>
                  <input value={newCentre.state} onChange={e => setNewCentre({...newCentre, state: e.target.value})} className="w-full p-2.5 border rounded-lg outline-none focus:ring-2 focus:ring-primary-500 text-sm" />
                </div>
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-bold text-slate-500 uppercase">Daily Capacity (Farmers)</label>
                <input type="number" value={newCentre.dailyCapacity} onChange={e => setNewCentre({...newCentre, dailyCapacity: e.target.value})} className="w-full p-2.5 border rounded-lg outline-none focus:ring-2 focus:ring-primary-500 text-sm" required />
              </div>
              <div className="flex gap-3 pt-6">
                <button type="button" onClick={() => setShowCentreForm(false)} className="flex-1 py-2.5 text-slate-600 font-bold hover:bg-slate-100 rounded-lg transition-colors text-sm">Cancel</button>
                <button type="submit" className="flex-1 py-2.5 bg-primary-600 text-white font-bold rounded-lg hover:bg-primary-700 transition-colors shadow-md shadow-primary-100 text-sm">Save Centre</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ icon, label, value, trend, color }) {
  const colors = {
    blue: 'bg-blue-50 text-blue-600 border-blue-100',
    green: 'bg-green-50 text-green-600 border-green-100',
    amber: 'bg-amber-50 text-amber-600 border-amber-100',
    slate: 'bg-slate-50 text-slate-600 border-slate-100',
  };
  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all group">
      <div className="flex justify-between items-start mb-4">
        <div className={`p-2 rounded-xl ${colors[color]} border`}>{icon}</div>
        <span className="text-[10px] font-bold text-slate-400 uppercase group-hover:text-primary-500 transition-colors">{trend}</span>
      </div>
      <div>
        <p className="text-xs font-semibold text-slate-500 mb-1">{label}</p>
        <p className="text-2xl font-black text-slate-800">{value}</p>
      </div>
    </div>
  );
}
