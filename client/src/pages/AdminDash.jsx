import React, { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/api';
import OperationsCenter from './OperationsCenter';
import { LayoutDashboard, Users, MapPin, FileText, RefreshCw, Plus, Search, UserPlus, Pencil, X, Save } from 'lucide-react';

const officerRoles = [
  ['procurement_officer', 'Procurement Officer'],
  ['reporting_officer', 'Reporting Officer'],
  ['weighing_officer', 'Weighing Officer'],
  ['grade_officer', 'Grade / Quality Officer'],
  ['payment_officer', 'Payment Officer'],
];
const emptyCentre = { name: '', code: '', address: '', contactPhone: '', district: '', state: '', dailyCapacity: 100, cropsAccepted: [], openTime: '08:00', closeTime: '17:00', active: true };
const emptyOfficer = { name: '', email: '', phone: '', role: 'procurement_officer', centreId: '', status: 'active' };

export default function AdminDash() {
  const { user } = useAuth();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState('overview');
  const [centres, setCentres] = useState([]);
  const [officers, setOfficers] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [centreModal, setCentreModal] = useState(null);
  const [officerModal, setOfficerModal] = useState(null);

  const fetchAllData = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [centresRes, officersRes, statsRes] = await Promise.all([
        api.get('/admin/centres'), api.get('/admin/officers'), api.get('/reports/summary')
      ]);
      setCentres(centresRes.data.centres || []);
      setOfficers((officersRes.data.officers || []).filter(o => o.role !== 'admin' && o.role !== 'super_admin'));
      setStats(statsRes.data || null);
    } catch (e) { setError(e.response?.data?.error || 'Unable to load organization dashboard data.'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchAllData(); }, [fetchAllData]);
  useEffect(() => {
    const section = new URLSearchParams(location.search).get('section');
    if (['overview', 'centres', 'officers', 'reports'].includes(section)) setActiveTab(section);
  }, [location.search]);

  async function createCentre(e) {
    e.preventDefault(); setBusy(true); setError('');
    const form = new FormData(e.currentTarget);
    const payload = Object.fromEntries(form);
    payload.dailyCapacity = Number(payload.dailyCapacity);
    payload.cropsAccepted = [...form.getAll('cropsAccepted')];
    try { await api.post('/admin/centres', payload); setCentreModal(null); await fetchAllData(); }
    catch (e) { setError(e.response?.data?.error || 'Unable to create centre.'); }
    finally { setBusy(false); }
  }

  async function saveCentre(e) {
    e.preventDefault(); if (!centreModal) return; setBusy(true); setError('');
    try {
      await api.patch(`/admin/centres/${centreModal._id}`, {
        name: centreModal.name, code: centreModal.code, address: centreModal.address, contactPhone: centreModal.contactPhone,
        district: centreModal.district, state: centreModal.state,
        dailyCapacity: Number(centreModal.dailyCapacity), cropsAccepted: centreModal.cropsAccepted,
        openTime: centreModal.openTime, closeTime: centreModal.closeTime, active: centreModal.active
      });
      setCentreModal(null); await fetchAllData();
    } catch (e) { setError(e.response?.data?.error || 'Unable to update centre.'); }
    finally { setBusy(false); }
  }

  async function createOfficer(e) {
    e.preventDefault(); setBusy(true); setError('');
    const form = new FormData(e.currentTarget); const payload = Object.fromEntries(form);
    const centre = centres.find(c => String(c._id) === String(payload.centreId));
    if (!centre) { setError('Select a valid procurement centre.'); setBusy(false); return; }
    payload.password = centre.code;
    try { await api.post('/admin/officers', payload); e.currentTarget.reset(); await fetchAllData(); }
    catch (e) { setError(e.response?.data?.error || 'Unable to create officer.'); }
    finally { setBusy(false); }
  }

  async function saveOfficer(e) {
    e.preventDefault(); if (!officerModal) return; setBusy(true); setError('');
    try {
      await api.patch(`/admin/officers/${officerModal._id}`, {
        name: officerModal.name, email: officerModal.email, phone: officerModal.phone,
        role: officerModal.role, centreId: officerModal.centreId, status: officerModal.status
      });
      setOfficerModal(null); await fetchAllData();
    } catch (e) { setError(e.response?.data?.error || 'Unable to update officer.'); }
    finally { setBusy(false); }
  }

  const cropChoices = ['PADDY', 'WHEAT', 'COTTON', 'MIRCHI', 'MAIZE', 'GROUNDNUT', 'SOYBEAN', 'TUR'];
  const metric = stats?.summary || {};
  if (loading) return <div className="min-h-[50vh] grid place-items-center"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600" /></div>;

  return <div className="space-y-6 min-w-0">
    <header className="flex flex-col xl:flex-row xl:items-center justify-between gap-4"><div><h1 className="text-2xl md:text-3xl font-black text-slate-800">Organization Control Panel</h1><p className="text-slate-500">Manage centres, officers and organization operations.</p><p className="text-xs text-slate-400 mt-1">Organization: {user?.organization?.name || user?.organizationName || 'Your organization'}</p></div>
      <nav className="flex flex-wrap gap-2 bg-white p-2 rounded-xl border">{[['overview','Overview',LayoutDashboard],['centres','Centres',MapPin],['officers','Officers',Users],['reports','Operations',FileText]].map(([key,label,Icon]) => <button key={key} onClick={() => setActiveTab(key)} className={`px-3 py-2 rounded-lg text-sm font-bold flex items-center gap-2 ${activeTab === key ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}><Icon size={16}/>{label}</button>)}</nav>
    </header>
    {error && <div role="alert" className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-xl flex justify-between gap-3"><span>{error}</span><button onClick={() => setError('')} aria-label="Dismiss"><X size={16}/></button></div>}

    {activeTab === 'overview' && <section className="space-y-5"><div className="flex justify-end"><button onClick={fetchAllData} className="px-3 py-2 rounded-lg border bg-white flex items-center gap-2 text-sm"><RefreshCw size={15}/>Refresh statistics</button></div><div className="grid grid-cols-2 xl:grid-cols-4 gap-3">{[
      ['Farmers with bookings', metric.totalFarmers ?? metric.farmerCount ?? '—'], ['Active Centres', centres.filter(c => c.active !== false).length], ['Procured Weight', `${Number(metric.actualWeightKg || 0).toLocaleString('en-IN')} kg`], ['Total Paid', `₹${Number(metric.totalPaid || 0).toLocaleString('en-IN')}`]
    ].map(([label,value]) => <div key={label} className="bg-white border rounded-2xl p-5"><p className="text-sm text-slate-500">{label}</p><p className="text-2xl font-black text-slate-800 mt-2">{value}</p></div>)}</div><div className="bg-white border rounded-2xl overflow-hidden"><div className="p-4 border-b font-bold">Centre performance</div><div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-slate-50 text-slate-500"><tr><th className="text-left p-3">Centre</th><th className="p-3">Bookings</th><th className="p-3">Weight (kg)</th><th className="p-3">Completed</th></tr></thead><tbody>{(stats?.byCentre || []).map(c => <tr key={c.centreId} className="border-t"><td className="p-3 font-semibold">{c.centreName}</td><td className="p-3 text-center">{c.bookings}</td><td className="p-3 text-center">{c.actualWeightKg}</td><td className="p-3 text-center">{c.completed}</td></tr>)}</tbody></table></div></div></section>}

    {activeTab === 'centres' && <section className="grid xl:grid-cols-[360px_minmax(0,1fr)] gap-5"><form onSubmit={createCentre} className="bg-white border rounded-2xl p-5 space-y-3 h-fit"><h2 className="font-bold text-lg flex items-center gap-2"><Plus size={18}/>Add procurement centre</h2><Field label="Centre name" name="name" required/><Field label="Centre code" name="code" required/><Field label="Address" name="address"/><Field label="Contact phone" name="contactPhone"/><div className="grid grid-cols-2 gap-2"><Field label="District" name="district" required/><Field label="State" name="state" defaultValue="Gujarat"/></div><Field label="Daily capacity" name="dailyCapacity" type="number" defaultValue="100" required/><div><label className="text-xs font-bold text-slate-600">Accepted crops</label><div className="grid grid-cols-2 gap-2 mt-2">{cropChoices.map(c => <label key={c} className="text-sm flex gap-2 items-center"><input type="checkbox" name="cropsAccepted" value={c}/>{c}</label>)}</div></div><div className="grid grid-cols-2 gap-2"><Field label="Opens" name="openTime" type="time" defaultValue="08:00" required/><Field label="Closes" name="closeTime" type="time" defaultValue="17:00" required/></div><button disabled={busy} className="w-full py-2.5 rounded-lg bg-indigo-600 text-white font-bold disabled:opacity-50">{busy ? 'Saving…' : 'Add Centre'}</button></form>
      <div className="bg-white border rounded-2xl overflow-hidden"><div className="p-4 border-b flex flex-wrap justify-between gap-3 items-center"><h2 className="font-bold">Managed centres ({centres.length})</h2><div className="relative"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder="Search centres" className="border rounded-lg py-2 pl-8 pr-3 text-sm"/></div></div><div className="divide-y">{centres.filter(c => `${c.name} ${c.code} ${c.district}`.toLowerCase().includes(searchTerm.toLowerCase())).map(c => <div key={c._id} className="p-4 flex flex-wrap justify-between gap-3 items-center"><div><p className="font-bold">{c.name} <span className="text-xs text-slate-400">({c.code})</span></p><p className="text-sm text-slate-500">{c.address || c.district} · Capacity {c.dailyCapacity} · {(c.cropsAccepted || []).join(', ')}</p><span className={`text-xs ${c.active === false ? 'text-red-600' : 'text-emerald-600'}`}>{c.active === false ? 'Inactive' : 'Active'}</span></div><button onClick={() => setCentreModal({ ...c, cropsAccepted: (c.cropsAccepted || []).flatMap(x => String(x).split(',')).map(x => x.trim()).filter(Boolean) })} className="px-3 py-2 border rounded-lg text-sm font-bold flex items-center gap-2"><Pencil size={14}/>Edit centre</button></div>)}</div></div>
    </section>}

    {activeTab === 'officers' && <section className="grid xl:grid-cols-[360px_minmax(0,1fr)] gap-5"><form onSubmit={createOfficer} className="bg-white border rounded-2xl p-5 space-y-3 h-fit"><h2 className="font-bold text-lg flex items-center gap-2"><UserPlus size={18}/>Add officer</h2><Field label="Full name" name="name" required/><Field label="Email (optional)" name="email" type="email"/><Field label="Phone number" name="phone" required/><label className="block text-xs font-bold text-slate-600">Officer role<select name="role" className="mt-1 w-full border rounded-lg p-2">{officerRoles.map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></label><label className="block text-xs font-bold text-slate-600">Assigned centre<select name="centreId" required className="mt-1 w-full border rounded-lg p-2"><option value="">Select centre</option>{centres.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}</select></label><p className="text-xs text-slate-500">Initial password is set to the selected centre code.</p><button disabled={busy || !centres.length} className="w-full py-2.5 rounded-lg bg-indigo-600 text-white font-bold disabled:opacity-50">{busy ? 'Creating…' : 'Add Officer'}</button></form>
      <div className="bg-white border rounded-2xl overflow-hidden"><div className="p-4 border-b"><h2 className="font-bold">Organization officers ({officers.length})</h2></div><div className="divide-y">{officers.map(o => <div key={o._id} className="p-4 flex flex-wrap justify-between items-center gap-3"><div><p className="font-bold">{o.name}</p><p className="text-sm text-slate-500">{o.email || 'No email'} · {o.phone} · {o.centre?.name || 'No centre'}</p><p className="text-xs text-slate-400">{officerRoles.find(r => r[0] === o.role)?.[1] || o.role} · {o.status || 'active'}</p></div><button onClick={() => setOfficerModal({ ...o, centreId: o.centre?._id || o.centre || '' })} className="px-3 py-2 border rounded-lg text-sm font-bold flex items-center gap-2"><Pencil size={14}/>Edit details</button></div>)}</div></div>
    </section>}

    {activeTab === 'reports' && <OperationsCenter centres={centres}/>}

    {centreModal && <Modal title="Edit procurement centre" onClose={() => setCentreModal(null)}><form onSubmit={saveCentre} className="space-y-3"><Field label="Centre name" value={centreModal.name} onChange={v => setCentreModal(s => ({...s,name:v}))} required/><Field label="Centre code" value={centreModal.code} onChange={v => setCentreModal(s => ({...s,code:v}))} required/><Field label="Address" value={centreModal.address || ''} onChange={v => setCentreModal(s => ({...s,address:v}))}/><Field label="Contact phone" value={centreModal.contactPhone || ''} onChange={v => setCentreModal(s => ({...s,contactPhone:v}))}/><div className="grid grid-cols-2 gap-2"><Field label="District" value={centreModal.district || ''} onChange={v => setCentreModal(s => ({...s,district:v}))}/><Field label="State" value={centreModal.state || ''} onChange={v => setCentreModal(s => ({...s,state:v}))}/></div><Field label="Daily capacity" type="number" value={centreModal.dailyCapacity} onChange={v => setCentreModal(s => ({...s,dailyCapacity:v}))} required/><div><p className="text-xs font-bold text-slate-600 mb-2">Accepted crops</p><div className="grid grid-cols-2 gap-2">{cropChoices.map(c => <label key={c} className="text-sm flex gap-2"><input type="checkbox" checked={centreModal.cropsAccepted.includes(c)} onChange={e => setCentreModal(s => ({...s,cropsAccepted:e.target.checked ? [...s.cropsAccepted,c] : s.cropsAccepted.filter(x => x !== c)}))}/>{c}</label>)}</div></div><div className="grid grid-cols-2 gap-2"><Field label="Opens" type="time" value={centreModal.openTime || ''} onChange={v => setCentreModal(s => ({...s,openTime:v}))}/><Field label="Closes" type="time" value={centreModal.closeTime || ''} onChange={v => setCentreModal(s => ({...s,closeTime:v}))}/></div><label className="flex gap-2 items-center text-sm"><input type="checkbox" checked={centreModal.active !== false} onChange={e => setCentreModal(s => ({...s,active:e.target.checked}))}/>Centre active</label><ModalActions busy={busy} onCancel={() => setCentreModal(null)}/></form></Modal>}

    {officerModal && <Modal title="Edit officer details" onClose={() => setOfficerModal(null)}><form onSubmit={saveOfficer} className="space-y-3"><Field label="Full name" value={officerModal.name || ''} onChange={v => setOfficerModal(s => ({...s,name:v}))} required/><Field label="Email" type="email" value={officerModal.email || ''} onChange={v => setOfficerModal(s => ({...s,email:v}))}/><Field label="Phone" value={officerModal.phone || ''} onChange={v => setOfficerModal(s => ({...s,phone:v}))} required/><label className="block text-xs font-bold text-slate-600">Role<select value={officerModal.role} onChange={e => setOfficerModal(s => ({...s,role:e.target.value}))} className="mt-1 w-full border rounded-lg p-2">{officerRoles.map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></label><label className="block text-xs font-bold text-slate-600">Assigned centre<select value={officerModal.centreId || ''} onChange={e => setOfficerModal(s => ({...s,centreId:e.target.value}))} className="mt-1 w-full border rounded-lg p-2"><option value="">No centre</option>{centres.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}</select></label><label className="block text-xs font-bold text-slate-600">Account status<select value={officerModal.status || 'active'} onChange={e => setOfficerModal(s => ({...s,status:e.target.value}))} className="mt-1 w-full border rounded-lg p-2"><option value="active">Active</option><option value="rejected">Disabled</option></select></label><ModalActions busy={busy} onCancel={() => setOfficerModal(null)}/></form></Modal>}
  </div>;
}

function Field({ label, name, value, onChange, type = 'text', required = false, defaultValue }) { return <label className="block text-xs font-bold text-slate-600">{label}<input name={name} type={type} required={required} value={value} defaultValue={value === undefined ? defaultValue : undefined} onChange={onChange ? e => onChange(e.target.value) : undefined} className="mt-1 w-full border rounded-lg p-2.5 text-sm font-normal"/></label>; }
function Modal({ title, onClose, children }) { return <div className="fixed inset-0 z-50 bg-slate-950/50 p-3 sm:p-6 grid place-items-center"><div className="bg-white w-full max-w-2xl max-h-[92vh] rounded-2xl shadow-2xl flex flex-col"><div className="p-4 border-b flex justify-between items-center"><h2 className="font-bold text-lg">{title}</h2><button onClick={onClose} className="p-2 rounded-lg hover:bg-slate-100"><X size={18}/></button></div><div className="p-5 overflow-y-auto">{children}</div></div></div>; }
function ModalActions({ busy, onCancel }) { return <div className="flex justify-end gap-2 pt-3 border-t"><button type="button" onClick={onCancel} className="px-4 py-2 border rounded-lg">Cancel</button><button disabled={busy} className="px-4 py-2 bg-indigo-600 text-white rounded-lg flex items-center gap-2 disabled:opacity-50"><Save size={15}/>{busy ? 'Saving…' : 'Save changes'}</button></div>; }
