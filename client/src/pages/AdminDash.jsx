import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/api';
import {
  LayoutDashboard, Users, MapPin, FileText,
  TrendingUp, Plus, Trash2, Search,
  CheckCircle, AlertCircle, BarChart3,
  UserPlus, ShieldCheck, LogOut, CreditCard
} from 'lucide-react';

export default function AdminDash() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [centres, setCentres] = useState([]);
  const [officers, setOfficers] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchAllData();
  }, []);

  async function fetchAllData() {
    setLoading(true);
    try {
      const [centresRes, officersRes, reportsRes] = await Promise.all([
        api.get('/admin/centres'),
        api.get('/admin/officers'),
        api.get('/admin/reports')
      ]);
      setCentres(centresRes.data.centres || []);
      setOfficers(officersRes.data.officers || []);
      setReports(reportsRes.data.reports || []);
    } catch (e) {
      console.error("Failed to fetch admin data", e);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateCentre(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    try {
      await api.post('/admin/centres', Object.fromEntries(formData));
      fetchAllData();
      alert("Centre created successfully!");
    } catch (e) { alert(e.response?.data?.error || "Error creating centre"); }
  }

  async function handleCreateOfficer(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData);

    // Correctly match centreId from the dropdown with the centres list
    const selectedCentre = centres.find(c => String(c._id) === String(data.centreId));

    if (!selectedCentre) {
      alert("Please select a valid centre");
      return;
    }

    // Use the centre's code as the password and ensure centreId is sent
    const apiPayload = {
      ...data,
      password: selectedCentre.code,
      centreId: selectedCentre._id
    };

    setLoading(true);
    try {
      await api.post('/admin/officers', apiPayload);
      fetchAllData();
      alert(`Officer created successfully! Password is set to centre code: ${selectedCentre.code}`);
    } catch (e) {
      alert(e.response?.data?.error || 'Error creating officer');
    }
    finally { setLoading(false); }
  }

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
    </div>
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-black text-slate-800">Organization Control Panel</h2>
          <p className="text-slate-500">Manage your procurement centres and monitor operational efficiency.</p>
        </div>
        <div className="flex items-center gap-2 bg-white p-1 rounded-xl border border-slate-200 shadow-sm">
          <TabButton active={activeTab === 'overview'} onClick={() => setActiveTab('overview')} icon={<LayoutDashboard size={18}/>} label="Overview" />
          <TabButton active={activeTab === 'centres'} onClick={() => setActiveTab('centres')} icon={<MapPin size={18}/>} label="Centres" />
          <TabButton active={activeTab === 'officers'} onClick={() => setActiveTab('officers')} icon={<Users size={18}/>} label="Officers" />
          <TabButton active={activeTab === 'reports'} onClick={() => setActiveTab('reports')} icon={<FileText size={18}/>} label="Reports" />
        </div>
      </div>

      {activeTab === 'overview' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard icon={<Users />} label="Total Farmers" value={officers.length * 10} color="blue" />
            <StatCard icon={<MapPin />} label="Active Centres" value={centres.length} color="indigo" />
            <StatCard icon={<TrendingUp />} label="Total Procured" value="14,500 Kg" color="green" />
            <StatCard icon={<CreditCard />} label="Total Payments" value="₹ 4.2L" color="amber" />
          </div>

          <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-6 border-b border-slate-100">
              <h3 className="text-xl font-bold text-slate-800">Live Centre Footfall</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 font-bold">
                  <tr>
                    <th className="p-4">Centre Name</th>
                    <th className="p-4">Scheduled</th>
                    <th className="p-4">Reported</th>
                    <th className="p-4">Processing</th>
                    <th className="p-4">Completed</th>
                    <th className="p-4">Utilization</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {centres.map(c => (
                    <tr key={c._id} className="hover:bg-slate-50">
                      <td className="p-4 font-bold text-slate-800">{c.name}</td>
                      <td className="p-4">{c.scheduled || 0}</td>
                      <td className="p-4">{c.reported || 0}</td>
                      <td className="p-4 text-green-600 font-bold">{c.processing || 0}</td>
                      <td className="p-4">{c.completed || 0}</td>
                      <td className="p-4">
                        <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                          <div className="bg-primary-500 h-full" style={{width: `${(c.reported / (c.dailyCapacity || 100)) * 100}%`}}></div>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'centres' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1 bg-white p-8 rounded-3xl shadow-sm border border-slate-200 h-fit">
            <h3 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
              <Plus size={20} className="text-primary-600" /> Create Centre
            </h3>
            <form onSubmit={handleCreateCentre} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Centre Name</label>
                <input name="name" className="w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-primary-500" required />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Centre Code</label>
                <input name="code" className="w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-primary-500" required />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Daily Capacity (Farmers)</label>
                <input name="dailyCapacity" type="number" className="w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-primary-500" required />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Accepted Crops (comma separated)</label>
                <input name="cropsAccepted" placeholder="Paddy, Wheat, Maize" className="w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-primary-500" required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase">Open Time</label>
                  <input name="openTime" type="time" className="w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-primary-500" required />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase">Close Time</label>
                  <input name="closeTime" type="time" className="w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-primary-500" required />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">District</label>
                <input name="district" className="w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-primary-500" required />
              </div>
              <button type="submit" className="w-full bg-primary-600 text-white py-3 rounded-xl font-bold hover:bg-primary-700 transition-all">
                Save Centre
              </button>
            </form>
          </div>
          <div className="lg:col-span-2 bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
             <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                <h3 className="text-xl font-bold text-slate-800">Managed Centres</h3>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input
                    type="text"
                    placeholder="Search centres..."
                    className="pl-9 pr-4 py-2 border rounded-lg text-sm"
                    onChange={e => setSearchTerm(e.target.value)}
                  />
                </div>
             </div>
             <div className="divide-y divide-slate-100">
               {centres.filter(c => c.name.toLowerCase().includes(searchTerm.toLowerCase())).map(c => (
                 <div key={c._id} className="p-6 flex justify-between items-center hover:bg-slate-50">
                   <div>
                     <p className="font-bold text-slate-800">{c.name}</p>
                     <p className="text-sm text-slate-500">{c.district} | Capacity: {c.dailyCapacity}</p>
                   </div>
                   <div className="flex gap-2">
                     <button className="p-2 text-slate-400 hover:text-red-500 transition-colors"><Trash2 size={18} /></button>
                   </div>
                 </div>
               ))}
             </div>
          </div>
        </div>
      )}

      {activeTab === 'officers' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1 bg-white p-8 rounded-3xl shadow-sm border border-slate-200 h-fit">
            <h3 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
              <UserPlus size={20} className="text-primary-600" /> Create Officer
            </h3>
            <form onSubmit={handleCreateOfficer} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Full Name</label>
                <input name="name" className="w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-primary-500" required />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Phone Number</label>
                <input name="phone" className="w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-primary-500" required />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Role</label>
                <select name="role" className="w-full p-3 border rounded-xl bg-white outline-none focus:ring-2 focus:ring-primary-500">
                  <option value="procurement_officer">Procurement Officer</option>
                  <option value="reporting_officer">Reporting Officer</option>
                  <option value="weighing_officer">Weighing Officer</option>
                  <option value="grade_officer">Grade Officer</option>
                  <option value="payment_officer">Payment Officer</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase">Assign to Centre</label>
                <select name="centreId" className="w-full p-3 border rounded-xl bg-white outline-none focus:ring-2 focus:ring-primary-500">
                  {centres.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                </select>
              </div>
              <button type="submit" className="w-full bg-primary-600 text-white py-3 rounded-xl font-bold hover:bg-primary-700 transition-all">
                Assign Officer
              </button>
            </form>
          </div>
          <div className="lg:col-span-2 bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-6 border-b border-slate-100">
              <h3 className="text-xl font-bold text-slate-800">Staff Directory</h3>
            </div>
            <div className="divide-y divide-slate-100">
              {officers.filter(o => o.role !== 'admin').map(o => (
                <div key={o._id} className="p-6 flex justify-between items-center hover:bg-slate-50">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-slate-100 rounded-full text-slate-600"><Users size={20}/></div>
                    <div>
                      <p className="font-bold text-slate-800">{o.name}</p>
                      <p className="text-sm text-slate-500">{o.role.replace('_', ' ')} • {o.centre?.name || 'Unassigned'}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button className="p-2 text-slate-400 hover:text-red-500 transition-colors"><Trash2 size={18} /></button>
                  </div>
                </div>
              ))}
              {officers.filter(o => o.role !== 'admin').length === 0 && (
                <div className="p-12 text-center text-slate-400">
                  <p>No officers assigned yet.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'reports' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-8 shadow-sm border border-slate-200">
            <div className="flex justify-between items-center mb-8">
              <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                <BarChart3 size={20} className="text-primary-600" /> Published Reports
              </h3>
              <button className="bg-primary-600 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2">
                <Plus size={16} /> Generate New Report
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {reports.map(r => (
                <div key={r._id} className="p-6 border border-slate-100 rounded-2xl hover:border-primary-200 transition-all group bg-slate-50/50">
                  <div className="flex justify-between items-start mb-4">
                    <span className="px-2 py-1 bg-white text-primary-600 text-[10px] font-black uppercase rounded border border-primary-100">
                      {r.reportType}
                    </span>
                    <span className="text-xs text-slate-400">{new Date(r.publishedAt).toLocaleDateString()}</span>
                  </div>
                  <h4 className="font-bold text-slate-800 mb-2 group-hover:text-primary-600 transition-colors">{r.title}</h4>
                  <p className="text-sm text-slate-500 mb-4 line-clamp-2">{r.summary?.description || 'Detailed procurement summary report.'}</p>
                  <button className="w-full py-2 bg-white border border-slate-200 rounded-lg text-sm font-bold text-slate-600 hover:bg-slate-100 transition-all">
                    View Full Report
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function TabButton({ active, onClick, icon, label }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${
        active ? 'bg-primary-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-100'
      }`}
    >
      {icon} {label}
    </button>
  );
}

function StatCard({ icon, label, value, color }) {
  const colors = {
    blue: 'bg-blue-50 text-blue-600',
    indigo: 'bg-indigo-50 text-indigo-600',
    green: 'bg-green-50 text-green-600',
    amber: 'bg-amber-50 text-amber-600',
  };
  return (
    <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm transition-all hover:shadow-md group">
      <div className="flex items-center gap-3 mb-3">
        <div className={`p-2 rounded-lg ${colors[color]}`}>{React.cloneElement(icon, { size: 20 })}</div>
        <span className="text-xs font-bold text-slate-500 uppercase tracking-wide">{label}</span>
      </div>
      <div className="text-3xl font-black text-slate-800">{value}</div>
    </div>
  );
}
