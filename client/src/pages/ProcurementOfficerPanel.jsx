import React, { useCallback, useEffect, useState } from "react";
import {
  CalendarDays,
  Clock3,
  Users,
  ClipboardList,
  RefreshCw,
  PlusCircle,
  Lock,
  Unlock,
  AlertCircle,
} from "lucide-react";
import api from "../api/api";

const today = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};

const Stat = ({ label, value, icon: Icon }) => (
  <div className="rounded-2xl border border-outline-variant bg-surface-container-lowest p-3 sm:p-5 shadow-sm">
    <div className="flex items-center justify-between text-on-surface-variant gap-2">
      <span className="text-xs sm:text-sm font-medium leading-tight">
        {label}
      </span>
      <Icon size={18} className="text-primary shrink-0" />
    </div>
    <div className="mt-2 sm:mt-3 text-lg sm:text-2xl font-bold text-on-surface">
      {value ?? 0}
    </div>
  </div>
);

export default function ProcurementOfficerPanel() {
  const [date, setDate] = useState(today());
  const [days, setDays] = useState(1);
  const [capacityPerSlot, setCapacityPerSlot] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/slots/officer/overview", {
        params: { date },
      });
      setData(response.data);
    } catch (err) {
      setError(
        err.response?.data?.error || "Unable to load the centre schedule.",
      );
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  async function generateSchedule(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const payload = { date, days: Number(days) };
      if (capacityPerSlot !== "")
        payload.capacityPerSlot = Number(capacityPerSlot);
      const response = await api.post("/slots/officer/generate", payload);
      setMessage(
        `${response.data.message} New slots: ${response.data.created}.`,
      );
      await loadOverview();
    } catch (err) {
      setError(err.response?.data?.error || "Could not generate the schedule.");
    } finally {
      setSaving(false);
    }
  }

  async function changeSlotStatus(slotId, status) {
    setError("");
    setMessage("");
    try {
      await api.patch(`/slots/officer/${slotId}/status`, { status });
      setMessage(
        `Slot ${status === "open" ? "opened" : "closed"} successfully.`,
      );
      await loadOverview();
    } catch (err) {
      setError(err.response?.data?.error || "Could not update this slot.");
    }
  }

  const centre = data?.centre;
  const summary = data?.summary || {};

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">
            Procurement Officer
          </p>
          <h1 className="mt-1 text-xl sm:text-2xl lg:text-3xl font-bold text-on-surface">
            Centre Schedule & Capacity
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-on-surface-variant">
            Manage slots and monitor farmer bookings for your assigned centre.
          </p>
        </div>
        <button
          onClick={loadOverview}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-outline-variant bg-surface-container-lowest px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold text-on-surface hover:bg-surface-container transition-colors"
        >
          <RefreshCw size={15} className="sm:w-4 sm:h-4" /> Refresh
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-error/30 bg-error-container p-3 text-xs sm:text-sm text-on-error-container">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span className="min-w-0 break-words">{error}</span>
        </div>
      )}
      {message && (
        <div className="rounded-xl border border-primary/30 bg-primary-fixed p-3 text-xs sm:text-sm text-on-primary-fixed-variant break-words">
          {message}
        </div>
      )}

      {centre && (
        <div className="rounded-2xl border border-outline-variant bg-surface-container-lowest p-3 sm:p-5 shadow-sm">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h2 className="text-sm sm:text-lg font-bold text-on-surface break-words">
                {centre.name}
              </h2>
              <p className="text-xs sm:text-sm text-on-surface-variant break-words">
                {centre.code} · {centre.district || ""}
                {centre.state ? `, ${centre.state}` : ""}
              </p>
            </div>
            <div className="mt-2 text-xs sm:text-sm text-on-surface-variant sm:mt-0">
              <Clock3 size={14} className="mr-1 inline" />
              {centre.openTime} – {centre.closeTime} · {centre.slotDurationMin}{" "}
              min slots
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Total Slots"
          value={summary.totalSlots}
          icon={CalendarDays}
        />
        <Stat
          label="Total Capacity"
          value={summary.totalCapacity}
          icon={Users}
        />
        <Stat
          label="Booked Capacity"
          value={summary.bookedCapacity}
          icon={ClipboardList}
        />
        <Stat
          label="Waiting Bookings"
          value={summary.waitingBookings}
          icon={Clock3}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(320px,0.8fr)]">
        {/* Daily schedule */}
        <section className="rounded-2xl border border-outline-variant bg-surface-container-lowest p-3 sm:p-5 shadow-sm">
          <div className="mb-3 sm:mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <h2 className="font-bold text-sm sm:text-lg text-on-surface">
                Daily slot schedule
              </h2>
              <p className="text-xs sm:text-sm text-on-surface-variant">
                Select a date to view its slots and capacity.
              </p>
            </div>
            <label className="text-xs sm:text-sm font-medium text-on-surface-variant w-full sm:w-auto">
              Schedule date
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 block w-full sm:w-auto rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-xs sm:text-sm text-on-surface"
              />
            </label>
          </div>
          {loading ? (
            <p className="py-8 sm:py-10 text-center text-xs sm:text-sm text-on-surface-variant">
              Loading schedule…
            </p>
          ) : !data?.slots?.length ? (
            <div className="rounded-xl bg-surface-container p-6 sm:p-8 text-center text-xs sm:text-sm text-on-surface-variant">
              No slots generated for this date. Use the schedule form to create
              them.
            </div>
          ) : (
            <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
              <table className="w-full min-w-[560px] text-left text-xs sm:text-sm">
                <thead className="bg-surface-container-low uppercase text-on-surface-variant">
                  <tr>
                    <th className="p-2.5 sm:p-3">Time</th>
                    <th className="p-2.5 sm:p-3">Capacity</th>
                    <th className="p-2.5 sm:p-3">Booked</th>
                    <th className="p-2.5 sm:p-3">Status</th>
                    <th className="p-2.5 sm:p-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {data.slots.map((slot) => (
                    <tr key={slot._id}>
                      <td className="p-2.5 sm:p-3 font-semibold text-on-surface whitespace-nowrap">
                        {slot.startTime} – {slot.endTime}
                      </td>
                      <td className="p-2.5 sm:p-3 text-on-surface">
                        {slot.capacity}
                      </td>
                      <td className="p-2.5 sm:p-3 text-on-surface">
                        {slot.booked}
                      </td>
                      <td className="p-2.5 sm:p-3">
                        <span
                          className={`rounded-full px-2 sm:px-2.5 py-0.5 sm:py-1 text-[11px] sm:text-xs font-bold ${
                            slot.status === "open"
                              ? "bg-primary-fixed text-on-primary-fixed-variant"
                              : slot.status === "full"
                                ? "bg-secondary-fixed text-on-secondary-fixed-variant"
                                : "bg-surface-container-high text-on-surface-variant"
                          }`}
                        >
                          {slot.status}
                        </span>
                      </td>
                      <td className="p-2.5 sm:p-3 text-right">
                        {slot.status !== "full" && (
                          <button
                            onClick={() =>
                              changeSlotStatus(
                                slot._id,
                                slot.status === "open" ? "closed" : "open",
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-outline-variant px-2 sm:px-2.5 py-1.5 text-[11px] sm:text-xs font-semibold text-on-surface hover:bg-surface-container transition-colors"
                          >
                            {slot.status === "open" ? (
                              <>
                                <Lock size={12} /> Close
                              </>
                            ) : (
                              <>
                                <Unlock size={12} /> Open
                              </>
                            )}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Generate schedule */}
        <section className="rounded-2xl border border-outline-variant bg-surface-container-lowest p-3 sm:p-5 shadow-sm">
          <h2 className="font-bold text-sm sm:text-lg text-on-surface">
            Generate schedule
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-on-surface-variant">
            Slots follow the centre's configured opening hours and duration.
          </p>
          <form
            onSubmit={generateSchedule}
            className="mt-4 sm:mt-5 space-y-3 sm:space-y-4"
          >
            <label className="block text-xs sm:text-sm font-medium text-on-surface">
              Start date
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2.5 text-xs sm:text-sm text-on-surface"
              />
            </label>
            <label className="block text-xs sm:text-sm font-medium text-on-surface">
              Number of days
              <input
                type="number"
                min="1"
                max="14"
                required
                value={days}
                onChange={(e) => setDays(e.target.value)}
                className="mt-1 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2.5 text-xs sm:text-sm text-on-surface"
              />
            </label>
            <label className="block text-xs sm:text-sm font-medium text-on-surface">
              Capacity per slot{" "}
              <span className="font-normal text-outline">(optional)</span>
              <input
                type="number"
                min="1"
                value={capacityPerSlot}
                onChange={(e) => setCapacityPerSlot(e.target.value)}
                placeholder="Automatically calculated"
                className="mt-1 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2.5 text-xs sm:text-sm text-on-surface"
              />
            </label>
            <button
              type="submit"
              disabled={saving || loading || !centre}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 sm:py-3 text-xs sm:text-sm font-semibold text-on-primary hover:bg-primary-container disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
            >
              <PlusCircle size={16} />
              {saving ? "Generating…" : "Generate slots"}
            </button>
            <p className="text-[11px] sm:text-xs leading-5 text-on-surface-variant">
              Existing slots are preserved. You can generate up to 14 days at a
              time. Slot capacity defaults to the centre's daily capacity
              divided across its available time slots.
            </p>
          </form>
        </section>
      </div>

      {/* Booking overview */}
      <section className="rounded-2xl border border-outline-variant bg-surface-container-lowest p-3 sm:p-5 shadow-sm">
        <h2 className="font-bold text-sm sm:text-lg text-on-surface">
          Booking overview
        </h2>
        <p className="mb-3 sm:mb-4 text-xs sm:text-sm text-on-surface-variant">
          Bookings associated with the selected day's slots.
        </p>
        {!data?.bookings?.length ? (
          <p className="rounded-xl bg-surface-container p-6 text-center text-xs sm:text-sm text-on-surface-variant">
            No bookings for this date.
          </p>
        ) : (
          <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
            <table className="w-full min-w-[600px] text-left text-xs sm:text-sm">
              <thead className="bg-surface-container-low uppercase text-on-surface-variant">
                <tr>
                  <th className="p-2.5 sm:p-3">Farmer</th>
                  <th className="p-2.5 sm:p-3">Crop</th>
                  <th className="p-2.5 sm:p-3">Expected quantity</th>
                  <th className="p-2.5 sm:p-3">Slot</th>
                  <th className="p-2.5 sm:p-3">Booking status</th>
                  <th className="p-2.5 sm:p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {data.bookings.map((booking) => (
                  <tr key={booking._id}>
                    <td className="p-2.5 sm:p-3">
                      <div className="font-semibold text-on-surface">
                        {booking.farmer?.name || "Farmer"}
                      </div>
                      <div className="text-[11px] sm:text-xs text-on-surface-variant">
                        {booking.farmer?.phone || ""}
                      </div>
                    </td>
                    <td className="p-2.5 sm:p-3 text-on-surface">
                      {booking.crop}
                    </td>
                    <td className="p-2.5 sm:p-3 text-on-surface">
                      {booking.expectedQtyKg} kg
                    </td>
                    <td className="p-2.5 sm:p-3 text-on-surface whitespace-nowrap">
                      {booking.slot?.startTime || "—"} –{" "}
                      {booking.slot?.endTime || "—"}
                    </td>
                    <td className="p-2.5 sm:p-3">
                      <span className="rounded-full bg-surface-container-high px-2 sm:px-2.5 py-0.5 sm:py-1 text-[11px] sm:text-xs font-semibold uppercase text-on-surface-variant">
                        {booking.status}
                      </span>
                    </td>
                    <td className="p-2.5 sm:p-3 text-right">
                      {booking.status === "booked" && date < today() && (
                        <button
                          onClick={async () => {
                            if (
                              !window.confirm(
                                "Mark this farmer as no-show and notify them?",
                              )
                            )
                              return;
                            try {
                              setError("");
                              setMessage("");
                              await api.post(
                                `/reporting/${booking._id}/no-show`,
                              );
                              setMessage(
                                "Booking marked no-show. Farmer notified.",
                              );
                              await loadOverview();
                            } catch (err) {
                              setError(
                                err.response?.data?.error ||
                                  "Unable to mark no-show.",
                              );
                            }
                          }}
                          className="px-2.5 sm:px-3 py-1.5 rounded-lg border border-secondary/40 text-on-secondary-fixed-variant bg-secondary-fixed text-[11px] sm:text-xs font-bold hover:brightness-95 transition whitespace-nowrap"
                        >
                          Mark no-show
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
