import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Award, CheckCircle2, History, RefreshCw, Search, ShieldCheck } from 'lucide-react';
import api from '../api/api';

export default function GradeOfficerPanel() {
  const [items, setItems] = useState([]);
  const [history, setHistory] = useState([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [grade, setGrade] = useState('A');
  const [moisture, setMoisture] = useState('');
  const [result, setResult] = useState('ACCEPTED');
  const [remarks, setRemarks] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [pending, past] = await Promise.all([api.get('/quality/pending'), api.get('/quality/history')]);
      setItems(pending.data.procurements || []); setHistory(past.data.procurements || []);
    } catch (err) { setError(err.response?.data?.error || 'Unable to load quality worklist.'); setItems([]); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const filtered = items.filter(item => `${item.farmer?.name || ''} ${item.crop || ''} ${item.booking?._id || ''}`.toLowerCase().includes(search.toLowerCase()));
  function openGrade(item) { setSelected(item); setGrade('A'); setMoisture(''); setResult('ACCEPTED'); setRemarks(''); }

  async function submit(event) {
    event.preventDefault(); setSaving(true); setError(''); setMessage('');
    try {
      const response = await api.post('/quality/grade', { procurementId: selected._id, qualityGrade: grade, moisture: Number(moisture), qualityResult: result, qualityRemarks: remarks });
      setMessage(response.data.message || 'Quality assessment saved.'); setSelected(null); await load();
    } catch (err) { setError(err.response?.data?.error || 'Could not save quality assessment.'); }
    finally { setSaving(false); }
  }

  return <div className="space-y-6">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-semibold uppercase tracking-wide text-amber-700">Grade / Quality Officer</p><h1 className="mt-1 text-2xl font-bold text-slate-900">Crop Quality Inspection</h1><p className="mt-1 text-sm text-slate-500">Inspect weighed crops, record moisture and grade, then accept or reject.</p></div><button onClick={load} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold"><RefreshCw size={16}/> Refresh</button></div>
    {error && <div className="flex gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"><AlertCircle size={18}/>{error}</div>}{message && <div className="flex gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"><CheckCircle2 size={18}/>{message}</div>}
    <div className="grid gap-4 sm:grid-cols-3"><Metric icon={<Award/>} label="Awaiting inspection" value={items.length}/><Metric icon={<ShieldCheck/>} label="Reviewed records" value={history.length}/><Metric icon={<CheckCircle2/>} label="Accepted in history" value={history.filter(x => x.qualityResult === 'ACCEPTED').length}/></div>
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-end sm:justify-between"><div><h2 className="font-bold text-slate-900">Awaiting quality inspection</h2><p className="text-sm text-slate-500">Only completed weighing records are shown.</p></div><div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search farmer or crop" className="rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm"/></div></div>
      {loading ? <div className="p-10 text-center text-sm text-slate-500">Loading quality worklist…</div> : filtered.length === 0 ? <Empty text="No weighed crops are waiting for quality inspection."/> : <div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-4">Farmer</th><th className="p-4">Crop</th><th className="p-4">Actual weight</th><th className="p-4">Weighed at</th><th className="p-4 text-right">Action</th></tr></thead><tbody className="divide-y divide-slate-100">{filtered.map(item => <tr key={item._id}><td className="p-4"><div className="font-semibold">{item.farmer?.name || '—'}</div><div className="text-xs text-slate-500">{item.farmer?.phone || ''}</div></td><td className="p-4">{item.crop}</td><td className="p-4 font-bold">{item.actualWeight} kg</td><td className="p-4">{item.weightRecordedAt ? new Date(item.weightRecordedAt).toLocaleString('en-IN') : '—'}</td><td className="p-4 text-right"><button onClick={() => openGrade(item)} className="rounded-lg bg-amber-600 px-3 py-2 text-xs font-bold text-white">Inspect quality</button></td></tr>)}</tbody></table></div>}
    </section>
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="flex items-center gap-2 border-b border-slate-100 p-5"><History size={18} className="text-slate-500"/><div><h2 className="font-bold text-slate-900">Quality inspection history</h2><p className="text-sm text-slate-500">Latest accepted and rejected inspections.</p></div></div>{history.length === 0 ? <Empty text="No quality inspections have been completed yet."/> : <div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-4">Farmer</th><th className="p-4">Crop</th><th className="p-4">Weight</th><th className="p-4">Grade</th><th className="p-4">Moisture</th><th className="p-4">Result</th></tr></thead><tbody className="divide-y divide-slate-100">{history.map(item => <tr key={item._id}><td className="p-4 font-semibold">{item.farmer?.name || '—'}</td><td className="p-4">{item.booking?.crop || item.crop}</td><td className="p-4">{item.actualWeight} kg</td><td className="p-4">{item.qualityGrade || '—'}</td><td className="p-4">{item.moisture ?? '—'}%</td><td className="p-4"><Result value={item.qualityResult}/></td></tr>)}</tbody></table></div>}</section>
    {selected && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"><form onSubmit={submit} className="w-full max-w-lg space-y-5 rounded-2xl bg-white p-6 shadow-2xl"><div className="flex items-start justify-between"><div><p className="text-sm font-semibold text-amber-700">Quality inspection</p><h2 className="mt-1 text-xl font-bold text-slate-900">{selected.farmer?.name || 'Farmer'} · {selected.crop}</h2></div><button type="button" onClick={() => setSelected(null)} className="px-2 text-slate-500">✕</button></div><div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-sm"><p><strong>Actual weight:</strong><br/>{selected.actualWeight} kg</p><p><strong>Expected:</strong><br/>{selected.booking?.expectedQtyKg ?? '—'} kg</p></div><div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-semibold text-slate-700">Quality grade<select value={grade} onChange={e => setGrade(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5"><option value="A">Grade A</option><option value="B">Grade B</option><option value="C">Grade C</option></select></label><label className="text-sm font-semibold text-slate-700">Moisture (%)<input type="number" min="0" max="100" step="0.1" required value={moisture} onChange={e => setMoisture(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5" placeholder="e.g. 12.5"/></label></div><label className="block text-sm font-semibold text-slate-700">Inspection result<select value={result} onChange={e => setResult(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5"><option value="ACCEPTED">Accepted – eligible for payment</option><option value="REJECTED">Rejected – no payment</option></select></label><label className="block text-sm font-semibold text-slate-700">Remarks<textarea rows="3" value={remarks} onChange={e => setRemarks(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5" placeholder="Optional inspection remarks"/></label>{result === 'REJECTED' && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">Rejected crops will be closed and will not appear in the Payment Officer worklist.</p>}<div className="flex justify-end gap-2"><button type="button" onClick={() => setSelected(null)} className="rounded-lg border px-4 py-2 text-sm font-semibold">Cancel</button><button disabled={saving} className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">{saving ? 'Saving…' : 'Save quality decision'}</button></div></form></div>}
  </div>;
}

function Metric({ icon, label, value }) { return <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4"><div className="rounded-lg bg-amber-50 p-3 text-amber-700">{icon}</div><div><p className="text-xs text-slate-500">{label}</p><p className="text-xl font-bold text-slate-900">{value}</p></div></div>; }
function Empty({ text }) { return <div className="p-10 text-center text-sm text-slate-500">{text}</div>; }
function Result({ value }) { const ok = value === 'ACCEPTED'; return <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${ok ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>{value || '—'}</span>; }
