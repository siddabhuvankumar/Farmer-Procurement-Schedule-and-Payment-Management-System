import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/api';
import {
  Calendar, MapPin, Clock, CheckCircle,
  ChevronRight, FileText, Loader2, AlertCircle,
  Trophy, Activity, CreditCard, Package, Scale
} from 'lucide-react';
import io from 'socket.io-client';

const socket = io(import.meta.env.VITE_API_URL);

export default function FarmerDash() {
  const { user } = useAuth();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showBookingModal, setShowBookingModal] = useState(false);

  useEffect(() => {
    fetchCurrentBooking();

    if (booking?.status === 'REPORTED' || booking?.status === 'WAITING') {
      socket.emit('subscribe:token', booking.tokenId);
      socket.on('token:update', (updatedBooking) => {
        setBooking(updatedBooking);
      });
    }
    return () => socket.off('token:update');
  }, [booking]);

  async function fetchCurrentBooking() {
    setLoading(true);
    try {
      const { data } = await api.get('/bookings/my-current');
      setBooking(data.booking);
    } catch (e) {
      console.error("No active booking found");
    } finally {
      setLoading(false);
    }
  }

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <Loader2 className="animate-spin text-primary-600" size={40} />
    </div>
  );

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <div className="bg-gradient-to-r from-primary-600 to-primary-700 rounded-3xl p-8 text-white shadow-lg">
        <h2 className="text-3xl font-bold">Welcome, {user.name}! 👋</h2>
        <p className="opacity-90 mt-2">Manage your crop procurement and track your queue in real-time.</p>

        {!booking ? (
          <button
            onClick={() => setShowBookingModal(true)}
            className="mt-6 bg-white text-primary-600 px-6 py-3 rounded-xl font-bold hover:bg-primary-50 transition-all flex items-center gap-2"
          >
            <Calendar size={20} /> Book a Procurement Slot
          </button>
        ) : (
          <div className="mt-6 bg-white/20 backdrop-blur-md p-4 rounded-2xl border border-white/30 inline-block">
            <p className="text-sm font-medium opacity-90">Current Status</p>
            <p className="text-xl font-black uppercase">{booking.status}</p>
          </div>
        )}
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* Left Column: Status & Tracking */}
        <div className="lg:col-span-2 space-y-6">
          {!booking ? (
            <div className="bg-white p-12 rounded-3xl border-2 border-dashed border-slate-200 flex flex-col items-center text-center text-slate-500">
              <div className="bg-slate-100 p-4 rounded-full mb-4">
                <Calendar size={40} />
              </div>
              <h3 className="text-xl font-bold text-slate-800">No Active Booking</h3>
              <p className="max-w-xs mx-auto mt-2">You haven't scheduled a procurement slot yet. Please book a slot to get started.</p>
              <button
                onClick={() => setShowBookingModal(true)}
                className="mt-6 text-primary-600 font-bold hover:underline"
              >
                Book your first slot now →
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* LIVE TOKEN CARD - Only show if reported */}
              {(booking.status === 'WAITING' || booking.status === 'PROCESSING') && (
                <div className="bg-green-600 rounded-3xl p-8 text-white shadow-xl relative overflow-hidden">
                  <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-6">
                    <div className="text-center md:text-left">
                      <p className="text-green-100 font-medium uppercase tracking-wider text-sm">Your Live Queue Token</p>
                      <h3 className="text-6xl font-black mt-2">{booking.tokenNumber}</h3>
                    </div>
                    <div className="bg-white/20 backdrop-blur-md p-6 rounded-2xl border border-white/30 text-center min-w-[200px]">
                      <p className="text-green-100 text-sm font-medium">Estimated Wait</p>
                      <p className="text-3xl font-black">{booking.estimatedWait || '--'} Mins</p>
                    </div>
                  </div>
                  <div className="absolute -right-10 -bottom-10 opacity-10">
                    <Clock size={200} />
                  </div>
                </div>
              )}

              {/* Timeline Stepper */}
              <div className="bg-white rounded-3xl p-8 shadow-sm border border-slate-200">
                <h3 className="text-xl font-bold text-slate-800 mb-8 flex items-center gap-2">
                  <Activity size={20} className="text-primary-600" /> Procurement Timeline
                </h3>
                <div className="space-y-8 relative">
                  <div className="absolute left-4 top-2 bottom-2 w-0.5 bg-slate-100"></div>

                  <TimelineItem
                    title="Slot Booked"
                    desc="Booking confirmed and acknowledgement generated"
                    status={booking.status !== 'BOOKED' ? 'completed' : 'current'}
                  />
                  <TimelineItem
                    title="Reported at Centre"
                    desc="Physical verification completed and token issued"
                    status={['WAITING', 'PROCESSING', 'COMPLETED'].includes(booking.status) ? 'completed' : (booking.status === 'BOOKED' ? 'pending' : 'completed')}
                  />
                  <TimelineItem
                    title="Weighing"
                    desc="Actual crop weight recorded by Weighing Officer"
                    status={['PROCESSING', 'COMPLETED'].includes(booking.status) ? 'completed' : 'pending'}
                  />
                  <TimelineItem
                    title="Quality Grading"
                    desc="Grade and moisture checked by Quality Officer"
                    status={booking.status === 'COMPLETED' ? 'completed' : 'pending'}
                  />
                  <TimelineItem
                    title="Payment"
                    desc="Procurement amount processed and paid"
                    status={booking.paymentStatus === 'PAID' ? 'completed' : 'pending'}
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Booking Details / History */}
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200">
            <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
              <FileText size={18} className="text-primary-600" /> Booking Details
            </h3>
            {booking ? (
              <div className="space-y-4">
                <DetailRow label="Centre" value={booking.centre?.name} icon={<MapPin size={14}/>} />
                <DetailRow label="Date" value={new Date(booking.date).toLocaleDateString()} icon={<Calendar size={14}/>} />
                <DetailRow label="Slot" value={`${booking.startTime} - ${booking.endTime}`} icon={<Clock size={14}/>} />
                <DetailRow label="Crop" value={booking.crop} icon={<Package size={14}/>} />
                <DetailRow label="Expected Qty" value={`${booking.expectedQuantity} ${booking.quantityUnit}`} icon={<Scale size={14}/>} />
                <div className="pt-4 mt-4 border-t border-slate-100">
                  <p className="text-xs font-bold text-slate-400 uppercase mb-1">Acknowledgement No.</p>
                  <p className="font-mono text-sm font-bold text-slate-700">{booking.acknowledgementNo}</p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-500 text-center py-4">No active booking details available.</p>
            )}
          </div>
        </div>
      </div>

      {/* Booking Modal */}
      {showBookingModal && (
        <BookingModal onClose={() => setShowBookingModal(false)} onBookingSuccess={() => {
          setShowBookingModal(false);
          fetchCurrentBooking();
        }} />
      )}
    </div>
  );
}

