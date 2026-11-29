import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../api/api";
import {
  CheckCircle,
  Users,
  Clock,
  Search,
  ArrowRight,
  Package,
  UserCheck,
  Scale,
  Award,
  CreditCard,
} from "lucide-react";
import io from "socket.io-client";
import ProcurementOfficerPanel from "./ProcurementOfficerPanel";
import ReportingOfficerPanel from "./ReportingOfficerPanel";
import WeighingOfficerPanel from "./WeighingOfficerPanel";
import GradeOfficerPanel from "./GradeOfficerPanel";
import PaymentOfficerPanel from "./PaymentOfficerPanel";

const socket = io("http://localhost:5000");

const STATUS_STYLES = {
  BOOKED: "bg-primary-fixed text-on-primary-fixed-variant",
  WAITING: "bg-secondary-fixed text-on-secondary-fixed-variant",
  WEIGHING: "bg-tertiary-fixed text-on-tertiary-fixed-variant",
  WEIGHING_COMPLETED: "bg-primary-fixed-dim text-on-primary-fixed",
  GRADE_CHECKING: "bg-tertiary-fixed text-on-tertiary-fixed-variant",
  GRADE_COMPLETED: "bg-primary-fixed-dim text-on-primary-fixed",
  PAYMENT_PENDING: "bg-secondary-fixed text-on-secondary-fixed-variant",
  COMPLETED: "bg-primary text-on-primary",
  CANCELLED: "bg-error-container text-on-error-container",
};

