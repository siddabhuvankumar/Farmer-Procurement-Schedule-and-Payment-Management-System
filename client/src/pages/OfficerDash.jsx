import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/api';
import {
  CheckCircle, Users, Clock, Search, ArrowRight, Package,
  UserCheck, Scale, Award, CreditCard, AlertCircle
} from 'lucide-react';
import io from 'socket.io-client';
import ProcurementOfficerPanel from './ProcurementOfficerPanel';
import ReportingOfficerPanel from './ReportingOfficerPanel';
import WeighingOfficerPanel from './WeighingOfficerPanel';
import GradeOfficerPanel from './GradeOfficerPanel';
import PaymentOfficerPanel from './PaymentOfficerPanel';

// Replace with your actual backend URL
const socket = io('http://localhost:5000');

export default function OfficerDash() {
  const { user } = useAuth();
  const [queue, setQueue] = useState([]);
  const [stats, setStats] = useState({ total: 0, waiting: 0, processing: 0, completed: 0 });
  const [loading, setLoading] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (['procurement_officer', 'reporting_officer', 'weighing_officer', 'grade_officer', 'payment_officer'].includes(user?.role)) return;
    fetchQueue();
    fetchStats();
    if (user?.centre) {
      socket.emit('subscribe:centre', user.centre);
      socket.on('queue:update', () => {
        fetchQueue();
        fetchStats();
      });
    }
    return () => socket.off('queue:update');
  }, [user]);

  async function fetchQueue() {
    try {
      const { data } = await api.get(`/queue/centre/${user.centre}`);
      setQueue(data.queue);
    } catch (e) { console.error('Failed to fetch queue'); }
  }

  async function fetchStats() {
    try {
      const { data } = await api.get(`/analytics/centre/${user.centre}`);
      setStats(data.summary || { total: 0, waiting: 0, processing: 0, completed: 0 });
    } catch (e) { console.error('Failed to fetch stats'); }
  }

  // --- WORKFLOW LOGIC: Filtering queue based on role ---
  const getMyWorklist = () => {
    return queue.filter(item => {
      switch (user.role) {
        case 'reporting_officer':
          // Reporting officers see everyone who is "BOOKED" but not yet "REPORTED"
          // Note: In a real app, you might have a separate API for /bookings/pending
          return item.status === 'BOOKED' || item.status === 'WAITING';
        case 'weighing_officer':
          // Weighing officer only sees those who are "REPORTED" or "WAITING"
          return item.status === 'WAITING' || item.status === 'WEIGHING';
        case 'grade_officer':
          // Grade officer only sees those who are "WEIGHING_COMPLETED"
          return item.status === 'WEIGHING_COMPLETED' || item.status === 'GRADE_CHECKING';
        case 'payment_officer':
          // Payment officer only sees those who are "GRADE_COMPLETED"
          return item.status === 'GRADE_COMPLETED' || item.status === 'PAYMENT_PENDING';
        default:
          return true;
      }
    });
  };

  const myWorklist = getMyWorklist().filter(b =>
    (b.farmer?.name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (b.tokenNumber?.toLowerCase() || '').includes(searchTerm.toLowerCase())
  );

  // --- ROLE SPECIFIC ACTIONS ---
  async function handleReportFarmer(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    setLoading(true);
    try {
      await api.post('/reporting/report', { bookingId: formData.get('bookingId') });
      setSelectedBooking(null);
      fetchQueue(); fetchStats();
    } catch (e) { alert(e.response?.data?.error || 'Error reporting farmer'); }
    finally { setLoading(false); }
  }

  async function handleWeighFarmer(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    setLoading(true);
    try {
      await api.post('/weighing/weigh', {
        tokenId: selectedBooking._id,
        actualWeight: Number(formData.get('weight'))
      });
      setSelectedBooking(null);
      fetchQueue(); fetchStats();
    } catch (e) { alert(e.response?.data?.error || 'Error recording weight'); }
    finally { setLoading(false); }
  }

  async function handleGradeFarmer(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    setLoading(true);
    try {
      await api.post('/quality/grade', {
        procurementId: selectedBooking.procurementId,
        qualityGrade: formData.get('grade'),
        moisture: Number(formData.get('moisture')),
        qualityResult: formData.get('result'),
        qualityRemarks: formData.get('remarks')
      });
      setSelectedBooking(null);
      fetchQueue(); fetchStats();
    } catch (e) { alert(e.response?.data?.error || 'Error recording grade'); }
    finally { setLoading(false); }
  }

  async function handlePayment(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    setLoading(true);
    try {
      await api.post('/payments/process', {
        procurementId: selectedBooking.procurementId,
        amount: Number(formData.get('amount')),
        paymentMethod: formData.get('method'),
        transactionReference: formData.get('ref')
      });
      setSelectedBooking(null);
      fetchQueue(); fetchStats();
    } catch (e) { alert(e.response?.data?.error || 'Error processing payment'); }
    finally { setLoading(false); }
  }

  if (user?.role === 'procurement_officer') return <ProcurementOfficerPanel />;
  if (user?.role === 'reporting_officer') return <ReportingOfficerPanel />;
  if (user?.role === 'weighing_officer') return <WeighingOfficerPanel />;
  if (user?.role === 'grade_officer') return <GradeOfficerPanel />;
  if (user?.role === 'payment_officer') return <PaymentOfficerPanel />;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary-100 text-primary-600 rounded-xl">
            <Users size={24} />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-slate-800">Officer Workflow Portal</h2>
            <p className="text-sm text-slate-500">Role: <span className="font-bold text-primary-600 uppercase">{user.role.replace('_', ' ')}</span></p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard icon={<Users />} label="Total Today" value={stats.total} color="blue" />
        <StatCard icon={<Clock />} label="Waiting" value={stats.waiting} color="amber" />
        <StatCard icon={<Package />} label="Processing" value={stats.processing} color="green" />
        <StatCard icon={<CheckCircle />} label="Completed" value={stats.completed} color="slate" />
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-6 bg-white border-b border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-800">My Pending Tasks</span>
            <span className="bg-primary-100 text-primary-600 text-xs font-bold px-2 py-0.5 rounded-full">
              {myWorklist.length} Pending
            </span>
          </div>
          <div className="relative flex-1 sm:flex-none">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input
              type="text"
              placeholder="Search farmer or token..."
              className="pl-9 pr-4 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary-500 w-full"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 font-bold">
              <tr>
                <th className="p-4">Token</th>
                <th className="p-4">Farmer</th>
                <th className="p-4">Current Stage</th>
                <th className="p-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {myWorklist.map(t => (
                <tr key={t._id} className="hover:bg-slate-50 transition-colors">
                  <td className="p-4">
                    <span className="font-black text-primary-600 bg-primary-50 px-2 py-1 rounded-md">{t.tokenNumber || 'N/A'}</span>
                  </td>
                  <td className="p-4">
                    <div className="text-sm font-bold text-slate-800">{t.farmer?.name || 'N/A'}</div>
                  </td>
                  <td className="p-4">
                    <span className="text-[10px] font-bold uppercase px-2 py-1 rounded-full bg-amber-100 text-amber-600">
                      {t.status}
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    <button
                      onClick={() => setSelectedBooking(t)}
                      className="inline-flex items-center gap-1 text-primary-600 hover:text-primary-700 text-sm font-bold transition-colors"
                    >
                      Process <ArrowRight size={14} />
                    </button>
                  </td>
                </tr>
              ))}
              {myWorklist.length === 0 && (
                <tr>
                  <td colSpan="4" className="p-12 text-center">
                    <div className="flex flex-col items-center gap-2 text-slate-400">
                      <CheckCircle size={48} strokeWidth={1} />
                      <p className="font-medium">All caught up! No pending tasks.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedBooking && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-8 max-w-md w-full shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-slate-800">Process Transaction</h3>
              <button onClick={() => setSelectedBooking(null)} className="text-slate-400 hover:text-slate-600 p-2 rounded-full">✕</button>
            </div>

            {user.role === 'reporting_officer' && (
              <form onSubmit={handleReportFarmer} className="space-y-5">
                <div className="flex items-center gap-3 p-3 bg-blue-50 text-blue-700 rounded-xl border border-blue-100 mb-4">
                  <UserCheck size={20} />
                  <p className="text-sm font-medium">Verify physical arrival</p>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-500 uppercase">Booking Acknowledgement No.</label>
                  <input name="bookingId" type="text" placeholder="ACK-XXXXX" className="w-full p-2.5 border rounded-lg text-sm" required />
                </div>
                <button type="submit" disabled={loading} className="w-full bg-primary-600 text-white py-3 rounded-xl font-bold transition-all">
                  {loading ? 'Reporting...' : 'Verify & Issue Token'}
                </button>
              </form>
            )}

            {user.role === 'weighing_officer' && (
              <form onSubmit={handleWeighFarmer} className="space-y-5">
                <div className="flex items-center gap-3 p-3 bg-green-50 text-green-700 rounded-xl border border-green-100 mb-4">
                  <Scale size={20} />
                  <p className="text-sm font-medium">Token: {selectedBooking.tokenNumber} | Recording Weight</p>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-500 uppercase">Actual Weight (Kg)</label>
                  <input name="weight" type="number" step="0.01" className="w-full p-2.5 border rounded-lg text-sm" required />
                </div>
                <button type="submit" disabled={loading} className="w-full bg-green-600 text-white py-3 rounded-xl font-bold transition-all">
                  {loading ? 'Saving...' : 'Save Weight & Move to Grading'}
                </button>
              </form>
            )}

            {user.role === 'grade_officer' && (
              <form onSubmit={handleGradeFarmer} className="space-y-5">
                <div className="flex items-center gap-3 p-3 bg-amber-50 text-amber-700 rounded-xl border border-amber-100 mb-4">
                  <Award size={20} />
                  <p className="text-sm font-medium">Token: {selectedBooking.tokenNumber} | Quality Check</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-500 uppercase">Grade</label>
                    <select name="grade" className="w-full p-2.5 border rounded-lg text-sm bg-white">
                      <option value="A">Grade A</option>
                      <option value="B">Grade B</option>
                      <option value="C">Grade C</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-500 uppercase">Moisture (%)</label>
                    <input name="moisture" type="number" step="0.1" className="w-full p-2.5 border rounded-lg text-sm" />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-500 uppercase">Result</label>
                  <select name="result" className="w-full p-2.5 border rounded-lg text-sm bg-white">
                    <option value="ACCEPTED">ACCEPTED</option>
                    <option value="REJECTED">REJECTED</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-500 uppercase">Remarks</label>
                  <textarea name="remarks" className="w-full p-2.5 border rounded-lg text-sm" rows="2"></textarea>
                </div>
                <button type="submit" disabled={loading} className="w-full bg-green-600 text-white py-3 rounded-xl font-bold transition-all">
                  {loading ? 'Saving...' : 'Confirm Grade & Move to Payment'}
                </button>
              </form>
            )}

            {user.role === 'payment_officer' && (
              <form onSubmit={handlePayment} className="space-y-5">
                <div className="flex items-center gap-3 p-3 bg-indigo-50 text-indigo-700 rounded-xl border border-indigo-100 mb-4">
                  <CreditCard size={20} />
                  <p className="text-sm font-medium">Token: {selectedBooking.tokenNumber} | Final Payment</p>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-500 uppercase">Amount (₹)</label>
                  <input name="amount" type="number" step="0.01" className="w-full p-2.5 border rounded-lg text-sm" required />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-500 uppercase">Method</label>
                  <select name="method" className="w-full p-2.5 border rounded-lg text-sm bg-white">
                    <option value="UPI">UPI</option>
                    <option value="BANK_TRANSFER">Bank Transfer</option>
                    <option value="DBT">DBT</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-500 uppercase">Txn Reference</label>
                  <input name="ref" type="text" className="w-full p-2.5 border rounded-lg text-sm" />
                </div>
                <button type="submit" disabled={loading} className="w-full bg-green-600 text-white py-3 rounded-xl font-bold transition-all">
                  {loading ? 'Processing...' : 'Mark as Paid & Complete'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ icon, label, value, color }) {
  const colors = {
    blue: 'bg-blue-50 text-blue-600',
    amber: 'bg-amber-50 text-amber-600',
    green: 'bg-green-50 text-green-600',
    slate: 'bg-slate-50 text-slate-600',
  };
  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm transition-all hover:shadow-md group">
      <div className="flex items-center gap-3 mb-3">
        <div className={`p-2 rounded-lg ${colors[color]}`}>{React.cloneElement(icon, { size: 20 })}</div>
        <span className="text-xs font-bold text-slate-500 uppercase tracking-wide">{label}</span>
      </div>
      <div className="text-2xl font-black text-slate-800">{value}</div>
    </div>
  );
}