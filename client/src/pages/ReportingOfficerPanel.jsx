import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle, CalendarDays, CheckCircle2, Clock3, RefreshCw,
  Search, ShieldCheck, Ticket, Users, X
} from 'lucide-react';
import api from '../api/api';

function localDateValue() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function formatDate(value) {
  if (!value) return '—';
  const [year, month, day] = value.split('-');
  return `${day}/${month}/${year}`;
}

export default function ReportingOfficerPanel() {
  const [date, setDate] = useState(localDateValue);
  const [bookings, setBookings] = useState([]);
  const [history, setHistory] = useState([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [physicallyVerified, setPhysicallyVerified] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successToken, setSuccessToken] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [pendingResponse, historyResponse] = await Promise.all([
        api.get('/reporting/pending', { params: { date } }),
        api.get('/reporting/history', { params: { date } })
      ]);
      setBookings(pendingResponse.data.bookings || []);
      setHistory(historyResponse.data.tokens || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Unable to load reporting worklist. Please try again.');
      setBookings([]);
      setHistory([]);
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => { loadData(); }, [loadData]);

  const filteredBookings = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return bookings;
    return bookings.filter(booking => {
      const farmer = booking.farmer || {};
      return [farmer.name, farmer.phone, booking.crop, booking._id]
        .some(value => String(value || '').toLowerCase().includes(term));
    });
  }, [bookings, search]);

  async function confirmArrival(event) {
    event.preventDefault();
    if (!selected || !physicallyVerified || submitting) return;
    setSubmitting(true);
    setError('');
    try {
      const response = await api.post('/reporting/report', {
        bookingId: selected._id,
        physicallyVerified: true
      });
      setSuccessToken(response.data.token);
      setSelected(null);
      setPhysicallyVerified(false);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.error || 'Unable to verify farmer and issue token.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-emerald-100 p-3 text-emerald-700"><ShieldCheck size={25} /></div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Reporting Officer</h1>
            <p className="text-sm text-slate-500">Verify farmer arrival and issue queue tokens.</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 rounded-lg border bg-white px-3 py-2 text-sm">
            <CalendarDays size={16} className="text-slate-500" />
            <input aria-label="Procurement date" type="date" value={date} onChange={event => setDate(event.target.value)} className="outline-none" />
          </label>
          <button onClick={loadData} disabled={loading} className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" /> {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryCard icon={<CalendarDays />} label="Scheduled bookings" value={bookings.length} />
        <SummaryCard icon={<Users />} label="Farmers reported" value={history.length} />
        <SummaryCard icon={<Ticket />} label="Tokens issued" value={history.length} />
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-bold text-slate-900">Farmer arrival worklist</h2>
            <p className="text-sm text-slate-500">Bookings at your assigned centre for {formatDate(date)}.</p>
          </div>
          <div className="relative w-full sm:max-w-xs">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search farmer, phone or crop" className="w-full rounded-lg border py-2 pl-9 pr-3 text-sm outline-none focus:border-emerald-500" />
          </div>
        </div>
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">Loading reporting worklist…</div>
        ) : filteredBookings.length === 0 ? (
          <div className="p-10 text-center">
            <CalendarDays className="mx-auto mb-3 text-slate-300" size={34} />
            <p className="font-semibold text-slate-700">No pending bookings for this date</p>
            <p className="mt-1 text-sm text-slate-500">Choose another date or refresh after farmers book a slot.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Farmer</th><th className="px-5 py-3">Booking / crop</th><th className="px-5 py-3">Slot time</th><th className="px-5 py-3">Expected quantity</th><th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredBookings.map(booking => (
                  <tr key={booking._id} className="hover:bg-slate-50">
                    <td className="px-5 py-4"><div className="font-semibold text-slate-800">{booking.farmer?.name || 'Unknown farmer'}</div><div className="text-xs text-slate-500">{booking.farmer?.phone || 'No phone recorded'}</div></td>
                    <td className="px-5 py-4"><div className="font-medium text-slate-700">{booking.crop}</div><div className="text-xs text-slate-500">{String(booking._id).slice(-8).toUpperCase()}</div></td>
                    <td className="px-5 py-4"><span className="inline-flex items-center gap-1 text-slate-700"><Clock3 size={14} /> {booking.slot?.startTime || '—'} – {booking.slot?.endTime || '—'}</span></td>
                    <td className="px-5 py-4">{Number(booking.expectedQtyKg || 0).toLocaleString('en-IN')} kg</td>
                    <td className="px-5 py-4 text-right"><button onClick={() => { setSelected(booking); setPhysicallyVerified(false); }} className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700">Verify arrival</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b p-5"><h2 className="font-bold text-slate-900">Reporting history</h2><p className="text-sm text-slate-500">Queue tokens issued at your centre for the selected date.</p></div>
        {history.length === 0 ? <p className="p-6 text-sm text-slate-500">No farmers reported on this date yet.</p> : (
          <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-5 py-3">Token</th><th className="px-5 py-3">Farmer</th><th className="px-5 py-3">Crop</th><th className="px-5 py-3">Reported at</th><th className="px-5 py-3">Queue status</th></tr></thead><tbody className="divide-y divide-slate-100">{history.map(token => <tr key={token._id}><td className="px-5 py-3 font-bold text-emerald-700">{token.tokenNumber}</td><td className="px-5 py-3">{token.farmerId?.name || '—'}</td><td className="px-5 py-3">{token.bookingId?.crop || '—'}</td><td className="px-5 py-3">{token.reportedAt ? new Date(token.reportedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—'}</td><td className="px-5 py-3"><span className="rounded-full bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-700">{token.status}</span></td></tr>)}</tbody></table></div>
        )}
      </section>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true" aria-labelledby="verify-title">
          <form onSubmit={confirmArrival} className="w-full max-w-lg space-y-5 rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between"><div><h2 id="verify-title" className="text-xl font-bold text-slate-900">Verify farmer arrival</h2><p className="mt-1 text-sm text-slate-500">Check the farmer and booking before issuing a token.</p></div><button type="button" onClick={() => setSelected(null)} aria-label="Close" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={18} /></button></div>
            <div className="rounded-xl bg-slate-50 p-4 text-sm"><p><strong>Farmer:</strong> {selected.farmer?.name || 'Unknown'}</p><p><strong>Phone:</strong> {selected.farmer?.phone || 'Not recorded'}</p><p><strong>Crop:</strong> {selected.crop}</p><p><strong>Expected quantity:</strong> {selected.expectedQtyKg} kg</p><p><strong>Slot:</strong> {selected.slot?.startTime} – {selected.slot?.endTime}</p><p className="break-all"><strong>Booking ID:</strong> {selected._id}</p></div>
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"><input type="checkbox" checked={physicallyVerified} onChange={event => setPhysicallyVerified(event.target.checked)} className="mt-0.5 h-4 w-4 accent-emerald-600" /><span>I have physically verified that this farmer is present at the procurement centre and the booking details match.</span></label>
            <div className="flex justify-end gap-2"><button type="button" onClick={() => setSelected(null)} className="rounded-lg border px-4 py-2 text-sm font-semibold text-slate-700">Cancel</button><button type="submit" disabled={!physicallyVerified || submitting} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">{submitting ? 'Verifying…' : 'Confirm & generate token'}</button></div>
          </form>
        </div>
      )}

      {successToken && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl"><CheckCircle2 size={44} className="mx-auto text-emerald-600" /><h2 className="mt-3 text-xl font-bold text-slate-900">Farmer reported successfully</h2><p className="mt-1 text-sm text-slate-500">Queue token generated</p><div className="my-5 rounded-xl border-2 border-dashed border-emerald-300 bg-emerald-50 p-5"><p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">Queue token</p><p className="mt-1 break-all text-2xl font-extrabold text-emerald-800">{successToken.tokenNumber}</p><p className="mt-2 text-sm text-emerald-700">Queue position: {successToken.queuePosition}</p></div><button onClick={() => setSuccessToken(null)} className="w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white">Done</button></div>
        </div>
      )}
    </div>
  );
}

function SummaryCard({ icon, label, value }) {
  return <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="rounded-lg bg-emerald-50 p-3 text-emerald-700">{icon}</div><div><p className="text-xs font-medium text-slate-500">{label}</p><p className="text-2xl font-bold text-slate-900">{value}</p></div></div>;
}
