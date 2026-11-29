import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, CreditCard, History, IndianRupee, RefreshCw, Search, Wallet } from 'lucide-react';
import api from '../api/api';

export default function PaymentOfficerPanel() {
  const [items, setItems] = useState([]);
  const [payments, setPayments] = useState([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [rate, setRate] = useState('');
  const [method, setMethod] = useState('UPI');
  const [reference, setReference] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [pending, history] = await Promise.all([api.get('/payments/pending'), api.get('/payments/history')]);
      setItems(pending.data.procurements || []); setPayments(history.data.payments || []);
    } catch (err) { setError(err.response?.data?.error || 'Unable to load payment worklist.'); setItems([]); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const filtered = items.filter(item => `${item.farmer?.name || ''} ${item.crop || ''} ${item.booking?._id || ''}`.toLowerCase().includes(search.toLowerCase()));
  const calculatedAmount = useMemo(() => {
    const weight = Number(selected?.actualWeight || 0); const perKg = Number(rate || 0);
    return weight > 0 && perKg > 0 ? (weight * perKg).toFixed(2) : '0.00';
  }, [selected, rate]);

  function openPayment(item) { setSelected(item); setRate(''); setMethod('UPI'); setReference(''); setConfirmed(false); }
  async function submit(event) {
    event.preventDefault(); setSaving(true); setError(''); setMessage('');
    try {
      const response = await api.post('/payments/process', { procurementId: selected._id, ratePerKg: Number(rate), paymentMethod: method, transactionReference: reference, paymentConfirmed: confirmed });
      setMessage(`${response.data.message} Amount recorded: ₹${Number(response.data.payment.amount).toFixed(2)}.`); setSelected(null); await load();
    } catch (err) { setError(err.response?.data?.error || 'Could not record payment.'); }
    finally { setSaving(false); }
  }

  return <div className="space-y-6">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-semibold uppercase tracking-wide text-indigo-700">Payment Officer</p><h1 className="mt-1 text-2xl font-bold text-slate-900">Farmer Payment Desk</h1><p className="mt-1 text-sm text-slate-500">Calculate payable value from accepted actual weight and record verified payment.</p></div><button onClick={load} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold"><RefreshCw size={16}/> Refresh</button></div>
    {error && <div className="flex gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"><AlertCircle size={18}/>{error}</div>}{message && <div className="flex gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"><CheckCircle2 size={18}/>{message}</div>}
    <div className="grid gap-4 sm:grid-cols-3"><Metric icon={<Wallet/>} label="Awaiting payment" value={items.length}/><Metric icon={<CheckCircle2/>} label="Recorded payments" value={payments.length}/><Metric icon={<IndianRupee/>} label="Total paid (history)" value={`₹${payments.filter(p => p.status === 'PAID').reduce((sum, p) => sum + Number(p.amount || 0), 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`}/></div>
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-end sm:justify-between"><div><h2 className="font-bold text-slate-900">Quality-approved procurements</h2><p className="text-sm text-slate-500">Only accepted and graded crops are eligible for payment.</p></div><div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search farmer or crop" className="rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm"/></div></div>
      {loading ? <div className="p-10 text-center text-sm text-slate-500">Loading payment worklist…</div> : filtered.length === 0 ? <Empty text="No quality-approved procurements are waiting for payment."/> : <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-4">Farmer</th><th className="p-4">Crop</th><th className="p-4">Actual weight</th><th className="p-4">Grade</th><th className="p-4">Moisture</th><th className="p-4 text-right">Action</th></tr></thead><tbody className="divide-y divide-slate-100">{filtered.map(item => <tr key={item._id}><td className="p-4"><div className="font-semibold">{item.farmer?.name || '—'}</div><div className="text-xs text-slate-500">{item.farmer?.phone || ''}</div></td><td className="p-4">{item.crop}</td><td className="p-4 font-bold">{item.actualWeight} kg</td><td className="p-4">{item.qualityGrade || '—'}</td><td className="p-4">{item.moisture ?? '—'}%</td><td className="p-4 text-right"><button onClick={() => openPayment(item)} className="rounded-lg bg-indigo-600 px-3 py-2 text-xs font-bold text-white">Prepare payment</button></td></tr>)}</tbody></table></div>}
    </section>
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="flex items-center gap-2 border-b border-slate-100 p-5"><History size={18} className="text-slate-500"/><div><h2 className="font-bold text-slate-900">Payment history</h2><p className="text-sm text-slate-500">Payment entries recorded by this centre.</p></div></div>{payments.length === 0 ? <Empty text="No payment history yet."/> : <div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-4">Farmer</th><th className="p-4">Amount</th><th className="p-4">Method</th><th className="p-4">Reference</th><th className="p-4">Date</th><th className="p-4">Status</th></tr></thead><tbody className="divide-y divide-slate-100">{payments.map(payment => <tr key={payment._id}><td className="p-4 font-semibold">{payment.farmerId?.name || '—'}</td><td className="p-4 font-bold">₹{Number(payment.amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td><td className="p-4">{payment.paymentMethod}</td><td className="p-4">{payment.transactionReference || '—'}</td><td className="p-4">{payment.processedAt ? new Date(payment.processedAt).toLocaleString('en-IN') : '—'}</td><td className="p-4"><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">{payment.status}</span></td></tr>)}</tbody></table></div>}</section>
    {selected && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"><form onSubmit={submit} className="w-full max-w-lg space-y-5 rounded-2xl bg-white p-6 shadow-2xl"><div className="flex items-start justify-between"><div><p className="text-sm font-semibold text-indigo-700">Payment calculation</p><h2 className="mt-1 text-xl font-bold text-slate-900">{selected.farmer?.name || 'Farmer'} · {selected.crop}</h2></div><button type="button" onClick={() => setSelected(null)} className="px-2 text-slate-500">✕</button></div><div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-sm"><p><strong>Actual weight</strong><br/>{selected.actualWeight} kg</p><p><strong>Quality grade</strong><br/>{selected.qualityGrade} · {selected.moisture}% moisture</p></div><label className="block text-sm font-semibold text-slate-700">Approved rate (₹ per kg)<input type="number" min="0.01" step="0.01" required value={rate} onChange={e => setRate(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5" placeholder="Enter the authorized rate"/></label><div className="rounded-xl border border-indigo-200 bg-indigo-50 p-4"><p className="text-sm font-medium text-indigo-700">Calculated payable amount</p><p className="mt-1 text-3xl font-extrabold text-indigo-900">₹{Number(calculatedAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p><p className="mt-1 text-xs text-indigo-700">{selected.actualWeight} kg × ₹{rate || '0'} per kg</p></div><label className="block text-sm font-semibold text-slate-700">Payment method<select value={method} onChange={e => setMethod(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5"><option value="UPI">UPI</option><option value="BANK_TRANSFER">Bank transfer</option><option value="DBT">DBT</option><option value="OTHER">Other</option></select></label><label className="block text-sm font-semibold text-slate-700">Transaction reference<input required value={reference} onChange={e => setReference(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5" placeholder="Enter UTR / transaction reference"/></label><label className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} className="mt-0.5 h-4 w-4"/><span>I have verified that this amount has actually been transferred to the farmer and the transaction reference is correct.</span></label><div className="flex justify-end gap-2"><button type="button" onClick={() => setSelected(null)} className="rounded-lg border px-4 py-2 text-sm font-semibold">Cancel</button><button disabled={saving || !confirmed || Number(rate) <= 0 || !reference.trim()} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">{saving ? 'Recording…' : 'Confirm payment & complete'}</button></div></form></div>}
  </div>;
}

function Metric({ icon, label, value }) { return <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4"><div className="rounded-lg bg-indigo-50 p-3 text-indigo-700">{icon}</div><div><p className="text-xs text-slate-500">{label}</p><p className="text-xl font-bold text-slate-900">{value}</p></div></div>; }
function Empty({ text }) { return <div className="p-10 text-center text-sm text-slate-500">{text}</div>; }
