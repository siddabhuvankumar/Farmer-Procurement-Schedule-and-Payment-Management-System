import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Clock3, RefreshCw, Scale, Search, History } from 'lucide-react';
import api from '../api/api';

function todayIST() {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(p => [p.type, p.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export default function WeighingOfficerPanel() {
  const [date, setDate] = useState(todayIST());
  const [tokens, setTokens] = useState([]);
  const [history, setHistory] = useState([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [weight, setWeight] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [pending, past] = await Promise.all([
        api.get('/weighing/pending', { params: { date } }),
        api.get('/weighing/history')
      ]);
      setTokens(pending.data.tokens || []);
      setHistory(past.data.procurements || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Unable to load the weighing worklist.');
      setTokens([]);
    } finally { setLoading(false); }
  }, [date]);

  useEffect(() => { load(); }, [load]);

  const filtered = tokens.filter(token => {
    const farmer = token.farmerId?.name || '';
    const number = token.tokenNumber || '';
    const crop = token.bookingId?.crop || '';
    const term = search.toLowerCase();
    return farmer.toLowerCase().includes(term) || number.toLowerCase().includes(term) || crop.toLowerCase().includes(term);
  });

  async function submitWeight(event) {
    event.preventDefault(); setSaving(true); setError(''); setMessage('');
    try {
      const response = await api.post('/weighing/weigh', { tokenId: selected._id, actualWeight: Number(weight) });
      setMessage(response.data.message || 'Weight recorded successfully.');
      setSelected(null); setWeight(''); await load();
    } catch (err) { setError(err.response?.data?.error || 'Could not save actual weight.'); }
    finally { setSaving(false); }
  }

  return <div className="space-y-6">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div><p className="text-sm font-semibold uppercase tracking-wide text-sky-700">Weighing Officer</p><h1 className="mt-1 text-2xl font-bold text-slate-900">Crop Weighing Desk</h1><p className="mt-1 text-sm text-slate-500">Record the verified actual weight for farmers reported at your centre.</p></div>
      <button onClick={load} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700"><RefreshCw size={16}/> Refresh</button>
    </div>
    {error && <div className="flex gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"><AlertCircle size={18}/>{error}</div>}
    {message && <div className="flex gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"><CheckCircle2 size={18}/>{message}</div>}
    <div className="grid gap-4 sm:grid-cols-3">
      <Summary icon={<Scale/>} label="Awaiting weighing" value={tokens.length}/>
      <Summary icon={<CheckCircle2/>} label="Weighed records" value={history.length}/>
      <Summary icon={<Clock3/>} label="Selected work date" value={date}/>
    </div>
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-end sm:justify-between">
        <div><h2 className="font-bold text-slate-900">Farmers awaiting weighing</h2><p className="text-sm text-slate-500">Only queue tokens issued after physical reporting appear here.</p></div>
        <div className="flex flex-col gap-2 sm:flex-row"><label className="text-xs font-semibold text-slate-500">Reported date<input type="date" value={date} onChange={e => setDate(e.target.value)} className="mt-1 block rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800"/></label><div className="relative self-end"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search farmer, crop, token" className="rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm"/></div></div>
      </div>
      {loading ? <p className="p-10 text-center text-sm text-slate-500">Loading weighing queue…</p> : filtered.length === 0 ? <Empty text="No farmers are waiting for weighing on this date."/> : <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-4">Token</th><th className="p-4">Farmer</th><th className="p-4">Crop</th><th className="p-4">Expected</th><th className="p-4">Slot</th><th className="p-4 text-right">Action</th></tr></thead><tbody className="divide-y divide-slate-100">{filtered.map(token => <tr key={token._id}><td className="p-4 font-bold text-sky-700">{token.tokenNumber}<div className="text-xs font-normal text-slate-500">Queue #{token.queuePosition}</div></td><td className="p-4"><div className="font-semibold text-slate-800">{token.farmerId?.name || 'Farmer'}</div><div className="text-xs text-slate-500">{token.farmerId?.phone || ''}</div></td><td className="p-4">{token.bookingId?.crop || '—'}</td><td className="p-4">{token.bookingId?.expectedQtyKg ?? '—'} kg</td><td className="p-4">{token.bookingId?.slot?.startTime || '—'} – {token.bookingId?.slot?.endTime || '—'}</td><td className="p-4 text-right"><button onClick={() => { setSelected(token); setWeight(''); }} className="rounded-lg bg-sky-600 px-3 py-2 text-xs font-bold text-white hover:bg-sky-700">Record weight</button></td></tr>)}</tbody></table></div>}
    </section>
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="flex items-center gap-2 border-b border-slate-100 p-5"><History size={18} className="text-slate-500"/><div><h2 className="font-bold text-slate-900">Recent weighing history</h2><p className="text-sm text-slate-500">Latest records from your assigned centre.</p></div></div>{history.length === 0 ? <Empty text="No completed weighing records yet."/> : <div className="overflow-x-auto"><table className="w-full min-w-[600px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-4">Farmer</th><th className="p-4">Crop</th><th className="p-4">Actual weight</th><th className="p-4">Recorded at</th><th className="p-4">Stage</th></tr></thead><tbody className="divide-y divide-slate-100">{history.map(item => <tr key={item._id}><td className="p-4 font-semibold">{item.farmer?.name || '—'}</td><td className="p-4">{item.crop}</td><td className="p-4 font-bold">{item.actualWeight} kg</td><td className="p-4">{item.weightRecordedAt ? new Date(item.weightRecordedAt).toLocaleString('en-IN') : '—'}</td><td className="p-4"><Stage value={item.status}/></td></tr>)}</tbody></table></div>}</section>
    {selected && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"><form onSubmit={submitWeight} className="w-full max-w-md space-y-5 rounded-2xl bg-white p-6 shadow-2xl"><div className="flex items-start justify-between"><div><p className="text-sm font-semibold text-sky-700">Record actual crop weight</p><h2 className="mt-1 text-xl font-bold text-slate-900">{selected.farmerId?.name || 'Farmer'}</h2></div><button type="button" onClick={() => setSelected(null)} className="rounded-lg px-2 py-1 text-slate-500">✕</button></div><div className="rounded-xl bg-slate-50 p-4 text-sm"><p><strong>Token:</strong> {selected.tokenNumber}</p><p><strong>Crop:</strong> {selected.bookingId?.crop}</p><p><strong>Expected quantity:</strong> {selected.bookingId?.expectedQtyKg} kg</p></div><label className="block text-sm font-semibold text-slate-700">Actual weight (kg)<input autoFocus type="number" min="0.01" step="0.01" required value={weight} onChange={e => setWeight(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-3 text-lg" placeholder="Enter measured weight"/></label><p className="text-xs text-slate-500">Enter the weight displayed by the verified weighing scale.</p><div className="flex justify-end gap-2"><button type="button" onClick={() => setSelected(null)} className="rounded-lg border px-4 py-2 text-sm font-semibold">Cancel</button><button disabled={saving} className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">{saving ? 'Saving…' : 'Save weight & send to grading'}</button></div></form></div>}
  </div>;
}

function Summary({ icon, label, value }) { return <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4"><div className="rounded-lg bg-sky-50 p-3 text-sky-700">{icon}</div><div><p className="text-xs text-slate-500">{label}</p><p className="text-xl font-bold text-slate-900">{value}</p></div></div>; }
function Empty({ text }) { return <div className="p-10 text-center text-sm text-slate-500">{text}</div>; }
function Stage({ value }) { return <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">{String(value || '').replaceAll('_', ' ')}</span>; }
