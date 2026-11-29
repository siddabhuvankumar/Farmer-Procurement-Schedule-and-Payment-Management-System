import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Clock3,
  RefreshCw,
  Search,
  ShieldCheck,
  Ticket,
  Users,
  X,
} from "lucide-react";
import api from "../api/api";

function localDateValue() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${values.year}-${values.month}-${values.day}`;
}
function formatDate(value) {
  if (!value) return "—";
  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
}

export default function ReportingOfficerPanel() {
  const [date, setDate] = useState(localDateValue);
  const [bookings, setBookings] = useState([]);
  const [history, setHistory] = useState([]);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [physicallyVerified, setPhysicallyVerified] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successToken, setSuccessToken] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [pendingResponse, historyResponse] = await Promise.all([
        api.get("/reporting/pending", { params: { date } }),
        api.get("/reporting/history", { params: { date } }),
      ]);
      setBookings(pendingResponse.data.bookings || []);
      setHistory(historyResponse.data.tokens || []);
    } catch (err) {
      setError(
        err.response?.data?.error ||
          "Unable to load reporting worklist. Please try again.",
      );
      setBookings([]);
      setHistory([]);
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredBookings = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return bookings;
    return bookings.filter((booking) => {
      const farmer = booking.farmer || {};
      return [farmer.name, farmer.phone, booking.crop, booking._id].some(
        (value) =>
          String(value || "")
            .toLowerCase()
            .includes(term),
      );
    });
  }, [bookings, search]);

  async function confirmArrival(event) {
    event.preventDefault();
    if (!selected || !physicallyVerified || submitting) return;
    setSubmitting(true);
    setError("");
    try {
      const response = await api.post("/reporting/report", {
        bookingId: selected._id,
        physicallyVerified: true,
      });
      setSuccessToken(response.data.token);
      setSelected(null);
      setPhysicallyVerified(false);
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.error || "Unable to verify farmer and issue token.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <div className="rounded-xl bg-primary-fixed p-2.5 sm:p-3 text-on-primary-fixed-variant shrink-0">
            <ShieldCheck size={22} className="sm:w-6 sm:h-6" />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-on-surface">
              Reporting Officer
            </h1>
            <p className="text-xs sm:text-sm text-on-surface-variant">
              Verify farmer arrival and issue queue tokens.
            </p>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2">
          <label className="flex items-center gap-2 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-xs sm:text-sm">
            <CalendarDays size={16} className="text-outline shrink-0" />
            <input
              aria-label="Procurement date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="outline-none bg-transparent text-on-surface w-full"
            />
          </label>
          <button
            onClick={loadData}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-xs sm:text-sm font-semibold text-on-primary disabled:opacity-50 hover:bg-primary-container transition-colors"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-error/30 bg-error-container p-3 sm:p-4 text-xs sm:text-sm text-on-error-container"
        >
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span className="min-w-0 break-words">{error}</span>
        </div>
      )}

      <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-3">
        <SummaryCard
          icon={<CalendarDays />}
          label="Scheduled bookings"
          value={bookings.length}
        />
        <SummaryCard
          icon={<Users />}
          label="Farmers reported"
          value={history.length}
        />
        <SummaryCard
          icon={<Ticket />}
          label="Tokens issued"
          value={history.length}
        />
      </div>

      {/* Worklist */}
      <section className="overflow-hidden rounded-2xl border border-outline-variant bg-surface-container-lowest shadow-sm">
        <div className="flex flex-col gap-3 border-b border-outline-variant p-3 sm:p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h2 className="font-bold text-sm sm:text-lg text-on-surface">
              Farmer arrival worklist
            </h2>
            <p className="text-xs sm:text-sm text-on-surface-variant">
              Bookings at your assigned centre for {formatDate(date)}.
            </p>
          </div>
          <div className="relative w-full sm:max-w-xs">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-outline"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search farmer, phone or crop"
              className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest py-2 pl-9 pr-3 text-xs sm:text-sm text-on-surface outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        </div>
        {loading ? (
          <div className="p-8 sm:p-10 text-center text-xs sm:text-sm text-on-surface-variant">
            Loading reporting worklist…
          </div>
        ) : filteredBookings.length === 0 ? (
          <div className="p-8 sm:p-10 text-center">
            <CalendarDays className="mx-auto mb-3 text-outline" size={32} />
            <p className="font-semibold text-xs sm:text-sm text-on-surface">
              No pending bookings for this date
            </p>
            <p className="mt-1 text-xs sm:text-sm text-on-surface-variant">
              Choose another date or refresh after farmers book a slot.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
            <table className="w-full text-left text-xs sm:text-sm min-w-[680px]">
              <thead className="bg-surface-container-low uppercase text-on-surface-variant">
                <tr>
                  <th className="px-3 sm:px-5 py-2.5 sm:py-3">Farmer</th>
                  <th className="px-3 sm:px-5 py-2.5 sm:py-3">
                    Booking / crop
                  </th>
                  <th className="px-3 sm:px-5 py-2.5 sm:py-3">Slot time</th>
                  <th className="px-3 sm:px-5 py-2.5 sm:py-3">
                    Expected quantity
                  </th>
                  <th className="px-3 sm:px-5 py-2.5 sm:py-3 text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {filteredBookings.map((booking) => (
                  <tr
                    key={booking._id}
                    className="hover:bg-surface-container transition-colors"
                  >
                    <td className="px-3 sm:px-5 py-3 sm:py-4">
                      <div className="font-semibold text-on-surface">
                        {booking.farmer?.name || "Unknown farmer"}
                      </div>
                      <div className="text-[11px] sm:text-xs text-on-surface-variant">
                        {booking.farmer?.phone || "No phone recorded"}
                      </div>
                    </td>
                    <td className="px-3 sm:px-5 py-3 sm:py-4">
                      <div className="font-medium text-on-surface">
                        {booking.crop}
                      </div>
                      <div className="text-[11px] sm:text-xs text-on-surface-variant">
                        {String(booking._id).slice(-8).toUpperCase()}
                      </div>
                    </td>
                    <td className="px-3 sm:px-5 py-3 sm:py-4">
                      <span className="inline-flex items-center gap-1 text-on-surface whitespace-nowrap">
                        <Clock3 size={13} /> {booking.slot?.startTime || "—"} –{" "}
                        {booking.slot?.endTime || "—"}
                      </span>
                    </td>
                    <td className="px-3 sm:px-5 py-3 sm:py-4 text-on-surface whitespace-nowrap">
                      {Number(booking.expectedQtyKg || 0).toLocaleString(
                        "en-IN",
                      )}{" "}
                      kg
                    </td>
                    <td className="px-3 sm:px-5 py-3 sm:py-4 text-right">
                      <button
                        onClick={() => {
                          setSelected(booking);
                          setPhysicallyVerified(false);
                        }}
                        className="rounded-lg bg-primary px-2.5 sm:px-3 py-1.5 sm:py-2 text-[11px] sm:text-xs font-semibold text-on-primary hover:bg-primary-container transition-colors whitespace-nowrap"
                      >
                        Verify arrival
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* History */}
      <section className="overflow-hidden rounded-2xl border border-outline-variant bg-surface-container-lowest shadow-sm">
        <div className="border-b border-outline-variant p-3 sm:p-5">
          <h2 className="font-bold text-sm sm:text-lg text-on-surface">
            Reporting history
          </h2>
          <p className="text-xs sm:text-sm text-on-surface-variant">
            Queue tokens issued at your centre for the selected date.
          </p>
        </div>
        {history.length === 0 ? (
          <p className="p-4 sm:p-6 text-xs sm:text-sm text-on-surface-variant">
            No farmers reported on this date yet.
          </p>
        ) : (
          <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
            <table className="w-full text-left text-xs sm:text-sm min-w-[600px]">
              <thead className="bg-surface-container-low uppercase text-on-surface-variant">
                <tr>
                  <th className="px-3 sm:px-5 py-2.5 sm:py-3">Token</th>
                  <th className="px-3 sm:px-5 py-2.5 sm:py-3">Farmer</th>
                  <th className="px-3 sm:px-5 py-2.5 sm:py-3">Crop</th>
                  <th className="px-3 sm:px-5 py-2.5 sm:py-3">Reported at</th>
                  <th className="px-3 sm:px-5 py-2.5 sm:py-3">Queue status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {history.map((token) => (
                  <tr key={token._id}>
                    <td className="px-3 sm:px-5 py-2.5 sm:py-3 font-bold text-primary">
                      {token.tokenNumber}
                    </td>
                    <td className="px-3 sm:px-5 py-2.5 sm:py-3 text-on-surface">
                      {token.farmerId?.name || "—"}
                    </td>
                    <td className="px-3 sm:px-5 py-2.5 sm:py-3 text-on-surface">
                      {token.bookingId?.crop || "—"}
                    </td>
                    <td className="px-3 sm:px-5 py-2.5 sm:py-3 text-on-surface whitespace-nowrap">
                      {token.reportedAt
                        ? new Date(token.reportedAt).toLocaleTimeString(
                            "en-IN",
                            { hour: "2-digit", minute: "2-digit" },
                          )
                        : "—"}
                    </td>
                    <td className="px-3 sm:px-5 py-2.5 sm:py-3">
                      <span className="rounded-full bg-secondary-fixed px-2 py-1 text-[11px] sm:text-xs font-semibold text-on-secondary-fixed-variant">
                        {token.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Verify modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-on-background/60 p-3 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="verify-title"
        >
          <form
            onSubmit={confirmArrival}
            className="w-full max-w-lg max-h-[95vh] overflow-y-auto space-y-4 sm:space-y-5 rounded-2xl bg-surface-container-lowest p-4 sm:p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h2
                  id="verify-title"
                  className="text-base sm:text-xl font-bold text-on-surface"
                >
                  Verify farmer arrival
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-on-surface-variant">
                  Check the farmer and booking before issuing a token.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close"
                className="rounded-lg p-2 text-outline hover:bg-surface-container hover:text-on-surface transition-colors shrink-0"
              >
                <X size={18} />
              </button>
            </div>
            <div className="rounded-xl bg-surface-container p-3 sm:p-4 text-xs sm:text-sm text-on-surface space-y-1">
              <p className="break-words">
                <strong>Farmer:</strong> {selected.farmer?.name || "Unknown"}
              </p>
              <p className="break-words">
                <strong>Phone:</strong>{" "}
                {selected.farmer?.phone || "Not recorded"}
              </p>
              <p className="break-words">
                <strong>Crop:</strong> {selected.crop}
              </p>
              <p className="break-words">
                <strong>Expected quantity:</strong> {selected.expectedQtyKg} kg
              </p>
              <p className="break-words">
                <strong>Slot:</strong> {selected.slot?.startTime} –{" "}
                {selected.slot?.endTime}
              </p>
              <p className="break-all">
                <strong>Booking ID:</strong> {selected._id}
              </p>
            </div>
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-primary/30 bg-primary-fixed p-3 sm:p-4 text-xs sm:text-sm text-on-primary-fixed-variant">
              <input
                type="checkbox"
                checked={physicallyVerified}
                onChange={(e) => setPhysicallyVerified(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-primary shrink-0"
              />
              <span className="min-w-0 break-words">
                I have physically verified that this farmer is present at the
                procurement centre and the booking details match.
              </span>
            </label>
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="w-full sm:w-auto rounded-lg border border-outline-variant px-4 py-2 text-xs sm:text-sm font-semibold text-on-surface hover:bg-surface-container transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!physicallyVerified || submitting}
                className="w-full sm:w-auto rounded-lg bg-primary px-4 py-2 text-xs sm:text-sm font-semibold text-on-primary disabled:cursor-not-allowed disabled:opacity-50 hover:bg-primary-container transition-colors"
              >
                {submitting ? "Verifying…" : "Confirm & generate token"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Success modal */}
      {successToken && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-on-background/60 p-3 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm max-h-[95vh] overflow-y-auto rounded-2xl bg-surface-container-lowest p-4 sm:p-6 text-center shadow-2xl">
            <CheckCircle2 size={40} className="mx-auto text-primary" />
            <h2 className="mt-3 text-base sm:text-lg font-bold text-on-surface">
              Farmer reported successfully
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-on-surface-variant">
              Queue token generated
            </p>
            <div className="my-4 sm:my-5 rounded-xl border-2 border-dashed border-primary/40 bg-primary-fixed p-4 sm:p-5">
              <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-on-primary-fixed-variant">
                Queue token
              </p>
              <p className="mt-1 break-all text-lg sm:text-2xl font-extrabold text-on-primary-fixed">
                {successToken.tokenNumber}
              </p>
              <p className="mt-2 text-xs sm:text-sm text-on-primary-fixed-variant">
                Queue position: {successToken.queuePosition}
              </p>
            </div>
            <button
              onClick={() => setSuccessToken(null)}
              className="w-full rounded-lg bg-primary px-4 py-2.5 text-xs sm:text-sm font-semibold text-on-primary hover:bg-primary-container transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryCard({ icon, label, value }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-outline-variant bg-surface-container-lowest p-3 sm:p-4 shadow-sm">
      <div className="rounded-lg bg-primary-fixed p-2.5 sm:p-3 text-on-primary-fixed-variant shrink-0">
        {React.cloneElement(icon, { size: 18 })}
      </div>
      <div className="min-w-0">
        <p className="text-[11px] sm:text-xs font-medium text-on-surface-variant leading-tight">
          {label}
        </p>
        <p className="text-lg sm:text-2xl font-bold text-on-surface break-words">
          {value}
        </p>
      </div>
    </div>
  );
}
