import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/api';
import { Calendar, Clock, MapPin, Ticket, Wheat, ChevronRight, Loader2, Search, LayoutDashboard, CalendarDays, AlertCircle, CheckCircle, Package } from 'lucide-react';
import io from 'socket.io-client';

const socket = io('http://localhost:5000');

export default function FarmerDash() {
  const { user } = useAuth();
  const [centres, setCentres] = useState([]);
  const [selectedCentre, setSelectedCentre] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [slots, setSlots] = useState([]);
  const [myBookings, setMyBookings] = useState([]);
  const [bookingForm, setBookingForm] = useState({ crop: 'Wheat', expectedQtyKg: 1000 });
  const [loading, setLoading] = useState(false);
  const [activeBooking, setActiveBooking] = useState(null);
  const [liveToken, setLiveToken] = useState(null);

  useEffect(() => {
    fetchCentres();
    fetchMyBookings();
  }, []);

  useEffect(() => {
    if (selectedCentre) {
      fetchSlots();
    }
  }, [selectedCentre, date]);

  useEffect(() => {
    if (activeBooking) {
      socket.emit('subscribe:booking', activeBooking._id);
      socket.on('booking:update', () => fetchMyBookings());
    }
    return () => socket.off('booking:update');
  }, [activeBooking]);

  async function fetchCentres() {
    try {
      const { data } = await api.get('/centres');
      setCentres(data.centres);
    } catch (e) {
      console.error('Failed to fetch centres');
    }
  }

  async function fetchSlots() {
    try {
      const { data } = await api.get(`/slots?centre=${selectedCentre}&date=${date}`);
      setSlots(data.slots);
    } catch (e) {
      console.error('Failed to fetch slots');
    }
  }

  async function fetchMyBookings() {
    try {
      const { data } = await api.get('/bookings/mine');
      setMyBookings(data.bookings);
    } catch (e) {
      console.error('Failed to fetch bookings');
    }
  }

  async function handleBookSlot(slotId) {
    setLoading(true);
    try {
      const { data } = await api.post('/bookings', {
        slotId,
        crop: bookingForm.crop,
        expectedQtyKg: bookingForm.expectedQtyKg,
      });
      setMyBookings([data.booking, ...myBookings]);
      fetchSlots();
      alert('Booking successful! Please report physically at the centre to receive your queue token.');
    } catch (e) {
      alert(e.response?.data?.error || 'Booking failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Left Column: Booking */}
      <div className="lg:col-span-2 space-y-8">
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
          <div className="flex items-center gap-3 mb-8">
            <div className="p-2 bg-primary-100 text-primary-600 rounded-lg">
              <CalendarDays size={24} />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-slate-800">Book Procurement Slot</h2>
              <p className="text-sm text-slate-500">Select your centre and preferred time slot</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-400 uppercase">Collection Centre</label>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <select
                  value={selectedCentre} onChange={e => setSelectedCentre(e.target.value)}
                  className="w-full pl-10 p-2.5 border rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-sm bg-white"
                >
                  <option value="">Select Centre</option>
                  {centres.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                </select>
              </div>
            </div>
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-400 uppercase">Preferred Date</label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <input
                  type="date" value={date} onChange={e => setDate(e.target.value)}
                  className="w-full pl-10 p-2.5 border rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-sm"
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-400 uppercase">Crop Type</label>
              <div className="relative">
                <Wheat className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <select
                  value={bookingForm.crop} onChange={e => setBookingForm({...bookingForm, crop: e.target.value})}
                  className="w-full pl-10 p-2.5 border rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-sm bg-white"
                >
                  <option value="Wheat">Wheat</option>
                  <option value="Paddy">Paddy</option>
                  <option value="Maize">Maize</option>
                  <option value="Soybean">Soybean</option>
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-400 uppercase">Expected Quantity (Kg)</label>
              <div className="relative">
                <Package size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="number" value={bookingForm.expectedQtyKg} onChange={e => setBookingForm({...bookingForm, expectedQtyKg: e.target.value})}
                  className="w-full pl-10 p-2.5 border rounded-xl outline-none focus:ring-2 focus:ring-primary-500 text-sm"
                />
              </div>
            </div>
            <div className="flex items-end">
              <p className="text-xs text-slate-400 italic bg-slate-50 p-3 rounded-lg border border-slate-100 w-full">
                Slots are dynamically assigned based on crop volume and centre capacity.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-700">Available Time Slots</h3>
              <span className="text-[10px] font-bold text-primary-600 bg-primary-50 px-2 py-1 rounded-full uppercase">Real-time Availability</span>
            </div>
            {slots.length === 0 && (
              <div className="text-center py-12 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                <Clock size={40} className="mx-auto text-slate-300 mb-3" />
                <p className="text-slate-500 font-medium">No slots available for this date/centre.</p>
              </div>
            )}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {slots.map(s => (
                <button
                  key={s._id}
                  onClick={() => handleBookSlot(s._id)}
                  disabled={s.status === 'full' || loading}
                  className={`p-4 text-center rounded-xl border-2 transition-all ${
                    s.status === 'full'
                      ? 'bg-slate-50 text-slate-400 cursor-not-allowed border-slate-100'
                      : 'bg-white hover:border-primary-500 hover:bg-primary-50 text-slate-700 border-slate-100 shadow-sm'
                  }`}
                >
                  <div className="text-sm font-black">{s.startTime} - {s.endTime}</div>
                  <div className="text-[10px] font-bold uppercase mt-1">{s.booked}/{s.capacity} Filled</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Right Column: My Bookings & Queue */}
      <div className="space-y-8">
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
          <div className="flex items-center gap-3 mb-8">
            <div className="p-2 bg-amber-100 text-amber-600 rounded-lg">
              <Ticket size={24} />
            </div>
            <h2 className="text-2xl font-bold text-slate-800">My Bookings</h2>
          </div>
          <div className="space-y-4">
            {myBookings.length === 0 && (
              <div className="text-center py-12">
                <div className="p-4 bg-slate-50 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center text-slate-300">
                  <Ticket size={32} />
                </div>
                <p className="text-slate-400 font-medium">You haven't booked any slots yet.</p>
              </div>
            )}
            {myBookings.map(b => (
              <div
                key={b._id}
                onClick={() => setActiveBooking(b)}
                className={`p-5 rounded-2xl border-2 cursor-pointer transition-all ${
                  activeBooking?._id === b._id ? 'border-primary-500 bg-primary-50 shadow-md' : 'border-slate-100 hover:border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="flex justify-between items-start mb-3">
                  <span className="text-xs font-black text-primary-600 bg-primary-100 px-2 py-1 rounded-md">
                    {b.token ? b.token : 'Awaiting Reporting'}
                  </span>
                  <span className={`text-[10px] font-bold uppercase px-2 py-1 rounded-full ${
                    b.status === 'waiting' ? 'bg-amber-100 text-amber-600' :
                    b.status === 'processing' ? 'bg-green-100 text-green-600' :
                    'bg-slate-100 text-slate-600'
                  }`}>
                    {b.status}
                  </span>
                </div>
                <div className="text-sm font-bold text-slate-800 mb-1">{b.centre?.name}</div>
                <div className="text-xs text-slate-500 flex items-center gap-1">
                  <Calendar size={12} /> {b.slot?.date} | <Clock size={12} /> {b.slot?.startTime}
                </div>
              </div>
            ))}
          </div>
        </div>

        {activeBooking && (
          <div className="bg-white p-8 rounded-2xl shadow-xl border-t-4 border-primary-500 animate-in fade-in slide-in-from-bottom-4">
            <div className="flex justify-between items-center mb-8">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                <h3 className="font-bold text-slate-800">Live Status Tracker</h3>
              </div>
              <div className="bg-red-100 text-red-600 text-[10px] font-black px-2 py-1 rounded-full uppercase tracking-widest">Live</div>
            </div>

            {/* Status Stepper */}
            <div className="flex justify-between items-start mb-10 relative">
              <div className="absolute top-4 left-0 w-full h-0.5 bg-slate-100 -z-0"></div>
              {[
                { label: 'Reported', status: 'waiting' },
                { label: 'Weighing', status: 'weighing' },
                { label: 'Grading', status: 'grade_checking' },
                { label: 'Paid', status: 'paid' }
              ].map((step, idx) => (
                <div key={idx} className="relative z-10 flex flex-col items-center gap-2">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                    activeBooking.status === step.status ? 'bg-primary-600 text-white ring-4 ring-primary-100' : 'bg-white border-2 border-slate-200 text-slate-400'
                  }`}>
                    {idx + 1}
                  </div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase">{step.label}</span>
                </div>
              ))}
            </div>

            <div className="text-center py-10 bg-slate-50 rounded-2xl border border-slate-100 mb-8">
              <div className="text-7xl font-black text-slate-800 mb-2 leading-none">
                {activeBooking.position || '—'}
              </div>
              <div className="text-slate-500 text-xs uppercase tracking-widest font-bold">Your Current Position</div>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-8">
              <div className="p-4 bg-white rounded-xl border border-slate-100 text-center shadow-sm">
                <div className="text-xs text-slate-400 mb-1 font-bold uppercase">Est. Wait</div>
                <div className="text-xl font-black text-slate-800">{activeBooking.predictedWaitMin} <span className="text-sm font-normal text-slate-500">min</span></div>
              </div>
              <div className="p-4 bg-white rounded-xl border border-slate-100 text-center shadow-sm">
                <div className="text-xs text-slate-400 mb-1 font-bold uppercase">Token</div>
                <div className="text-xl font-black text-primary-600">{activeBooking.token || 'Not Issued'}</div>
              </div>
            </div>

            <div className="bg-amber-50 p-4 rounded-xl border border-amber-100 flex gap-3">
              <AlertCircle className="text-amber-600 shrink-0" size={20} />
              <p className="text-xs text-amber-700 font-medium">
                {activeBooking.status === 'waiting'
                  ? "Please report physically at the centre to receive your queue token."
                  : "Your procurement is in progress. Please wait for your turn."}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
