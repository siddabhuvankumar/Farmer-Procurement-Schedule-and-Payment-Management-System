import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLocation } from 'react-router-dom';
import api from '../api/api';
import {
  Calendar, MapPin, Clock, CheckCircle, FileText, Loader2,
  Activity, Package, Scale, RefreshCw, X, Ticket, AlertCircle
} from 'lucide-react';
import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
const ACTIVE_STATUSES = ['booked', 'waiting', 'processing'];

function localDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDate(value) {
  if (!value) return 'Not available';
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString();
}

function statusLabel(status) {
  return ({ booked: 'Booking confirmed', waiting: 'Reported – waiting for turn', processing: 'Procurement in progress', completed: 'Completed', cancelled: 'Cancelled', no_show: 'Marked as no-show' })[status] || status || 'Unknown';
}

export default function FarmerDash() {
  const { user } = useAuth();
  const location = useLocation();
  const [booking, setBooking] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [historyFilterDraft, setHistoryFilterDraft] = useState({ from: '', to: '', centre: '' });
  const [historyFilters, setHistoryFilters] = useState({ from: '', to: '', centre: '' });
  const unreadNotifications = notifications.filter(item => !item.isRead).length;

  const refreshBookings = useCallback(async (showSpinner = false) => {
    if (showSpinner) setRefreshing(true);
    setError('');
    try {
      const [currentResponse, historyResponse] = await Promise.all([
        api.get('/bookings/my-current'),
        api.get('/bookings/mine')
      ]);
      setBooking(currentResponse.data?.booking || null);
      setHistory(Array.isArray(historyResponse.data?.bookings) ? historyResponse.data.bookings : []);
      const notificationResponse = await api.get('/notifications?limit=50');
      setNotifications((notificationResponse.data?.notifications || []).slice().sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)).slice(0, 5));
    } catch (err) {
      setError(err.response?.data?.error || 'Could not load your bookings. Please refresh or sign in again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { refreshBookings(); }, [refreshBookings]);
  useEffect(() => {
    const section = new URLSearchParams(location.search).get('section');
    if (section === 'book' || section === 'centres') setShowBookingModal(true);
    if (section === 'bookings') document.getElementById('farmer-booking-history')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [location.search]);
  useEffect(() => {
    const socket = io(SOCKET_URL, { reconnection: true });
    const refreshNotifications = async () => {
      try { const { data } = await api.get('/notifications?limit=50'); setNotifications((data.notifications || []).slice().sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)).slice(0, 5)); } catch (_) {}
    };
    socket.on('notification:new', refreshNotifications);
    return () => { socket.off('notification:new', refreshNotifications); socket.disconnect(); };
  }, []);

  // Socket events only trigger a fresh API read; the server remains the source of truth.
  useEffect(() => {
    if (!booking?._id) return undefined;
    const socket = io(SOCKET_URL, { reconnection: true, transports: ['polling', 'websocket'] });
    const refresh = () => refreshBookings();
    socket.on('connect', () => {
      socket.emit('subscribe:booking', booking._id);
      if (booking.centre?._id) socket.emit('subscribe:centre', booking.centre._id);
    });
    socket.on('booking:update', refresh);
    socket.on('queue:update', refresh);
    return () => {
      socket.off('booking:update', refresh);
      socket.off('queue:update', refresh);
      socket.disconnect();
    };
  }, [booking?._id, booking?.centre?._id, refreshBookings]);

  const activeHistory = useMemo(() => history.filter(item => ACTIVE_STATUSES.includes(item.status) || item.status === 'no_show'), [history]);
  const historyCentres = useMemo(() => {
    const unique = new Map();
    history.forEach(item => {
      const id = item.centre?._id;
      if (id) unique.set(String(id), item.centre?.name || 'Unnamed centre');
    });
    return Array.from(unique, ([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
  }, [history]);
  const filteredHistory = useMemo(() => history.filter(item => {
    const bookingDate = String(item.slot?.date || '').slice(0, 10);
    if (historyFilters.from && (!bookingDate || bookingDate < historyFilters.from)) return false;
    if (historyFilters.to && (!bookingDate || bookingDate > historyFilters.to)) return false;
    if (historyFilters.centre && String(item.centre?._id || '') !== historyFilters.centre) return false;
    return true;
  }), [history, historyFilters]);

  if (loading) return <div className="flex items-center justify-center min-h-[60vh]"><Loader2 className="animate-spin text-primary-600" size={40} /></div>;

  return (
    <div className="space-y-8">
      <div className="bg-gradient-to-r from-indigo-700 via-blue-700 to-sky-700 rounded-3xl p-8 text-white shadow-lg">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold">Welcome, {user?.name || 'Farmer'}! 👋</h2>
            <p className="opacity-90 mt-2">Book procurement slots and follow your crop procurement progress.</p>
          </div>
          <button onClick={() => refreshBookings(true)} disabled={refreshing} className="inline-flex items-center gap-2 rounded-xl border border-white/40 px-4 py-2 hover:bg-white/10 disabled:opacity-60">
            <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>
        <button onClick={() => setShowBookingModal(true)} className="mt-6 relative z-10 bg-white !text-indigo-800 px-6 py-3 rounded-xl font-bold shadow-md hover:bg-indigo-50 transition-all inline-flex items-center gap-2">
          <Calendar size={20} /> Book a Procurement Slot
        </button>
      </div>

      {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700 flex items-start gap-2"><AlertCircle size={18} className="mt-0.5 shrink-0" />{error}</div>}

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <Summary value={history.length} label="Total bookings" />
        <Summary value={activeHistory.length} label="Active bookings" />
        <Summary value={history.filter(item => item.status === 'completed').length} label="Completed" />
        <Summary value={history.filter(item => item.status === 'cancelled').length} label="Cancelled" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          {activeHistory.length ? activeHistory.map(item => <CurrentBooking key={item._id} booking={item} onCancel={async (id) => { if (!window.confirm('Cancel this booking?')) return; try { await api.post(`/bookings/${id}/cancel`); await refreshBookings(true); } catch (err) { setError(err.response?.data?.error || 'Unable to cancel booking.'); } }} onReschedule={async (id, slotId) => { try { await api.post(`/bookings/${id}/reschedule`, { slotId }); await refreshBookings(true); } catch (err) { setError(err.response?.data?.error || 'Unable to reschedule booking.'); } }} />) : (
            <div className="bg-white p-10 rounded-3xl border-2 border-dashed border-slate-200 text-center text-slate-500">
              <Calendar size={42} className="mx-auto mb-4 text-slate-400" />
              <h3 className="text-xl font-bold text-slate-800">No active bookings</h3>
              <p className="mt-2">Your active bookings will appear here.</p>
              <button onClick={() => setShowBookingModal(true)} className="mt-5 text-primary-700 font-bold hover:underline">Book a procurement slot</button>
            </div>
          )}
        </div>

        <aside className="space-y-6">
          <section className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200">
            <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2"><FileText size={18} className="text-primary-600" /> Current Booking Details</h3>
            {booking ? <BookingDetails booking={booking} /> : <p className="text-sm text-slate-500">Your next confirmed booking will appear here.</p>}
          </section>
          <section className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200">
            <h3 className="font-bold text-slate-800 mb-4">Booking Summary</h3>
            <div className="grid grid-cols-2 gap-3">
              <Summary value={activeHistory.length} label="Active" />
              <Summary value={history.filter(item => item.status === 'completed').length} label="Completed" />
              <Summary value={history.filter(item => item.status === 'cancelled').length} label="Cancelled" />
              <Summary value={history.length} label="Total bookings" />
            </div>
          </section>
        </aside>
      </div>

      <section className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200">
        <div className="flex items-center justify-between mb-4"><h3 className="text-xl font-bold text-slate-800">Procurement updates {unreadNotifications > 0 && <span className="ml-2 rounded-full bg-red-100 text-red-700 px-2 py-0.5 text-xs">{unreadNotifications} new</span>}</h3><span className="text-xs text-slate-500">Your centre activity and booking notifications</span></div>
        {notifications.length === 0 ? <p className="text-sm text-slate-500">Updates from your procurement centre will appear here.</p> : <div className="divide-y">{notifications.map(n => <article key={n._id} className="py-3 flex gap-3"><span className="mt-1 h-2.5 w-2.5 rounded-full bg-primary-500 shrink-0"/><div className="min-w-0"><p className="font-semibold text-slate-800">{n.title}</p><p className="text-sm text-slate-600">{n.message}</p><p className="text-xs text-slate-400 mt-1">{new Date(n.createdAt).toLocaleString()}</p></div></article>)}</div>}
      </section>

      <section id="farmer-booking-history" className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 scroll-mt-24">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h3 className="text-xl font-bold text-slate-800">My Booking History</h3>
          <span className="text-sm text-slate-500">Showing {filteredHistory.length} of {history.length} bookings</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 mb-5">
          <label className="text-sm font-medium text-slate-600">From date
            <input type="date" value={historyFilterDraft.from} onChange={e => setHistoryFilterDraft(v => ({ ...v, from: e.target.value }))} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-800" />
          </label>
          <label className="text-sm font-medium text-slate-600">To date
            <input type="date" min={historyFilterDraft.from || undefined} value={historyFilterDraft.to} onChange={e => setHistoryFilterDraft(v => ({ ...v, to: e.target.value }))} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-800" />
          </label>
          <label className="text-sm font-medium text-slate-600">Procurement centre
            <select value={historyFilterDraft.centre} onChange={e => setHistoryFilterDraft(v => ({ ...v, centre: e.target.value }))} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-800">
              <option value="">All centres</option>
              {historyCentres.map(centre => <option key={centre.id} value={centre.id}>{centre.name}</option>)}
            </select>
          </label>
          <div className="flex items-end gap-2">
            <button type="button" onClick={() => setHistoryFilters(historyFilterDraft)} className="flex-1 rounded-lg bg-indigo-600 px-4 py-2.5 font-semibold text-white hover:bg-indigo-700">Apply Filter</button>
            <button type="button" onClick={() => { const empty = { from: '', to: '', centre: '' }; setHistoryFilterDraft(empty); setHistoryFilters(empty); }} className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 font-semibold text-slate-700 hover:bg-slate-100">Clear</button>
          </div>
        </div>
        {history.length === 0 ? <p className="text-sm text-slate-500 py-4">No bookings have been made yet.</p> : filteredHistory.length === 0 ? <p className="text-sm text-slate-500 py-4">No bookings match the selected filters. Try another date or centre.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead><tr className="border-b text-slate-500"><th className="py-3 pr-4">Date</th><th className="py-3 pr-4">Centre</th><th className="py-3 pr-4">Slot</th><th className="py-3 pr-4">Crop</th><th className="py-3 pr-4">Quantity</th><th className="py-3">Status</th></tr></thead>
              <tbody>{filteredHistory.map(item => <tr key={item._id} className="border-b last:border-0">
                <td className="py-3 pr-4 whitespace-nowrap">{formatDate(item.slot?.date)}</td>
                <td className="py-3 pr-4">{item.centre?.name || '—'}</td>
                <td className="py-3 pr-4 whitespace-nowrap">{item.slot ? `${item.slot.startTime}–${item.slot.endTime}` : '—'}</td>
                <td className="py-3 pr-4">{item.crop}</td>
                <td className="py-3 pr-4">{item.expectedQtyKg} kg</td>
                <td className="py-3"><StatusPill status={item.status} /></td>
              </tr>)}</tbody>
            </table>
          </div>
        )}
      </section>

      {showBookingModal && <BookingModal onClose={() => setShowBookingModal(false)} onBookingSuccess={async () => { setShowBookingModal(false); await refreshBookings(true); }} />}
    </div>
  );
}

function CurrentBooking({ booking, onCancel, onReschedule }) {
  const status = booking.status;
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [availableSlots, setAvailableSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [rescheduleLoading, setRescheduleLoading] = useState(false);
  async function findSlots() {
    if (!rescheduleDate || !booking.centre?._id) return;
    setRescheduleLoading(true);
    try { const { data } = await api.get('/slots', { params: { centre: booking.centre._id, date: rescheduleDate } }); setAvailableSlots((data.slots || []).filter(slot => slot.status === 'open' && Number(slot.booked) < Number(slot.capacity))); setSelectedSlot(''); }
    catch (err) { setAvailableSlots([]); } finally { setRescheduleLoading(false); }
  }
  const token = booking.queueToken;
  const steps = [
    { key: 'booked', title: 'Slot booked', desc: 'Your booking has been confirmed.', done: ACTIVE_STATUSES.includes(status) || ['completed', 'cancelled', 'no_show'].includes(status), current: status === 'booked' },
    { key: 'reported', title: 'Reported at centre', desc: 'The Reporting Officer verifies your arrival and issues a queue token.', done: ['waiting', 'processing', 'completed'].includes(status), current: status === 'waiting' },
    { key: 'processing', title: 'Procurement processing', desc: 'Your crop is being processed at the centre.', done: ['processing', 'completed'].includes(status), current: status === 'processing' },
    { key: 'completed', title: 'Procurement completed', desc: 'The procurement workflow has been marked complete.', done: status === 'completed', current: false },
  ];
  return <div className="space-y-6">
    <section className="bg-white rounded-3xl p-7 shadow-sm border border-slate-200">
      <div className="flex flex-wrap justify-between items-center gap-3 mb-5"><h3 className="text-xl font-bold text-slate-800 flex items-center gap-2"><Activity size={20} className="text-primary-600" /> Procurement Progress</h3><StatusPill status={status} /></div>
      {token && <div className="mb-6 bg-green-600 rounded-2xl p-5 text-white"><div className="flex items-center gap-2 text-green-100 text-sm"><Ticket size={17}/> Queue token issued after reporting</div><div className="text-4xl font-black mt-2">{token.tokenNumber}</div><p className="text-sm text-green-100 mt-1">Queue position: {token.queuePosition} · {token.status}</p></div>}
      <div className="space-y-6">{steps.map((step, index) => <div key={step.key} className="flex gap-4"><div className={`w-8 h-8 shrink-0 rounded-full flex items-center justify-center ${step.done ? 'bg-green-500 text-white' : step.current ? 'bg-primary-600 text-white' : 'bg-slate-100 text-slate-400'}`}>{step.done ? <CheckCircle size={17}/> : index + 1}</div><div><p className={`font-bold ${step.done || step.current ? 'text-slate-800' : 'text-slate-400'}`}>{step.title}</p><p className="text-sm text-slate-500">{step.desc}</p></div></div>)}</div>
      {status === 'booked' && <><p className="mt-6 rounded-xl bg-blue-50 p-3 text-sm text-blue-800">Please arrive at the selected centre on your booked date and time. Your queue token will be issued only after physical reporting.</p><button onClick={() => onCancel?.(booking._id)} className="mt-3 rounded-xl border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50">Cancel booking</button></>}
      {status === 'no_show' && <><button onClick={() => onCancel?.(booking._id)} className="mt-4 rounded-xl border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50">Cancel missed booking</button><div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-4"><p className="font-bold text-amber-900">Your scheduled slot was missed</p><p className="text-sm text-amber-800 mt-1">Choose another available date and slot at the same procurement centre to reschedule this booking.</p><div className="mt-3 flex flex-wrap items-end gap-2"><label className="text-xs font-semibold text-slate-600">New date<input type="date" min={new Date().toLocaleDateString('en-CA')} value={rescheduleDate} onChange={e => setRescheduleDate(e.target.value)} className="block mt-1 rounded-lg border p-2"/></label><button onClick={findSlots} disabled={!rescheduleDate || rescheduleLoading} className="px-3 py-2 rounded-lg bg-amber-700 text-white text-sm font-bold">{rescheduleLoading ? 'Checking…' : 'Find slots'}</button></div>{availableSlots.length > 0 && <div className="mt-3 flex flex-wrap gap-2"><select value={selectedSlot} onChange={e => setSelectedSlot(e.target.value)} className="rounded-lg border p-2 text-sm"><option value="">Select available slot</option>{availableSlots.map(slot => <option key={slot._id} value={slot._id}>{slot.startTime} – {slot.endTime} ({slot.capacity - slot.booked} places left)</option>)}</select><button onClick={() => selectedSlot && onReschedule?.(booking._id, selectedSlot)} disabled={!selectedSlot} className="px-3 py-2 rounded-lg bg-emerald-700 text-white text-sm font-bold disabled:opacity-50">Confirm reschedule</button></div>}{rescheduleDate && !rescheduleLoading && availableSlots.length === 0 && <p className="text-xs text-amber-800 mt-2">No available slots found for this date. Try another date.</p>}</div></>}
      {status === 'cancelled' && <p className="mt-6 rounded-xl bg-red-50 p-3 text-sm text-red-700">This booking has been cancelled.</p>}
    </section>
  </div>;
}

function BookingDetails({ booking }) {
  const slot = booking.slot || {};
  return <div className="space-y-4">
    <DetailRow label="Centre" value={booking.centre?.name} icon={<MapPin size={14}/>} />
    <DetailRow label="Date" value={formatDate(slot.date)} icon={<Calendar size={14}/>} />
    <DetailRow label="Slot" value={slot.startTime && slot.endTime ? `${slot.startTime} – ${slot.endTime}` : '—'} icon={<Clock size={14}/>} />
    <DetailRow label="Crop" value={booking.crop} icon={<Package size={14}/>} />
    <DetailRow label="Expected quantity" value={`${booking.expectedQtyKg ?? '—'} kg`} icon={<Scale size={14}/>} />
    <DetailRow label="Estimated wait" value={booking.predictedWaitMin ? `${booking.predictedWaitMin} min` : 'Not available'} icon={<Clock size={14}/>} />
    {booking.queueToken && <DetailRow label="Queue token" value={booking.queueToken.tokenNumber} icon={<Ticket size={14}/>} />}
  </div>;
}

function DetailRow({ label, value, icon }) {
  return <div className="flex justify-between items-center gap-3 text-sm"><span className="text-slate-500 flex items-center gap-2">{icon}{label}</span><span className="font-bold text-slate-800 text-right">{value || 'N/A'}</span></div>;
}
function Summary({ value, label }) {
  return <div className="rounded-xl bg-slate-50 p-3"><p className="text-2xl font-black text-slate-800">{value}</p><p className="text-xs text-slate-500">{label}</p></div>;
}
function StatusPill({ status }) {
  const styles = { booked: 'bg-blue-100 text-blue-800', waiting: 'bg-amber-100 text-amber-800', processing: 'bg-purple-100 text-purple-800', completed: 'bg-green-100 text-green-800', cancelled: 'bg-red-100 text-red-800', no_show: 'bg-slate-100 text-slate-700' };
  return <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${styles[status] || 'bg-slate-100 text-slate-700'}`}>{statusLabel(status)}</span>;
}

function BookingModal({ onClose, onBookingSuccess }) {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [centres, setCentres] = useState([]);
  const [slots, setSlots] = useState([]);
  const [error, setError] = useState('');
  const [centresLoading, setCentresLoading] = useState(true);
  const [formData, setFormData] = useState({ centreId: '', date: '', slotId: '', crop: '', expectedQtyKg: '' });
  const selectedCentre = centres.find(centre => centre._id === formData.centreId);
  const crops = [...new Set((selectedCentre?.cropsAccepted || []).flatMap(value => String(value).split(',')).map(value => value.trim()).filter(Boolean))];

  useEffect(() => {
    let cancelled = false;
    api.get('/centres')
      .then(({ data }) => { if (!cancelled) setCentres(Array.isArray(data.centres) ? data.centres : []); })
      .catch(err => { if (!cancelled) setError(err.response?.data?.error || 'Unable to load active procurement centres.'); })
      .finally(() => { if (!cancelled) setCentresLoading(false); });
    return () => { cancelled = true; };
  }, []);

  function updateField(field, value) {
    setFormData(previous => ({ ...previous, [field]: value }));
  }

  async function loadSlots() {
    if (!formData.centreId || !formData.date) { setError('Please select a procurement centre and date.'); return; }
    setLoading(true); setError(''); setSlots([]); updateField('slotId', '');
    try {
      const { data } = await api.get('/slots', { params: { centre: formData.centreId, date: formData.date } });
      const available = (data.slots || []).filter(slot => slot.status === 'open' && Number(slot.booked) < Number(slot.capacity));
      setSlots(available);
      setStep(2);
    } catch (err) {
      setError(err.response?.data?.error || 'Unable to fetch slots for this centre and date.');
    } finally { setLoading(false); }
  }

  async function confirmBooking() {
    const quantity = Number(formData.expectedQtyKg);
    if (!formData.slotId || !formData.crop.trim() || !Number.isFinite(quantity) || quantity <= 0) {
      setError('Select a slot and crop, and enter a quantity greater than zero kg.'); return;
    }
    setLoading(true); setError('');
    try {
      await api.post('/bookings', { slotId: formData.slotId, crop: formData.crop.trim(), expectedQtyKg: quantity });
      await onBookingSuccess();
    } catch (err) {
      setError(err.response?.data?.error || 'Booking failed. Please try again.');
      // Refresh availability after a conflict, e.g. another farmer took the final place.
      if (err.response?.status === 409) {
        const { data } = await api.get('/slots', { params: { centre: formData.centreId, date: formData.date } }).catch(() => ({ data: { slots: [] } }));
        setSlots((data.slots || []).filter(slot => slot.status === 'open' && Number(slot.booked) < Number(slot.capacity)));
      }
    } finally { setLoading(false); }
  }

  return <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50" role="dialog" aria-modal="true" aria-labelledby="booking-modal-title">
    <div className="bg-white rounded-3xl max-w-xl w-full shadow-2xl max-h-[92vh] flex flex-col overflow-hidden">
      <div className="flex justify-between items-center p-6 sm:px-8 border-b shrink-0"><div><h3 id="booking-modal-title" className="text-2xl font-bold text-slate-800">Schedule Procurement</h3><p className="text-sm text-slate-500 mt-1">Step {step} of 2</p></div><button onClick={onClose} aria-label="Close booking dialog" className="text-slate-400 hover:text-slate-700 p-2"><X/></button></div>
      <div className="p-6 sm:px-8 overflow-y-auto min-h-0 flex-1">
      {error && <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      {step === 1 && <div className="space-y-4">
        <div><label className="block text-sm font-bold text-slate-600 mb-1">Procurement centre</label><select className="w-full p-3 border rounded-xl" value={formData.centreId} disabled={centresLoading} onChange={e => { updateField('centreId', e.target.value); updateField('crop', ''); }}><option value="">{centresLoading ? 'Loading centres…' : 'Select a centre'}</option>{centres.map(centre => <option key={centre._id} value={centre._id}>{centre.name}{centre.district ? ` (${centre.district})` : ''}</option>)}</select>{!centresLoading && centres.length === 0 && <p className="text-xs text-amber-700 mt-1">No active procurement centres are currently available.</p>}</div>
        <div><label className="block text-sm font-bold text-slate-600 mb-1">Procurement date</label><input type="date" min={localDateString()} value={formData.date} className="w-full p-3 border rounded-xl" onChange={e => { updateField('date', e.target.value); updateField('slotId', ''); }} /></div>
        
      </div>}
      {step === 2 && <div className="space-y-4">
        <div className="flex justify-between items-center"><p className="text-sm text-slate-600">Available times for {formatDate(formData.date)}</p><button className="text-sm text-primary-700 font-semibold" onClick={loadSlots} disabled={loading}>Refresh slots</button></div>
        {slots.length ? <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-52 overflow-y-auto p-1">{slots.map(slot => <button type="button" key={slot._id} onClick={() => updateField('slotId', slot._id)} className={`p-3 border rounded-xl text-left transition ${formData.slotId === slot._id ? 'bg-primary-600 text-white border-primary-600' : 'bg-white hover:bg-primary-50'}`}><span className="block font-bold">{slot.startTime} – {slot.endTime}</span><span className={`text-xs ${formData.slotId === slot._id ? 'text-white/80' : 'text-slate-500'}`}>{Math.max(0, slot.capacity - slot.booked)} spaces remaining</span></button>)}</div> : <p className="rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500">No available slots for this centre and date. Choose another date or centre.</p>}
        <div><label className="block text-sm font-bold text-slate-600 mb-1">Crop</label>{crops.length ? <select className="w-full p-3 border rounded-xl" value={formData.crop} onChange={e => updateField('crop', e.target.value)}><option value="">Select crop</option>{crops.map(crop => <option key={crop} value={crop}>{crop}</option>)}</select> : <input className="w-full p-3 border rounded-xl" value={formData.crop} onChange={e => updateField('crop', e.target.value)} placeholder="Enter crop name" />}</div>
        <div><label className="block text-sm font-bold text-slate-600 mb-1">Expected quantity (kg)</label><input type="number" min="0.01" step="0.01" value={formData.expectedQtyKg} onChange={e => updateField('expectedQtyKg', e.target.value)} className="w-full p-3 border rounded-xl" placeholder="e.g. 250" /></div>
        
      </div>}
      </div>
      <div className="shrink-0 flex gap-3 bg-white border-t p-5 sm:px-8 shadow-[0_-8px_18px_rgba(15,23,42,0.06)]">
        {step === 1 ? <button onClick={loadSlots} disabled={loading || centresLoading || centres.length === 0 || !formData.centreId || !formData.date} className="w-full bg-indigo-600 text-white py-3 rounded-xl font-bold disabled:opacity-50 flex items-center justify-center gap-2">{loading ? <Loader2 className="animate-spin" size={20}/> : 'View Available Slots'}</button> : <><button onClick={() => { setStep(1); setError(''); }} className="flex-1 py-3 border rounded-xl font-bold" disabled={loading}>Back</button><button onClick={confirmBooking} disabled={loading || !slots.length || !formData.slotId || !formData.crop.trim() || !(Number(formData.expectedQtyKg) > 0)} className="flex-1 bg-indigo-600 text-white py-3 rounded-xl font-bold disabled:opacity-50 flex items-center justify-center gap-2">{loading ? <Loader2 className="animate-spin" size={20}/> : 'Confirm Booking'}</button></>}
      </div>
    </div>
  </div>;
}