export default function OfficerDash() {
  const { user } = useAuth();
  const [queue, setQueue] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    waiting: 0,
    processing: 0,
    completed: 0,
  });
  const [loading, setLoading] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    if (
      [
        "procurement_officer",
        "reporting_officer",
        "weighing_officer",
        "grade_officer",
        "payment_officer",
      ].includes(user?.role)
    )
      return;
    fetchQueue();
    fetchStats();
    if (user?.centre) {
      socket.emit("subscribe:centre", user.centre);
      socket.on("queue:update", () => {
        fetchQueue();
        fetchStats();
      });
    }
    return () => socket.off("queue:update");
  }, [user]);

  async function fetchQueue() {
    try {
      const { data } = await api.get(`/queue/centre/${user.centre}`);
      setQueue(data.queue);
    } catch (e) {
      console.error("Failed to fetch queue");
    }
  }
  async function fetchStats() {
    try {
      const { data } = await api.get(`/analytics/centre/${user.centre}`);
      setStats(
        data.summary || { total: 0, waiting: 0, processing: 0, completed: 0 },
      );
    } catch (e) {
      console.error("Failed to fetch stats");
    }
  }

  const getMyWorklist = () => {
    return queue.filter((item) => {
      switch (user.role) {
        case "reporting_officer":
          return item.status === "BOOKED" || item.status === "WAITING";
        case "weighing_officer":
          return item.status === "WAITING" || item.status === "WEIGHING";
        case "grade_officer":
          return (
            item.status === "WEIGHING_COMPLETED" ||
            item.status === "GRADE_CHECKING"
          );
        case "payment_officer":
          return (
            item.status === "GRADE_COMPLETED" ||
            item.status === "PAYMENT_PENDING"
          );
        default:
          return true;
      }
    });
  };

  const myWorklist = getMyWorklist().filter(
    (b) =>
      (b.farmer?.name?.toLowerCase() || "").includes(
        searchTerm.toLowerCase(),
      ) ||
      (b.tokenNumber?.toLowerCase() || "").includes(searchTerm.toLowerCase()),
  );

  async function handleReportFarmer(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    setLoading(true);
    try {
      await api.post("/reporting/report", {
        bookingId: formData.get("bookingId"),
      });
      setSelectedBooking(null);
      fetchQueue();
      fetchStats();
    } catch (e) {
      alert(e.response?.data?.error || "Error reporting farmer");
    } finally {
      setLoading(false);
    }
  }
  async function handleWeighFarmer(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    setLoading(true);
    try {
      await api.post("/weighing/weigh", {
        tokenId: selectedBooking._id,
        actualWeight: Number(formData.get("weight")),
      });
      setSelectedBooking(null);
      fetchQueue();
      fetchStats();
    } catch (e) {
      alert(e.response?.data?.error || "Error recording weight");
    } finally {
      setLoading(false);
    }
  }
  async function handleGradeFarmer(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    setLoading(true);
    try {
      await api.post("/quality/grade", {
        procurementId: selectedBooking.procurementId,
        qualityGrade: formData.get("grade"),
        moisture: Number(formData.get("moisture")),
        qualityResult: formData.get("result"),
        qualityRemarks: formData.get("remarks"),
      });
      setSelectedBooking(null);
      fetchQueue();
      fetchStats();
    } catch (e) {
      alert(e.response?.data?.error || "Error recording grade");
    } finally {
      setLoading(false);
    }
  }
  async function handlePayment(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    setLoading(true);
    try {
      await api.post("/payments/process", {
        procurementId: selectedBooking.procurementId,
        amount: Number(formData.get("amount")),
        paymentMethod: formData.get("method"),
        transactionReference: formData.get("ref"),
      });
      setSelectedBooking(null);
      fetchQueue();
      fetchStats();
    } catch (e) {
      alert(e.response?.data?.error || "Error processing payment");
    } finally {
      setLoading(false);
    }
  }

  if (user?.role === "procurement_officer") return <ProcurementOfficerPanel />;
  if (user?.role === "reporting_officer") return <ReportingOfficerPanel />;
  if (user?.role === "weighing_officer") return <WeighingOfficerPanel />;
  if (user?.role === "grade_officer") return <GradeOfficerPanel />;
  if (user?.role === "payment_officer") return <PaymentOfficerPanel />;

  return (
    <div className="space-y-5 sm:space-y-6 lg:space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2 bg-primary-fixed text-on-primary-fixed-variant rounded-xl shrink-0">
            <Users size={22} className="sm:w-6 sm:h-6" />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg sm:text-2xl lg:text-3xl font-bold text-on-surface truncate">
              Officer Workflow Portal
            </h2>
            <p className="text-xs sm:text-sm text-on-surface-variant">
              Role:{" "}
              <span className="font-bold text-primary uppercase">
                {user.role.replace("_", " ")}
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          icon={<Users />}
          label="Total Today"
          value={stats.total}
          tone="primary"
        />
        <StatCard
          icon={<Clock />}
          label="Waiting"
          value={stats.waiting}
          tone="secondary"
        />
        <StatCard
          icon={<Package />}
          label="Processing"
          value={stats.processing}
          tone="tertiary"
        />
        <StatCard
          icon={<CheckCircle />}
          label="Completed"
          value={stats.completed}
          tone="neutral"
        />
      </div>

      {/* Worklist table */}
      <div className="bg-surface-container-lowest rounded-2xl shadow-sm border border-outline-variant overflow-hidden">
        <div className="p-3 sm:p-6 border-b border-outline-variant flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-sm sm:text-lg text-on-surface">
              My Pending Tasks
            </span>
            <span className="bg-primary-fixed text-on-primary-fixed-variant text-[11px] sm:text-xs font-bold px-2 py-0.5 rounded-full">
              {myWorklist.length} Pending
            </span>
          </div>
          <div className="relative flex-1 w-full sm:w-auto sm:flex-none">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 text-outline"
              size={16}
            />
            <input
              type="text"
              placeholder="Search farmer or token..."
              className="pl-9 pr-4 py-2 border border-outline-variant rounded-lg text-xs sm:text-sm bg-surface-container-lowest text-on-surface outline-none focus:ring-2 focus:ring-primary w-full"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
          <table className="w-full text-left text-xs sm:text-sm min-w-[560px]">
            <thead className="bg-surface-container-low uppercase text-on-surface-variant font-bold">
              <tr>
                <th className="p-2.5 sm:p-4">Token</th>
                <th className="p-2.5 sm:p-4">Farmer</th>
                <th className="p-2.5 sm:p-4">Current Stage</th>
                <th className="p-2.5 sm:p-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {myWorklist.map((t) => (
                <tr
                  key={t._id}
                  className="hover:bg-surface-container transition-colors"
                >
                  <td className="p-2.5 sm:p-4">
                    <span className="font-black text-primary bg-primary-fixed px-2 py-1 rounded-md text-xs sm:text-sm">
                      {t.tokenNumber || "N/A"}
                    </span>
                  </td>
                  <td className="p-2.5 sm:p-4">
                    <div className="font-bold text-on-surface">
                      {t.farmer?.name || "N/A"}
                    </div>
                  </td>
                  <td className="p-2.5 sm:p-4">
                    <span
                      className={`text-[11px] sm:text-xs font-bold uppercase px-2 py-1 rounded-full ${STATUS_STYLES[t.status] || "bg-surface-container-high text-on-surface-variant"}`}
                    >
                      {t.status}
                    </span>
                  </td>
                  <td className="p-2.5 sm:p-4 text-right">
                    <button
                      onClick={() => setSelectedBooking(t)}
                      className="inline-flex items-center gap-1 text-primary hover:text-primary-container text-xs sm:text-sm font-bold transition-colors"
                    >
                      Process <ArrowRight size={14} />
                    </button>
                  </td>
                </tr>
              ))}
              {myWorklist.length === 0 && (
                <tr>
                  <td colSpan="4" className="p-8 sm:p-12 text-center">
                    <div className="flex flex-col items-center gap-2 text-outline">
                      <CheckCircle size={40} strokeWidth={1} />
                      <p className="font-medium text-xs sm:text-sm">
                        All caught up! No pending tasks.
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Process modal */}
      {selectedBooking && (
        <div className="fixed inset-0 bg-on-background/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 z-50">
          <div className="bg-surface-container-lowest rounded-2xl p-4 sm:p-8 max-w-md w-full max-h-[95vh] overflow-y-auto shadow-2xl">
            <div className="flex justify-between items-center mb-4 sm:mb-6 gap-2">
              <h3 className="text-base sm:text-lg font-bold text-on-surface truncate">
                Process Transaction
              </h3>
              <button
                onClick={() => setSelectedBooking(null)}
                className="text-outline hover:text-on-surface p-2 rounded-full transition-colors shrink-0"
              >
                ✕
              </button>
            </div>

            {user.role === "reporting_officer" && (
              <form
                onSubmit={handleReportFarmer}
                className="space-y-4 sm:space-y-5"
              >
                <div className="flex items-center gap-3 p-3 bg-primary-fixed text-on-primary-fixed-variant rounded-xl border border-primary/20 mb-4">
                  <UserCheck size={18} className="shrink-0" />
                  <p className="text-xs sm:text-sm font-medium">
                    Verify physical arrival
                  </p>
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] sm:text-xs font-bold text-on-surface-variant uppercase">
                    Booking Acknowledgement No.
                  </label>
                  <input
                    name="bookingId"
                    type="text"
                    placeholder="ACK-XXXXX"
                    className="w-full p-2.5 border border-outline-variant rounded-lg text-xs sm:text-sm bg-surface-container-lowest text-on-surface"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-primary text-on-primary py-2.5 sm:py-3 rounded-xl font-bold text-xs sm:text-sm disabled:opacity-50 hover:bg-primary-container transition-colors"
                >
                  {loading ? "Reporting..." : "Verify & Issue Token"}
                </button>
              </form>
            )}

            {user.role === "weighing_officer" && (
              <form
                onSubmit={handleWeighFarmer}
                className="space-y-4 sm:space-y-5"
              >
                <div className="flex items-center gap-3 p-3 bg-tertiary-fixed text-on-tertiary-fixed-variant rounded-xl border border-tertiary/20 mb-4">
                  <Scale size={18} className="shrink-0" />
                  <p className="text-xs sm:text-sm font-medium break-words">
                    Token: {selectedBooking.tokenNumber} | Recording Weight
                  </p>
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] sm:text-xs font-bold text-on-surface-variant uppercase">
                    Actual Weight (Kg)
                  </label>
                  <input
                    name="weight"
                    type="number"
                    step="0.01"
                    className="w-full p-2.5 border border-outline-variant rounded-lg text-xs sm:text-sm bg-surface-container-lowest text-on-surface"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-primary text-on-primary py-2.5 sm:py-3 rounded-xl font-bold text-xs sm:text-sm disabled:opacity-50 hover:bg-primary-container transition-colors"
                >
                  {loading ? "Saving..." : "Save Weight & Move to Grading"}
                </button>
              </form>
            )}

            {user.role === "grade_officer" && (
              <form
                onSubmit={handleGradeFarmer}
                className="space-y-4 sm:space-y-5"
              >
                <div className="flex items-center gap-3 p-3 bg-secondary-fixed text-on-secondary-fixed-variant rounded-xl border border-secondary/20 mb-4">
                  <Award size={18} className="shrink-0" />
                  <p className="text-xs sm:text-sm font-medium break-words">
                    Token: {selectedBooking.tokenNumber} | Quality Check
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div className="space-y-1">
                    <label className="block text-[11px] sm:text-xs font-bold text-on-surface-variant uppercase">
                      Grade
                    </label>
                    <select
                      name="grade"
                      className="w-full p-2.5 border border-outline-variant rounded-lg text-xs sm:text-sm bg-surface-container-lowest text-on-surface"
                    >
                      <option value="A">Grade A</option>
                      <option value="B">Grade B</option>
                      <option value="C">Grade C</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] sm:text-xs font-bold text-on-surface-variant uppercase">
                      Moisture (%)
                    </label>
                    <input
                      name="moisture"
                      type="number"
                      step="0.1"
                      className="w-full p-2.5 border border-outline-variant rounded-lg text-xs sm:text-sm bg-surface-container-lowest text-on-surface"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] sm:text-xs font-bold text-on-surface-variant uppercase">
                    Result
                  </label>
                  <select
                    name="result"
                    className="w-full p-2.5 border border-outline-variant rounded-lg text-xs sm:text-sm bg-surface-container-lowest text-on-surface"
                  >
                    <option value="ACCEPTED">ACCEPTED</option>
                    <option value="REJECTED">REJECTED</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] sm:text-xs font-bold text-on-surface-variant uppercase">
                    Remarks
                  </label>
                  <textarea
                    name="remarks"
                    className="w-full p-2.5 border border-outline-variant rounded-lg text-xs sm:text-sm bg-surface-container-lowest text-on-surface"
                    rows="2"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-primary text-on-primary py-2.5 sm:py-3 rounded-xl font-bold text-xs sm:text-sm disabled:opacity-50 hover:bg-primary-container transition-colors"
                >
                  {loading ? "Saving..." : "Confirm Grade & Move to Payment"}
                </button>
              </form>
            )}

            {user.role === "payment_officer" && (
              <form onSubmit={handlePayment} className="space-y-4 sm:space-y-5">
                <div className="flex items-center gap-3 p-3 bg-secondary-container text-on-secondary-fixed rounded-xl border border-secondary/20 mb-4">
                  <CreditCard size={18} className="shrink-0" />
                  <p className="text-xs sm:text-sm font-medium break-words">
                    Token: {selectedBooking.tokenNumber} | Final Payment
                  </p>
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] sm:text-xs font-bold text-on-surface-variant uppercase">
                    Amount (₹)
                  </label>
                  <input
                    name="amount"
                    type="number"
                    step="0.01"
                    className="w-full p-2.5 border border-outline-variant rounded-lg text-xs sm:text-sm bg-surface-container-lowest text-on-surface"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] sm:text-xs font-bold text-on-surface-variant uppercase">
                    Method
                  </label>
                  <select
                    name="method"
                    className="w-full p-2.5 border border-outline-variant rounded-lg text-xs sm:text-sm bg-surface-container-lowest text-on-surface"
                  >
                    <option value="UPI">UPI</option>
                    <option value="BANK_TRANSFER">Bank Transfer</option>
                    <option value="DBT">DBT</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] sm:text-xs font-bold text-on-surface-variant uppercase">
                    Txn Reference
                  </label>
                  <input
                    name="ref"
                    type="text"
                    className="w-full p-2.5 border border-outline-variant rounded-lg text-xs sm:text-sm bg-surface-container-lowest text-on-surface"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-primary text-on-primary py-2.5 sm:py-3 rounded-xl font-bold text-xs sm:text-sm disabled:opacity-50 hover:bg-primary-container transition-colors"
                >
                  {loading ? "Processing..." : "Mark as Paid & Complete"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ icon, label, value, tone = "primary" }) {
  const tones = {
    primary: "bg-primary-fixed text-on-primary-fixed-variant",
    secondary: "bg-secondary-fixed text-on-secondary-fixed-variant",
    tertiary: "bg-tertiary-fixed text-on-tertiary-fixed-variant",
    neutral: "bg-surface-container-high text-on-surface-variant",
  };
  return (
    <div className="bg-surface-container-lowest p-3 sm:p-5 rounded-2xl border border-outline-variant shadow-sm transition-all hover:shadow-md group">
      <div className="flex items-center gap-2 sm:gap-3 mb-2 sm:mb-3">
        <div className={`p-1.5 sm:p-2 rounded-lg ${tones[tone]} shrink-0`}>
          {React.cloneElement(icon, { size: 18 })}
        </div>
        <span className="text-[11px] sm:text-xs font-bold text-on-surface-variant uppercase tracking-wide leading-tight">
          {label}
        </span>
      </div>
      <div className="text-xl sm:text-3xl font-black text-on-surface">
        {value}
      </div>
    </div>
  );
}
