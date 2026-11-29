import React, { useEffect, useMemo, useState } from 'react';
import { Bell, ClipboardList, FileSpreadsheet, RefreshCw, Download } from 'lucide-react';
import api from '../api/api';

const today = new Date().toLocaleDateString('en-CA');
const number = value => Number(value || 0).toLocaleString('en-IN');

export default function SuperAdminOversight({ organizations = [] }) {
  const [tab, setTab] = useState('reports');
  const [filters, setFilters] = useState({ organizationId: '', centreId: '', from: today, to: today });
  const [report, setReport] = useState(null);
  const [centres, setCentres] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [audit, setAudit] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const params = useMemo(() => Object.fromEntries(Object.entries(filters).filter(([, value]) => value)), [filters]);

  async function loadReport() {
    setLoading(true); setError('');
    try {
      const { data } = await api.get('/reports/summary', { params });
      setReport(data);
      setCentres(data.centres || []);
    } catch (e) { setError(e.response?.data?.error || 'Unable to load organization reports.'); }
    finally { setLoading(false); }
  }
  async function loadNotifications() {
    setError('');
    try {
      const { data } = await api.get('/notifications/oversight', { params: { organizationId: filters.organizationId || undefined, centreId: filters.centreId || undefined, from: filters.from || undefined, to: filters.to || undefined, limit: 200 } });
      setNotifications(data.notifications || []);
    } catch (e) { setError(e.response?.data?.error || 'Unable to load notification history.'); }
  }
  async function loadAudit() {
    setError('');
    try {
      const { data } = await api.get('/audit', { params: { organizationId: filters.organizationId || undefined, centreId: filters.centreId || undefined, from: filters.from || undefined, to: filters.to || undefined, limit: 300 } });
      setAudit(data.logs || []);
    } catch (e) { setError(e.response?.data?.error || 'Unable to load audit history.'); }
  }
  useEffect(() => { if (tab === 'reports') loadReport(); if (tab === 'notifications') loadNotifications(); if (tab === 'audit') loadAudit(); }, [tab]);

  function exportCsv() {
    if (!report) return;
    const rows = [['Metric', 'Value'], ...Object.entries(report.summary || {})];
    rows.push([], ['Crop', 'Transactions', 'Actual weight (kg)', 'Accepted', 'Rejected']);
    (report.byCrop || []).forEach(row => rows.push([row.crop, row.transactions, row.actualWeightKg, row.accepted, row.rejected]));
    rows.push([], ['Centre', 'Bookings', 'Actual weight (kg)', 'Completed']);
    (report.byCentre || []).forEach(row => rows.push([row.centreName, row.bookings, row.actualWeightKg, row.completed]));
    const csv = rows.map(row => row.map(value => `"${String(value ?? '').replaceAll('"', '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = `system-procurement-report-${today}.csv`; anchor.click(); URL.revokeObjectURL(url);
  }

  const summary = report?.summary || {};
  const metrics = [['Bookings', summary.totalBookings], ['Expected quantity (kg)', summary.expectedQuantityKg], ['Actual procurement (kg)', summary.actualWeightKg], ['Accepted lots', summary.accepted], ['Rejected lots', summary.rejected], ['Paid amount (₹)', summary.totalPaid], ['Pending payments', summary.pendingPayments], ['Cancelled bookings', summary.cancelled]];
  const tabs = [['reports', 'Reports', FileSpreadsheet], ['notifications', 'Notifications', Bell], ['audit', 'Audit history', ClipboardList]];

  return <div className="space-y-5">
    <div className="flex flex-wrap gap-2">{tabs.map(([key, label, Icon]) => <button key={key} onClick={() => setTab(key)} className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 ${tab === key ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'}`}><Icon size={16}/>{label}</button>)}</div>
    <div className="bg-white border rounded-2xl p-4 flex flex-wrap items-end gap-3">
      <label className="text-xs font-bold text-slate-500">Organization<select value={filters.organizationId} onChange={e => setFilters(f => ({ ...f, organizationId: e.target.value, centreId: '' }))} className="block mt-1 p-2 border rounded-lg min-w-52"><option value="">All organizations</option>{organizations.map(org => <option key={org._id} value={org._id}>{org.name}</option>)}</select></label>
      <label className="text-xs font-bold text-slate-500">Centre<select value={filters.centreId} onChange={e => setFilters(f => ({ ...f, centreId: e.target.value }))} className="block mt-1 p-2 border rounded-lg min-w-44"><option value="">All centres</option>{centres.filter(c => !filters.organizationId || String(c.organizationId) === String(filters.organizationId)).map(c => <option key={c._id} value={c._id}>{c.name}</option>)}</select></label>
      <label className="text-xs font-bold text-slate-500">From<input type="date" value={filters.from} onChange={e => setFilters(f => ({ ...f, from: e.target.value }))} className="block mt-1 p-2 border rounded-lg"/></label>
      <label className="text-xs font-bold text-slate-500">To<input type="date" value={filters.to} onChange={e => setFilters(f => ({ ...f, to: e.target.value }))} className="block mt-1 p-2 border rounded-lg"/></label>
      <button onClick={() => tab === 'reports' ? loadReport() : tab === 'audit' ? loadAudit() : loadNotifications()} className="px-4 py-2 bg-indigo-600 text-white rounded-lg flex items-center gap-2"><RefreshCw size={15}/>Apply filters</button>
    </div>
    {error && <div className="bg-red-50 text-red-700 border border-red-100 rounded-xl p-3 text-sm">{error}</div>}
    {tab === 'reports' && <section className="bg-white rounded-2xl border p-5 space-y-5">
      <div className="flex justify-between items-center"><h3 className="font-bold text-slate-800">Organization-wide procurement summary</h3><button onClick={exportCsv} disabled={!report} className="px-3 py-2 border rounded-lg flex items-center gap-2 text-sm disabled:opacity-40"><Download size={15}/>Export CSV</button></div>
      {loading ? <p className="text-slate-500">Loading reports…</p> : <><div className="grid grid-cols-2 lg:grid-cols-4 gap-3">{metrics.map(([label, value]) => <div key={label} className="bg-slate-50 border rounded-xl p-4"><p className="text-xs text-slate-500">{label}</p><p className="text-xl font-black text-slate-800 mt-1">{number(value)}</p></div>)}</div>
        <div className="grid lg:grid-cols-2 gap-5"><div><h4 className="font-bold mb-2">Crop-wise procurement</h4><div className="overflow-auto"><table className="w-full text-sm"><thead><tr className="text-left text-slate-500"><th className="p-2">Crop</th><th className="p-2">Weight kg</th><th className="p-2">Accepted</th><th className="p-2">Rejected</th></tr></thead><tbody>{(report?.byCrop || []).map(row => <tr key={row.crop} className="border-t"><td className="p-2">{row.crop}</td><td className="p-2">{number(row.actualWeightKg)}</td><td className="p-2">{row.accepted}</td><td className="p-2">{row.rejected}</td></tr>)}</tbody></table></div></div>
        <div><h4 className="font-bold mb-2">Centre-wise performance</h4><div className="overflow-auto"><table className="w-full text-sm"><thead><tr className="text-left text-slate-500"><th className="p-2">Centre</th><th className="p-2">Bookings</th><th className="p-2">Weight kg</th><th className="p-2">Done</th></tr></thead><tbody>{(report?.byCentre || []).map(row => <tr key={row.centreId} className="border-t"><td className="p-2">{row.centreName}</td><td className="p-2">{row.bookings}</td><td className="p-2">{number(row.actualWeightKg)}</td><td className="p-2">{row.completed}</td></tr>)}</tbody></table></div></div></div></>}
    </section>}
    {tab === 'notifications' && <section className="bg-white rounded-2xl border p-5"><div className="flex justify-between items-center mb-4"><h3 className="font-bold">System notification history</h3><span className="text-xs text-slate-500">Read-only oversight</span></div>{notifications.length === 0 ? <p className="text-slate-500">No notifications found for this filter.</p> : notifications.map(n => <div key={n._id} className="border-b py-3"><div className="flex flex-wrap justify-between gap-2"><p className="font-semibold text-sm">{n.title}</p><span className="text-xs text-slate-400">{new Date(n.createdAt).toLocaleString()}</span></div><p className="text-sm text-slate-600">{n.message}</p><p className="text-xs text-slate-400 mt-1">Recipient: {n.userId?.name || 'Unknown'} {n.userId?.role ? `(${n.userId.role})` : ''} · {n.type}</p></div>)}</section>}
    {tab === 'audit' && <section className="bg-white rounded-2xl border p-5"><div className="flex justify-between items-center mb-4"><h3 className="font-bold">Append-only activity history</h3><span className="text-xs text-slate-500">Read-only oversight</span></div><div className="overflow-auto"><table className="w-full text-sm"><thead><tr className="text-left text-slate-500"><th className="p-2">Time</th><th className="p-2">Organization</th><th className="p-2">User</th><th className="p-2">Role</th><th className="p-2">Action</th><th className="p-2">Status</th></tr></thead><tbody>{audit.map(log => <tr key={log._id} className="border-t"><td className="p-2 whitespace-nowrap">{new Date(log.createdAt).toLocaleString()}</td><td className="p-2">{log.organizationName || '—'}</td><td className="p-2">{log.actorName || 'User'}</td><td className="p-2">{log.actorRole}</td><td className="p-2">{log.action}</td><td className="p-2">{log.statusCode}</td></tr>)}</tbody></table>{audit.length === 0 && <p className="p-4 text-slate-500">No audit events found for this filter.</p>}</div></section>}
  </div>;
}
