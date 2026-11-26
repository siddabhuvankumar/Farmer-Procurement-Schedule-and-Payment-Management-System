import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/api';
import {
  Building2, Users, ShieldCheck, Trash2, Search,
  CheckCircle, XCircle, LayoutDashboard, Globe, AlertCircle
} from 'lucide-react';

export default function SuperAdminDash() {
  const { user } = useAuth();
  const [pendingOrgs, setPendingOrgs] = useState([]);
  const [approvedOrgs, setApprovedOrgs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/organizations');
      const all = data.organizations || [];
      setPendingOrgs(all.filter(org => org.status === 'pending'));
      setApprovedOrgs(all.filter(org => org.status === 'active'));
    } catch (e) {
      console.error("Failed to fetch organizations", e);
    } finally {
      setLoading(false);
    }
  }

  async function handleApproval(orgId, status) {
    try {
      await api.patch(`/admin/organizations/${orgId}/status`, { status });
      fetchData();
      alert(`Organization ${status === 'active' ? 'Approved' : 'Rejected'}`);
    } catch (e) { alert("Error updating status"); }
  }

  async function handleDeleteOrg(orgId) {
    if (!window.confirm("Are you sure you want to delete this organization? This will remove all its centres and officers.")) return;
    try {
      await api.delete(`/admin/organizations/${orgId}`);
      fetchData();
      alert("Organization deleted");
    } catch (e) { alert("Error deleting organization"); }
  }

  if (loading) return <div className="flex items-center justify-center min-h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div></div>;

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-indigo-600 text-white rounded-2xl shadow-lg">
            <ShieldCheck size={28} />
          </div>
          <div>
            <h2 className="text-3xl font-black text-slate-800">Super Admin Console</h2>
            <p className="text-slate-500">Organization Approval & System Governance</p>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard icon={<Building2 />} label="Total Organizations" value={approvedOrgs.length + pendingOrgs.length} color="indigo" />
        <StatCard icon={<CheckCircle />} label="Approved" value={approvedOrgs.length} color="green" />
        <StatCard icon={<AlertCircle />} label="Pending Approval" value={pendingOrgs.length} color="amber" />
      </div>

      {/* Approval Queue */}
      {pendingOrgs.length > 0 && (
        <div className="bg-white rounded-3xl shadow-sm border border-amber-200 overflow-hidden">
          <div className="p-6 bg-amber-50 border-b border-amber-100 flex items-center gap-2">
            <AlertCircle className="text-amber-600" size={20} />
            <h3 className="text-lg font-bold text-amber-800">Pending Organization Approvals</h3>
          </div>
          <div className="divide-y divide-slate-100">
            {pendingOrgs.map(org => (
              <div key={org._id} className="p-6 flex justify-between items-center hover:bg-slate-50">
                <div>
                  <p className="font-bold text-slate-800">{org.name}</p>
                  <p className="text-sm text-slate-500">{org.code} • {org.district}, {org.state}</p>
                </div>
                <div className="flex gap-3">
                  <button onClick={() => handleApproval(org._id, 'rejected')} className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors" title="Reject">
                    <XCircle size={24} />
                  </button>
                  <button onClick={() => handleApproval(org._id, 'active')} className="p-2 text-green-500 hover:bg-green-50 rounded-lg transition-colors" title="Approve">
                    <CheckCircle size={24} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* All Organizations */}
      <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center">
          <h3 className="text-xl font-bold text-slate-800">All Organizations</h3>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input
              type="text" placeholder="Search..."
              className="pl-9 pr-4 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        <div className="divide-y divide-slate-100">
          {approvedOrgs.filter(org => org.name.toLowerCase().includes(searchTerm.toLowerCase())).map(org => (
            <div key={org._id} className="p-6 flex justify-between items-center hover:bg-slate-50 transition-colors">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
                  <Building2 size={20} />
                </div>
                <div>
                  <p className="font-bold text-slate-800">{org.name}</p>
                  <p className="text-sm text-slate-500">{org.code} • {org.district}, {org.state}</p>
                </div>
              </div>
              <button onClick={() => handleDeleteOrg(org._id)} className="p-2 text-slate-400 hover:text-red-500 transition-colors">
                <Trash2 size={18} />
              </button>
            </div>
          ))}
          {approvedOrgs.length === 0 && <div className="p-12 text-center text-slate-400">No approved organizations found.</div>}
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, color }) {
  const colors = { indigo: 'bg-indigo-50 text-indigo-600', blue: 'bg-blue-50 text-blue-600', green: 'bg-green-50 text-green-600', amber: 'bg-amber-50 text-amber-600' };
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
