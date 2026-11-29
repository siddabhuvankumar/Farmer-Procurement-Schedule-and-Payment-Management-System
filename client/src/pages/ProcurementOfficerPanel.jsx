import React, { useCallback, useEffect, useState } from 'react';
import { CalendarDays, Clock3, Users, ClipboardList, RefreshCw, PlusCircle, Lock, Unlock, AlertCircle } from 'lucide-react';
import api from '../api/api';

const today = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

const Stat = ({ label, value, icon: Icon }) => (
  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex items-center justify-between text-slate-500"><span className="text-sm font-medium">{label}</span><Icon size={19} /></div>
    <div className="mt-3 text-2xl font-bold text-slate-800">{value ?? 0}</div>
  </div>
);

export default function ProcurementOfficerPanel() {
  const [date, setDate] = useState(today());
  const [days, setDays] = useState(1);
  const [capacityPerSlot, setCapacityPerSlot] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/slots/officer/overview', { params: { date } });
      setData(response.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Unable to load the centre schedule.');
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => { loadOverview(); }, [loadOverview]);

  async function generateSchedule(e) {
    e.preventDefault();
    setSaving(true); setError(''); setMessage('');
    try {
      const payload = { date, days: Number(days) };
      if (capacityPerSlot !== '') payload.capacityPerSlot = Number(capacityPerSlot);
      const response = await api.post('/slots/officer/generate', payload);
      setMessage(`${response.data.message} New slots: ${response.data.created}.`);
      await loadOverview();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not generate the schedule.');
    } finally { setSaving(false); }
  }

  async function changeSlotStatus(slotId, status) {
    setError(''); setMessage('');
    try {
      await api.patch(`/slots/officer/${slotId}/status`, { status });
      setMessage(`Slot ${status === 'open' ? 'opened' : 'closed'} successfully.`);
      await loadOverview();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not update this slot.');
    }
  }

  const centre = data?.centre;
  const summary = data?.summary || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Procurement Officer</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Centre Schedule & Capacity</h1>
          <p className="mt-1 text-sm text-slate-500">Manage slots and monitor farmer bookings for your assigned centre.</p>
        </div>
        <button onClick={loadOverview} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      {error && <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"><AlertCircle size={18} className="mt-0.5 shrink-0" />{error}</div>}
      {message && <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{message}</div>}

      {centre && <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div><h2 className="text-lg font-bold text-slate-900">{centre.name}</h2><p className="text-sm text-slate-500">{centre.code} · {centre.district || ''}{centre.state ? `, ${centre.state}` : ''}</p></div>
          <div className="mt-2 text-sm text-slate-600 sm:mt-0"><Clock3 size={15} className="mr-1 inline" />{centre.openTime} – {centre.closeTime} · {centre.slotDurationMin} min slots</div>
        </div>
      </div>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Total Slots" value={summary.totalSlots} icon={CalendarDays} />
        <Stat label="Total Capacity" value={summary.totalCapacity} icon={Users} />
        <Stat label="Booked Capacity" value={summary.bookedCapacity} icon={ClipboardList} />
        <Stat label="Waiting Bookings" value={summary.waitingBookings} icon={Clock3} />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(320px,0.8fr)]">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div><h2 className="font-bold text-slate-900">Daily slot schedule</h2><p className="text-sm text-slate-500">Select a date to view its slots and capacity.</p></div>
            <label className="text-sm font-medium text-slate-600">Schedule date<input type="date" value={date} onChange={e => setDate(e.target.value)} className="mt-1 block rounded-lg border border-slate-300 px-3 py-2 text-slate-800" /></label>
          </div>
          {loading ? <p className="py-10 text-center text-sm text-slate-500">Loading schedule…</p> : !data?.slots?.length ? <div className="rounded-xl bg-slate-50 p-8 text-center text-sm text-slate-500">No slots generated for this date. Use the schedule form to create them.</div> : (
            <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-3">Time</th><th className="p-3">Capacity</th><th className="p-3">Booked</th><th className="p-3">Status</th><th className="p-3 text-right">Action</th></tr></thead>
              <tbody className="divide-y divide-slate-100">{data.slots.map(slot => <tr key={slot._id}>
                <td className="p-3 font-semibold text-slate-800">{slot.startTime} – {slot.endTime}</td>
                <td className="p-3">{slot.capacity}</td><td className="p-3">{slot.booked}</td>
                <td className="p-3"><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${slot.status === 'open' ? 'bg-emerald-100 text-emerald-700' : slot.status === 'full' ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-600'}`}>{slot.status}</span></td>
                <td className="p-3 text-right">{slot.status !== 'full' && <button onClick={() => changeSlotStatus(slot._id, slot.status === 'open' ? 'closed' : 'open')} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">{slot.status === 'open' ? <><Lock size={13}/> Close</> : <><Unlock size={13}/> Open</>}</button>}</td>
              </tr>)}</tbody>
            </table></div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-bold text-slate-900">Generate schedule</h2>
          <p className="mt-1 text-sm text-slate-500">Slots follow the centre's configured opening hours and duration.</p>
          <form onSubmit={generateSchedule} className="mt-5 space-y-4">
            <label className="block text-sm font-medium text-slate-700">Start date<input type="date" required value={date} onChange={e => setDate(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5" /></label>
            <label className="block text-sm font-medium text-slate-700">Number of days<input type="number" min="1" max="14" required value={days} onChange={e => setDays(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5" /></label>
            <label className="block text-sm font-medium text-slate-700">Capacity per slot <span className="font-normal text-slate-400">(optional)</span><input type="number" min="1" value={capacityPerSlot} onChange={e => setCapacityPerSlot(e.target.value)} placeholder="Automatically calculated" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5" /></label>
            <button type="submit" disabled={saving || loading || !centre} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"><PlusCircle size={17}/>{saving ? 'Generating…' : 'Generate slots'}</button>
            <p className="text-xs leading-5 text-slate-500">Existing slots are preserved. You can generate up to 14 days at a time. Slot capacity defaults to the centre's daily capacity divided across its available time slots.</p>
          </form>
        </section>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="font-bold text-slate-900">Booking overview</h2>
        <p className="mb-4 text-sm text-slate-500">Bookings associated with the selected day's slots.</p>
        {!data?.bookings?.length ? <p className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">No bookings for this date.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[600px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-3">Farmer</th><th className="p-3">Crop</th><th className="p-3">Expected quantity</th><th className="p-3">Slot</th><th className="p-3">Booking status</th><th className="p-3 text-right">Action</th></tr></thead><tbody className="divide-y divide-slate-100">{data.bookings.map(booking => <tr key={booking._id}><td className="p-3"><div className="font-semibold text-slate-800">{booking.farmer?.name || 'Farmer'}</div><div className="text-xs text-slate-500">{booking.farmer?.phone || ''}</div></td><td className="p-3">{booking.crop}</td><td className="p-3">{booking.expectedQtyKg} kg</td><td className="p-3">{booking.slot?.startTime || '—'} – {booking.slot?.endTime || '—'}</td><td className="p-3"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold uppercase text-slate-600">{booking.status}</span></td><td className="p-3 text-right">{booking.status === 'booked' && date < today() && <button onClick={async () => { if (!window.confirm('Mark this farmer as no-show and notify them?')) return; try { setError(''); setMessage(''); await api.post(`/reporting/${booking._id}/no-show`); setMessage('Booking marked no-show. Farmer notified.'); await loadOverview(); } catch (err) { setError(err.response?.data?.error || 'Unable to mark no-show.'); } }} className="px-3 py-1.5 rounded-lg border border-amber-300 text-amber-800 text-xs font-bold">Mark no-show</button>}</td></tr>)}</tbody></table></div>}
      </section>
    </div>
  );
}