// Helper Components
function TimelineItem({ title, desc, status }) {
  const statusColors = {
    completed: 'bg-green-500 text-white',
    current: 'bg-primary-600 text-white ring-4 ring-primary-100',
    pending: 'bg-slate-200 text-slate-400'
  };

  return (
    <div className="relative pl-12 flex gap-4">
      <div className={`absolute left-0 w-8 h-8 rounded-full flex items-center justify-center z-10 transition-all ${statusColors[status]}`}>
        {status === 'completed' ? <CheckCircle size={16} /> : <div className="w-2 h-2 rounded-full bg-current" />}
      </div>
      <div>
        <p className={`font-bold ${status === 'pending' ? 'text-slate-400' : 'text-slate-800'}`}>{title}</p>
        <p className="text-sm text-slate-500">{desc}</p>
      </div>
    </div>
  );
}

function DetailRow({ label, value, icon }) {
  return (
    <div className="flex justify-between items-center text-sm">
      <span className="text-slate-500 flex items-center gap-2">
        {icon} {label}
      </span>
      <span className="font-bold text-slate-800">{value || 'N/A'}</span>
    </div>
  );
}

// Booking Modal with actual API integration
function BookingModal({ onClose, onBookingSuccess }) {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [centres, setCentres] = useState([]);
  const [slots, setSlots] = useState([]);
  const [formData, setFormData] = useState({ centreId: '', date: '', slotId: '', crop: '', expectedQuantity: '', quantityUnit: 'Kg' });

  useEffect(() => {
    async function fetchCentres() {
      try {
        const { data } = await api.get('/centres');
        setCentres(data.centres || []);
      } catch (e) {
        console.error("Failed to fetch centres", e);
      }
    }
    fetchCentres();
  }, []);

  async function fetchSlots() {
    setLoading(true);
    try {
      const { data } = await api.get(`/bookings/slots?centreId=${formData.centreId}&date=${formData.date}`);
      setSlots(data.slots || []);
    } catch (e) {
      alert("Error fetching available slots");
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirmBooking() {
    setLoading(true);
    try {
      await api.post('/bookings', formData);
      onBookingSuccess();
    } catch (e) {
      alert(e.response?.data?.error || "Booking failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-3xl p-8 max-w-lg w-full shadow-2xl">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-2xl font-bold text-slate-800">Schedule Procurement</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">✕</button>
        </div>

        {step === 1 && (
          <div className="space-y-4">
             <div className="space-y-1">
               <label className="text-sm font-bold text-slate-600">Select Centre</label>
               <select
                 className="w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
                 value={formData.centreId}
                 onChange={e => setFormData({...formData, centreId: e.target.value})}
               >
                 <option value="">Select a Centre</option>
                 {centres.map(c => (
                   <option key={c._id} value={c._id}>{c.name} ({c.district})</option>
                 ))}
               </select>
             </div>
             <div className="space-y-1">
               <label className="text-sm font-bold text-slate-600">Date</label>
               <input
                 type="date"
                 min={new Date().toISOString().split('T')[0]}
                 className="w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
                 onChange={e => setFormData({...formData, date: e.target.value})}
               />
             </div>
             <button
               onClick={async () => {
                 if (!formData.centreId || !formData.date) {
                   alert("Please select both centre and date");
                   return;
                 }
                 await fetchSlots();
                 setStep(2);
               }}
               disabled={loading}
               className="w-full bg-primary-600 text-white py-3 rounded-xl font-bold disabled:opacity-50 flex items-center justify-center gap-2"
             >
               {loading ? <Loader2 className="animate-spin" size={20} /> : 'View Available Slots'}
             </button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
             <div className="space-y-1">
               <label className="text-sm font-bold text-slate-600">Available Slots</label>
               <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto p-2 border rounded-xl bg-slate-50">
                 {slots.length > 0 ? (
                   slots.map(slot => (
                     <div
                       key={slot._id}
                       className={`p-2 border rounded-lg text-center cursor-pointer transition-all ${formData.slotId === slot._id ? 'bg-primary-600 text-white border-primary-600' : 'bg-white hover:bg-primary-50 text-slate-700'}`}
                       onClick={() => setFormData({...formData, slotId: slot._id})}
                     >
                       {slot.startTime} - {slot.endTime}
                     </div>
                   ))
                 ) : (
                   <p className="col-span-2 text-center text-slate-500 py-4 text-sm">No slots available for this date</p>
                 )}
               </div>
             </div>
             <div className="space-y-1">
               <label className="text-sm font-bold text-slate-600">Crop</label>
               <input
                 type="text"
                 placeholder="e.g. Paddy"
                 className="w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
                 onChange={e => setFormData({...formData, crop: e.target.value})}
               />
             </div>
             <div className="space-y-1">
               <label className="text-sm font-bold text-slate-600">Expected Quantity (Kg)</label>
               <input
                 type="number"
                 className="w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-primary-500"
                 onChange={e => setFormData({...formData, expectedQuantity: e.target.value})}
               />
             </div>
             <div className="flex gap-3">
               <button onClick={() => setStep(1)} className="flex-1 py-3 border rounded-xl font-bold hover:bg-slate-50 transition-all">Back</button>
               <button
                 onClick={handleConfirmBooking}
                 disabled={loading || !formData.slotId || !formData.crop || !formData.expectedQuantity}
                 className="flex-1 bg-primary-600 text-white py-3 rounded-xl font-bold disabled:opacity-50 flex items-center justify-center gap-2"
               >
                 {loading ? <Loader2 className="animate-spin" size={20} /> : 'Confirm Booking'}
               </button>
             </div>
          </div>
        )}
      </div>
    </div>
  );
}
