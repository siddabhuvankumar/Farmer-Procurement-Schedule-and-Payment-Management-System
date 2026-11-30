import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAuth } from "../context/AuthContext";
import { useLocation, useNavigate } from "react-router-dom";
import { useTheme } from "../context/ThemeContext";
import api from "../api/api";
import {
  Calendar,
  MapPin,
  Clock,
  CheckCircle,
  FileText,
  Loader2,
  Activity,
  Package,
  Scale,
  RefreshCw,
  X,
  Ticket,
  AlertCircle,
} from "lucide-react";
import { io } from "socket.io-client";

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";
const ACTIVE_STATUSES = ["booked", "waiting", "processing"];

function localDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDate(value) {
  if (!value) return "Not available";
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleDateString();
}

function statusLabel(status) {
  return (
    {
      booked: "Booking confirmed",
      waiting: "Reported – waiting for turn",
      processing: "Procurement in progress",
      completed: "Completed",
      cancelled: "Cancelled",
      no_show: "Marked as no-show",
    }[status] ||
    status ||
    "Unknown"
  );
}

export default function FarmerDash() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const [booking, setBooking] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [historyFilterDraft, setHistoryFilterDraft] = useState({
    from: "",
    to: "",
    centre: "",
  });
  const [historyFilters, setHistoryFilters] = useState({
    from: "",
    to: "",
    centre: "",
  });

  // Guard so a refresh (or StrictMode double-invoke) doesn't reopen the modal
  const lastHandledSection = useRef(null);

  const unreadNotifications = notifications.filter(
    (item) => !item.isRead,
  ).length;

  const refreshBookings = useCallback(async (showSpinner = false) => {
    if (showSpinner) setRefreshing(true);
    setError("");
    try {
      const [currentResponse, historyResponse] = await Promise.all([
        api.get("/bookings/my-current"),
        api.get("/bookings/mine"),
      ]);
      setBooking(currentResponse.data?.booking || null);
      setHistory(
        Array.isArray(historyResponse.data?.bookings)
          ? historyResponse.data.bookings
          : [],
      );
      const notificationResponse = await api.get("/notifications?limit=50");
      setNotifications(
        (notificationResponse.data?.notifications || [])
          .slice()
          .sort(
            (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0),
          )
          .slice(0, 5),
      );
    } catch (err) {
      setError(
        err.response?.data?.error ||
          "Could not load your bookings. Please refresh or sign in again.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    refreshBookings();
  }, [refreshBookings]);

  // Handle ?section=book / ?section=bookings from the sidebar exactly once
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const section = params.get("section");

    // Already handled this exact URL? Skip — prevents modal reopening on refresh
    if (lastHandledSection.current === location.search) return;
    lastHandledSection.current = location.search;

    if (section === "book") {
      setShowBookingModal(true);
      // Strip ?section=book so a browser refresh doesn't reopen the modal
      params.delete("section");
      const nextSearch = params.toString();
      navigate(
        {
          pathname: location.pathname,
          search: nextSearch ? `?${nextSearch}` : "",
        },
        { replace: true },
      );
    }

    if (section === "bookings") {
      // Small delay so the section is mounted before scrolling
      requestAnimationFrame(() => {
        document
          .getElementById("farmer-booking-history")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  }, [location.search, location.pathname, navigate]);

  useEffect(() => {
    const socket = io(SOCKET_URL, { reconnection: true });
    const refreshNotifications = async () => {
      try {
        const { data } = await api.get("/notifications?limit=50");
        setNotifications(
          (data.notifications || [])
            .slice()
            .sort(
              (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0),
            )
            .slice(0, 5),
        );
      } catch (_) {}
    };
    socket.on("notification:new", refreshNotifications);
    return () => {
      socket.off("notification:new", refreshNotifications);
      socket.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!booking?._id) return undefined;
    const socket = io(SOCKET_URL, {
      reconnection: true,
      transports: ["polling", "websocket"],
    });
    const refresh = () => refreshBookings();
    socket.on("connect", () => {
      socket.emit("subscribe:booking", booking._id);
      if (booking.centre?._id)
        socket.emit("subscribe:centre", booking.centre._id);
    });
    socket.on("booking:update", refresh);
    socket.on("queue:update", refresh);
    return () => {
      socket.off("booking:update", refresh);
      socket.off("queue:update", refresh);
      socket.disconnect();
    };
  }, [booking?._id, booking?.centre?._id, refreshBookings]);

  const activeHistory = useMemo(
    () =>
      history.filter(
        (item) =>
          ACTIVE_STATUSES.includes(item.status) || item.status === "no_show",
      ),
    [history],
  );

  const historyCentres = useMemo(() => {
    const unique = new Map();
    history.forEach((item) => {
      const id = item.centre?._id;
      if (id) unique.set(String(id), item.centre?.name || "Unnamed centre");
    });
    return Array.from(unique, ([id, name]) => ({ id, name })).sort((a, b) =>
      a.name.localeCompare(b.name),
    );
  }, [history]);

  const filteredHistory = useMemo(
    () =>
      history.filter((item) => {
        const bookingDate = String(item.slot?.date || "").slice(0, 10);
        if (
          historyFilters.from &&
          (!bookingDate || bookingDate < historyFilters.from)
        )
          return false;
        if (
          historyFilters.to &&
          (!bookingDate || bookingDate > historyFilters.to)
        )
          return false;
        if (
          historyFilters.centre &&
          String(item.centre?._id || "") !== historyFilters.centre
        )
          return false;
        return true;
      }),
    [history, historyFilters],
  );

  // Close the modal and defensively strip ?section=book if it's still there
  const closeBookingModal = () => {
    setShowBookingModal(false);
    const params = new URLSearchParams(location.search);
    if (params.get("section") === "book") {
      params.delete("section");
      const nextSearch = params.toString();
      navigate(
        {
          pathname: location.pathname,
          search: nextSearch ? `?${nextSearch}` : "",
        },
        { replace: true },
      );
    }
  };

  if (loading)
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="animate-spin text-primary" size={40} />
      </div>
    );

  return (
    <div className="space-y-5 sm:space-y-6 lg:space-y-8">
      {/* ── Hero banner ───────────────────────────────────────────── */}
      <section className="rounded-2xl sm:rounded-3xl p-5 sm:p-6 lg:p-8 text-on-tertiary shadow-lg relative overflow-hidden bg-tertiary-container">
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage:
              "radial-gradient(circle at 100% 100%, rgba(255,255,255,0.08) 0, rgba(255,255,255,0.08) 180px, transparent 180px)," +
              "radial-gradient(circle at 90% 20%, rgba(255,255,255,0.05) 0, rgba(255,255,255,0.05) 240px, transparent 240px)",
          }}
        />
        <div className="relative z-10 flex flex-col sm:flex-row sm:flex-wrap items-start sm:items-center justify-between gap-3 sm:gap-4">
          <div className="max-w-2xl min-w-0">
            <h2 className="text-xl sm:text-2xl lg:text-4xl font-extrabold tracking-tight flex items-center flex-wrap gap-2">
              <span className="truncate">
                Welcome, {user?.name || "Farmer"}!
              </span>
              <span
                aria-label="Waving hand"
                role="img"
                className="inline-block"
              >
                👋
              </span>
            </h2>
            <p className="text-sm sm:text-base lg:text-lg text-on-tertiary-container font-medium mt-1.5 sm:mt-2 leading-relaxed">
              Book procurement slots and follow your crop procurement progress.
            </p>
          </div>
          <button
            onClick={() => refreshBookings(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-xl border border-white/40 px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold hover:bg-white/10 disabled:opacity-60 shrink-0"
          >
            <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
            <span>Refresh</span>
          </button>
        </div>
        <button
          onClick={() => setShowBookingModal(true)}
          className="mt-5 sm:mt-6 relative z-10 w-full sm:w-auto bg-secondary-container hover:brightness-95 text-on-secondary-fixed px-4 sm:px-6 py-3 rounded-xl font-bold text-sm sm:text-base shadow-md transition-all inline-flex items-center justify-center sm:justify-start gap-2"
        >
          <Calendar size={18} className="sm:w-5 sm:h-5" />
          Book a Procurement Slot
        </button>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-error/30 bg-error-container p-3 sm:p-4 text-on-error-container flex items-start gap-2 text-xs sm:text-sm font-medium"
        >
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span className="min-w-0 break-words">{error}</span>
        </div>
      )}

      {/* ── Summary tiles ─────────────────────────────────────────── */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <Summary value={history.length} label="Total bookings" />
        <Summary value={activeHistory.length} label="Active bookings" />
        <Summary
          value={history.filter((item) => item.status === "completed").length}
          label="Completed"
        />
        <Summary
          value={history.filter((item) => item.status === "cancelled").length}
          label="Cancelled"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6 lg:gap-8">
        <div className="lg:col-span-2 space-y-5 sm:space-y-6">
          {activeHistory.length ? (
            activeHistory.map((item) => (
              <CurrentBooking
                key={item._id}
                booking={item}
                onCancel={async (id) => {
                  if (!window.confirm("Cancel this booking?")) return;
                  try {
                    await api.post(`/bookings/${id}/cancel`);
                    await refreshBookings(true);
                  } catch (err) {
                    setError(
                      err.response?.data?.error || "Unable to cancel booking.",
                    );
                  }
                }}
                onReschedule={async (id, slotId) => {
                  try {
                    await api.post(`/bookings/${id}/reschedule`, { slotId });
                    await refreshBookings(true);
                  } catch (err) {
                    setError(
                      err.response?.data?.error ||
                        "Unable to reschedule booking.",
                    );
                  }
                }}
              />
            ))
          ) : (
            <section className="bg-surface-container-lowest p-6 sm:p-10 rounded-2xl sm:rounded-3xl border-2 border-dashed border-outline-variant text-center">
              <Calendar
                size={36}
                className="mx-auto mb-3 sm:mb-4 text-outline"
              />
              <h3 className="text-base sm:text-lg font-bold text-on-surface">
                No active bookings
              </h3>
              <p className="mt-2 text-xs sm:text-sm text-on-surface-variant">
                Your active bookings will appear here.
              </p>
              <button
                onClick={() => setShowBookingModal(true)}
                className="mt-4 sm:mt-5 text-primary font-bold text-sm hover:underline"
              >
                Book a procurement slot
              </button>
            </section>
          )}
        </div>

        <aside className="space-y-5 sm:space-y-6">
          <section className="bg-surface-container-lowest rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-sm border border-outline-variant">
            <h3 className="font-bold text-base sm:text-lg text-on-surface mb-3 sm:mb-4 flex items-center gap-2">
              <FileText size={16} className="text-primary shrink-0" />
              <span className="truncate">Current Booking Details</span>
            </h3>
            {booking ? (
              <BookingDetails booking={booking} />
            ) : (
              <p className="text-xs sm:text-sm text-on-surface-variant">
                Your next confirmed booking will appear here.
              </p>
            )}
          </section>
          <section className="bg-surface-container-lowest rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-sm border border-outline-variant">
            <h3 className="font-bold text-base sm:text-lg text-on-surface mb-3 sm:mb-4">
              Booking Summary
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <Summary value={activeHistory.length} label="Active" />
              <Summary
                value={
                  history.filter((item) => item.status === "completed").length
                }
                label="Completed"
              />
              <Summary
                value={
                  history.filter((item) => item.status === "cancelled").length
                }
                label="Cancelled"
              />
              <Summary value={history.length} label="Total bookings" />
            </div>
          </section>
        </aside>
      </div>

      {/* ── Notifications ─────────────────────────────────────────── */}
      <section className="bg-surface-container-lowest rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-sm border border-outline-variant">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-4 mb-3 sm:mb-4">
          <h3 className="text-base sm:text-lg font-bold text-on-surface">
            Procurement updates{" "}
            {unreadNotifications > 0 && (
              <span className="ml-1 sm:ml-2 rounded-full bg-error-container text-on-error-container px-2 py-0.5 text-xs font-semibold">
                {unreadNotifications} new
              </span>
            )}
          </h3>
          <span className="text-xs text-on-surface-variant">
            Your centre activity and booking notifications
          </span>
        </div>
        {notifications.length === 0 ? (
          <p className="text-xs sm:text-sm text-on-surface-variant">
            Updates from your procurement centre will appear here.
          </p>
        ) : (
          <div className="divide-y divide-outline-variant">
            {notifications.map((n) => (
              <article key={n._id} className="py-3 flex gap-2 sm:gap-3">
                <span className="mt-1.5 h-2 w-2 sm:h-2.5 sm:w-2.5 rounded-full bg-primary shrink-0" />
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-on-surface break-words">
                    {n.title}
                  </p>
                  <p className="text-xs sm:text-sm text-on-surface-variant break-words">
                    {n.message}
                  </p>
                  <p className="text-xs text-outline mt-1">
                    {new Date(n.createdAt).toLocaleString()}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* ── Booking history ───────────────────────────────────────── */}
      <section
        id="farmer-booking-history"
        className="bg-surface-container-lowest rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-sm border border-outline-variant scroll-mt-24"
      >
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-1 sm:gap-3 mb-3 sm:mb-4">
          <h3 className="text-base sm:text-lg font-bold text-on-surface">
            My Booking History
          </h3>
          <span className="text-xs sm:text-sm text-on-surface-variant">
            Showing {filteredHistory.length} of {history.length} bookings
          </span>
        </div>

        {/* Filters — 1 col on phones, 2 on sm, 4 on md+ */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 rounded-2xl border border-outline-variant bg-surface-container-low p-3 sm:p-4 mb-4 sm:mb-5">
          <label className="text-xs sm:text-sm font-medium text-on-surface-variant">
            From date
            <input
              type="date"
              value={historyFilterDraft.from}
              onChange={(e) =>
                setHistoryFilterDraft((v) => ({ ...v, from: e.target.value }))
              }
              className="mt-1 block w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-on-surface text-xs sm:text-sm"
            />
          </label>
          <label className="text-xs sm:text-sm font-medium text-on-surface-variant">
            To date
            <input
              type="date"
              min={historyFilterDraft.from || undefined}
              value={historyFilterDraft.to}
              onChange={(e) =>
                setHistoryFilterDraft((v) => ({ ...v, to: e.target.value }))
              }
              className="mt-1 block w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-on-surface text-xs sm:text-sm"
            />
          </label>
          <label className="text-xs sm:text-sm font-medium text-on-surface-variant">
            Procurement centre
            <select
              value={historyFilterDraft.centre}
              onChange={(e) =>
                setHistoryFilterDraft((v) => ({ ...v, centre: e.target.value }))
              }
              className="mt-1 block w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-on-surface text-xs sm:text-sm"
            >
              <option value="">All centres</option>
              {historyCentres.map((centre) => (
                <option key={centre.id} value={centre.id}>
                  {centre.name}
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-end gap-2">
            <button
              type="button"
              onClick={() => setHistoryFilters(historyFilterDraft)}
              className="flex-1 rounded-lg bg-primary px-3 sm:px-4 py-2.5 font-semibold text-on-primary text-xs sm:text-sm hover:bg-primary-container transition-colors"
            >
              Apply Filter
            </button>
            <button
              type="button"
              onClick={() => {
                const empty = { from: "", to: "", centre: "" };
                setHistoryFilterDraft(empty);
                setHistoryFilters(empty);
              }}
              className="rounded-lg border border-outline-variant bg-surface-container-lowest px-3 sm:px-4 py-2.5 font-semibold text-on-surface text-xs sm:text-sm hover:bg-surface-container transition-colors"
            >
              Clear
            </button>
          </div>
        </div>

        {history.length === 0 ? (
          <p className="text-xs sm:text-sm text-on-surface-variant py-4">
            No bookings have been made yet.
          </p>
        ) : filteredHistory.length === 0 ? (
          <p className="text-xs sm:text-sm text-on-surface-variant py-4">
            No bookings match the selected filters. Try another date or centre.
          </p>
        ) : (
          <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
            <table className="w-full text-xs sm:text-sm text-left min-w-[640px]">
              <thead>
                <tr className="border-b border-outline-variant text-on-surface-variant">
                  <th className="py-2.5 sm:py-3 pr-3 sm:pr-4">Date</th>
                  <th className="py-2.5 sm:py-3 pr-3 sm:pr-4">Centre</th>
                  <th className="py-2.5 sm:py-3 pr-3 sm:pr-4">Slot</th>
                  <th className="py-2.5 sm:py-3 pr-3 sm:pr-4">Crop</th>
                  <th className="py-2.5 sm:py-3 pr-3 sm:pr-4">Quantity</th>
                  <th className="py-2.5 sm:py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredHistory.map((item) => (
                  <tr
                    key={item._id}
                    className="border-b border-outline-variant last:border-0"
                  >
                    <td className="py-2.5 sm:py-3 pr-3 sm:pr-4 whitespace-nowrap">
                      {formatDate(item.slot?.date)}
                    </td>
                    <td className="py-2.5 sm:py-3 pr-3 sm:pr-4">
                      {item.centre?.name || "—"}
                    </td>
                    <td className="py-2.5 sm:py-3 pr-3 sm:pr-4 whitespace-nowrap">
                      {item.slot
                        ? `${item.slot.startTime}–${item.slot.endTime}`
                        : "—"}
                    </td>
                    <td className="py-2.5 sm:py-3 pr-3 sm:pr-4">{item.crop}</td>
                    <td className="py-2.5 sm:py-3 pr-3 sm:pr-4">
                      {item.expectedQtyKg} kg
                    </td>
                    <td className="py-2.5 sm:py-3">
                      <StatusPill status={item.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ── "Need help?" note ─────────────────────────────────────── */}
      <section className="bg-secondary-container/40 border border-secondary-container rounded-2xl sm:rounded-3xl p-4 sm:p-6 lg:p-7">
        <h4 className="font-bold text-on-secondary-fixed text-base sm:text-lg mb-1.5">
          Need help?
        </h4>
        <p className="text-on-surface text-xs sm:text-sm leading-relaxed">
          Report at your centre 15 minutes before your slot. Bring your
          acknowledgement number.
        </p>
      </section>

      {showBookingModal && (
        <BookingModal
          onClose={closeBookingModal}
          onBookingSuccess={async () => {
            setShowBookingModal(false);
            await refreshBookings(true);
            // Defensive: strip ?section=book if it's still in the URL
            const params = new URLSearchParams(location.search);
            if (params.get("section") === "book") {
              params.delete("section");
              const nextSearch = params.toString();
              navigate(
                {
                  pathname: location.pathname,
                  search: nextSearch ? `?${nextSearch}` : "",
                },
                { replace: true },
              );
            }
          }}
        />
      )}
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────
   CurrentBooking
   ──────────────────────────────────────────────────────────────── */
function CurrentBooking({ booking, onCancel, onReschedule }) {
  const status = booking.status;
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [availableSlots, setAvailableSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState("");
  const [rescheduleLoading, setRescheduleLoading] = useState(false);

  async function findSlots() {
    if (!rescheduleDate || !booking.centre?._id) return;
    setRescheduleLoading(true);
    try {
      const { data } = await api.get("/slots", {
        params: { centre: booking.centre._id, date: rescheduleDate },
      });
      setAvailableSlots(
        (data.slots || []).filter(
          (slot) =>
            slot.status === "open" &&
            Number(slot.booked) < Number(slot.capacity),
        ),
      );
      setSelectedSlot("");
    } catch (err) {
      setAvailableSlots([]);
    } finally {
      setRescheduleLoading(false);
    }
  }

  const token = booking.queueToken;
  const steps = [
    {
      key: "booked",
      title: "Slot booked",
      desc: "Your booking has been confirmed.",
      done:
        ACTIVE_STATUSES.includes(status) ||
        ["completed", "cancelled", "no_show"].includes(status),
      current: status === "booked",
    },
    {
      key: "reported",
      title: "Reported at centre",
      desc: "The Reporting Officer verifies your arrival and issues a queue token.",
      done: ["waiting", "processing", "completed"].includes(status),
      current: status === "waiting",
    },
    {
      key: "processing",
      title: "Procurement processing",
      desc: "Your crop is being processed at the centre.",
      done: ["processing", "completed"].includes(status),
      current: status === "processing",
    },
    {
      key: "completed",
      title: "Procurement completed",
      desc: "The procurement workflow has been marked complete.",
      done: status === "completed",
      current: false,
    },
  ];

  return (
    <div className="space-y-5 sm:space-y-6">
      <section className="bg-surface-container-lowest rounded-2xl sm:rounded-3xl p-4 sm:p-7 shadow-sm border border-outline-variant">
        <div className="flex flex-wrap justify-between items-center gap-2 sm:gap-3 mb-4 sm:mb-5">
          <h3 className="text-base sm:text-lg font-bold text-on-surface flex items-center gap-2">
            <Activity size={18} className="text-primary shrink-0" />
            Procurement Progress
          </h3>
          <StatusPill status={status} />
        </div>

        {token && (
          <div className="mb-5 sm:mb-6 bg-primary-container rounded-2xl p-4 sm:p-5 text-on-primary-container">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-medium">
              <Ticket size={15} className="shrink-0" /> Queue token issued after
              reporting
            </div>
            <div className="text-2xl sm:text-4xl font-black mt-1.5 sm:mt-2">
              {token.tokenNumber}
            </div>
            <p className="text-xs sm:text-sm mt-1">
              Queue position: {token.queuePosition} · {token.status}
            </p>
          </div>
        )}

        <div className="space-y-4 sm:space-y-6">
          {steps.map((step, index) => (
            <div key={step.key} className="flex gap-3 sm:gap-4">
              <div
                className={`w-7 h-7 sm:w-8 sm:h-8 shrink-0 rounded-full flex items-center justify-center text-xs sm:text-sm ${
                  step.done
                    ? "bg-primary text-on-primary"
                    : step.current
                      ? "bg-secondary-container text-on-secondary-fixed"
                      : "bg-surface-container text-on-surface-variant"
                }`}
              >
                {step.done ? <CheckCircle size={15} /> : index + 1}
              </div>
              <div className="min-w-0">
                <p
                  className={`font-bold text-sm sm:text-base ${step.done || step.current ? "text-on-surface" : "text-on-surface-variant"}`}
                >
                  {step.title}
                </p>
                <p className="text-xs sm:text-sm text-on-surface-variant">
                  {step.desc}
                </p>
              </div>
            </div>
          ))}
        </div>

        {status === "booked" && (
          <>
            <p className="mt-5 sm:mt-6 rounded-xl bg-primary-fixed p-3 text-xs sm:text-sm text-on-primary-fixed-variant">
              Please arrive at the selected centre on your booked date and time.
              Your queue token will be issued only after physical reporting.
            </p>
            <button
              onClick={() => onCancel?.(booking._id)}
              className="mt-3 w-full sm:w-auto rounded-xl border border-error/40 px-4 py-2 text-sm font-semibold text-error hover:bg-error-container transition-colors"
            >
              Cancel booking
            </button>
          </>
        )}

        {status === "no_show" && (
          <>
            <button
              onClick={() => onCancel?.(booking._id)}
              className="mt-4 w-full sm:w-auto rounded-xl border border-error/40 px-4 py-2 text-sm font-semibold text-error hover:bg-error-container transition-colors"
            >
              Cancel missed booking
            </button>
            <div className="mt-3 rounded-xl border border-secondary-fixed bg-secondary-fixed/40 p-3 sm:p-4">
              <p className="font-bold text-on-secondary-fixed text-sm sm:text-base">
                Your scheduled slot was missed
              </p>
              <p className="text-xs sm:text-sm text-on-surface mt-1">
                Choose another available date and slot at the same procurement
                centre to reschedule this booking.
              </p>
              <div className="mt-3 flex flex-col sm:flex-row sm:flex-wrap sm:items-end gap-2">
                <label className="text-xs font-semibold text-on-surface-variant w-full sm:w-auto">
                  New date
                  <input
                    type="date"
                    min={new Date().toLocaleDateString("en-CA")}
                    value={rescheduleDate}
                    onChange={(e) => setRescheduleDate(e.target.value)}
                    className="block mt-1 w-full sm:w-auto rounded-lg border border-outline-variant bg-surface-container-lowest p-2 text-sm"
                  />
                </label>
                <button
                  onClick={findSlots}
                  disabled={!rescheduleDate || rescheduleLoading}
                  className="w-full sm:w-auto px-3 py-2 rounded-lg bg-secondary text-on-secondary text-sm font-bold disabled:opacity-50"
                >
                  {rescheduleLoading ? "Checking…" : "Find slots"}
                </button>
              </div>
              {availableSlots.length > 0 && (
                <div className="mt-3 flex flex-col sm:flex-row sm:flex-wrap gap-2">
                  <select
                    value={selectedSlot}
                    onChange={(e) => setSelectedSlot(e.target.value)}
                    className="w-full sm:w-auto rounded-lg border border-outline-variant bg-surface-container-lowest p-2 text-sm"
                  >
                    <option value="">Select available slot</option>
                    {availableSlots.map((slot) => (
                      <option key={slot._id} value={slot._id}>
                        {slot.startTime} – {slot.endTime} (
                        {slot.capacity - slot.booked} places left)
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={() =>
                      selectedSlot && onReschedule?.(booking._id, selectedSlot)
                    }
                    disabled={!selectedSlot}
                    className="w-full sm:w-auto px-3 py-2 rounded-lg bg-primary text-on-primary text-sm font-bold disabled:opacity-50"
                  >
                    Confirm reschedule
                  </button>
                </div>
              )}
              {rescheduleDate &&
                !rescheduleLoading &&
                availableSlots.length === 0 && (
                  <p className="text-xs text-on-secondary-fixed mt-2">
                    No available slots found for this date. Try another date.
                  </p>
                )}
            </div>
          </>
        )}

        {status === "cancelled" && (
          <p className="mt-5 sm:mt-6 rounded-xl bg-error-container p-3 text-xs sm:text-sm text-on-error-container">
            This booking has been cancelled.
          </p>
        )}
      </section>
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────
   BookingDetails
   ──────────────────────────────────────────────────────────────── */
function BookingDetails({ booking }) {
  const slot = booking.slot || {};
  return (
    <div className="space-y-3 sm:space-y-4">
      <DetailRow
        label="Centre"
        value={booking.centre?.name}
        icon={<MapPin size={14} />}
      />
      <DetailRow
        label="Date"
        value={formatDate(slot.date)}
        icon={<Calendar size={14} />}
      />
      <DetailRow
        label="Slot"
        value={
          slot.startTime && slot.endTime
            ? `${slot.startTime} – ${slot.endTime}`
            : "—"
        }
        icon={<Clock size={14} />}
      />
      <DetailRow
        label="Crop"
        value={booking.crop}
        icon={<Package size={14} />}
      />
      <DetailRow
        label="Expected quantity"
        value={`${booking.expectedQtyKg ?? "—"} kg`}
        icon={<Scale size={14} />}
      />
      <DetailRow
        label="Estimated wait"
        value={
          booking.predictedWaitMin
            ? `${booking.predictedWaitMin} min`
            : "Not available"
        }
        icon={<Clock size={14} />}
      />
      {booking.queueToken && (
        <DetailRow
          label="Queue token"
          value={booking.queueToken.tokenNumber}
          icon={<Ticket size={14} />}
        />
      )}
    </div>
  );
}

function DetailRow({ label, value, icon }) {
  return (
    <div className="flex justify-between items-start gap-3 text-xs sm:text-sm">
      <span className="text-on-surface-variant flex items-center gap-2 shrink-0">
        {icon}
        {label}
      </span>
      <span className="font-bold text-on-surface text-right break-words">
        {value || "N/A"}
      </span>
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────
   Summary
   ──────────────────────────────────────────────────────────────── */
function Summary({ value, label }) {
  return (
    <div className="rounded-xl bg-surface-container-low p-2.5 sm:p-3">
      <p className="text-xl sm:text-2xl lg:text-3xl font-black text-on-surface">
        {value}
      </p>
      <p className="text-[11px] sm:text-xs text-on-surface-variant leading-tight">
        {label}
      </p>
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────
   StatusPill
   ──────────────────────────────────────────────────────────────── */
function StatusPill({ status }) {
  const styles = {
    booked: "bg-primary-fixed text-on-primary-fixed-variant",
    waiting: "bg-secondary-fixed text-on-secondary-fixed-variant",
    processing: "bg-tertiary-fixed text-on-tertiary-fixed-variant",
    completed: "bg-primary-fixed-dim text-on-primary-fixed",
    cancelled: "bg-error-container text-on-error-container",
    no_show: "bg-surface-container-high text-on-surface-variant",
  };
  return (
    <span
      className={`inline-flex rounded-full px-2.5 sm:px-3 py-0.5 sm:py-1 text-[11px] sm:text-xs font-bold ${styles[status] || "bg-surface-container-high text-on-surface-variant"}`}
    >
      {statusLabel(status)}
    </span>
  );
}

/* ────────────────────────────────────────────────────────────────
   BookingModal
   ──────────────────────────────────────────────────────────────── */
function BookingModal({ onClose, onBookingSuccess }) {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [centres, setCentres] = useState([]);
  const [slots, setSlots] = useState([]);
  const [error, setError] = useState("");
  const [centresLoading, setCentresLoading] = useState(true);
  const [formData, setFormData] = useState({
    centreId: "",
    date: "",
    slotId: "",
    crop: "",
    expectedQtyKg: "",
  });
  const selectedCentre = centres.find(
    (centre) => centre._id === formData.centreId,
  );
  const crops = [
    ...new Set(
      (selectedCentre?.cropsAccepted || [])
        .flatMap((value) => String(value).split(","))
        .map((value) => value.trim())
        .filter(Boolean),
    ),
  ];

  useEffect(() => {
    let cancelled = false;
    api
      .get("/centres")
      .then(({ data }) => {
        if (!cancelled)
          setCentres(Array.isArray(data.centres) ? data.centres : []);
      })
      .catch((err) => {
        if (!cancelled)
          setError(
            err.response?.data?.error ||
              "Unable to load active procurement centres.",
          );
      })
      .finally(() => {
        if (!cancelled) setCentresLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function updateField(field, value) {
    setFormData((previous) => ({ ...previous, [field]: value }));
  }

  async function loadSlots() {
    if (!formData.centreId || !formData.date) {
      setError("Please select a procurement centre and date.");
      return;
    }
    setLoading(true);
    setError("");
    setSlots([]);
    updateField("slotId", "");
    try {
      const { data } = await api.get("/slots", {
        params: { centre: formData.centreId, date: formData.date },
      });
      const available = (data.slots || []).filter(
        (slot) =>
          slot.status === "open" && Number(slot.booked) < Number(slot.capacity),
      );
      setSlots(available);
      setStep(2);
    } catch (err) {
      setError(
        err.response?.data?.error ||
          "Unable to fetch slots for this centre and date.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function confirmBooking() {
    const quantity = Number(formData.expectedQtyKg);
    if (
      !formData.slotId ||
      !formData.crop.trim() ||
      !Number.isFinite(quantity) ||
      quantity <= 0
    ) {
      setError(
        "Select a slot and crop, and enter a quantity greater than zero kg.",
      );
      return;
    }
    setLoading(true);
    setError("");
    try {
      await api.post("/bookings", {
        slotId: formData.slotId,
        crop: formData.crop.trim(),
        expectedQtyKg: quantity,
      });
      await onBookingSuccess();
    } catch (err) {
      setError(
        err.response?.data?.error || "Booking failed. Please try again.",
      );
      if (err.response?.status === 409) {
        const { data } = await api
          .get("/slots", {
            params: { centre: formData.centreId, date: formData.date },
          })
          .catch(() => ({ data: { slots: [] } }));
        setSlots(
          (data.slots || []).filter(
            (slot) =>
              slot.status === "open" &&
              Number(slot.booked) < Number(slot.capacity),
          ),
        );
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 bg-on-background/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 z-50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="bg-surface-container-lowest rounded-2xl sm:rounded-3xl max-w-xl w-full shadow-2xl max-h-[95vh] sm:max-h-[92vh] flex flex-col overflow-hidden">
        <div className="flex justify-between items-center p-4 sm:p-6 sm:px-8 border-b border-outline-variant shrink-0">
          <div className="min-w-0">
            <h3
              id="booking-modal-title"
              className="text-base sm:text-xl font-bold text-on-surface truncate"
            >
              Schedule Procurement
            </h3>
            <p className="text-xs sm:text-sm text-on-surface-variant mt-1">
              Step {step} of 2
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close booking dialog"
            className="text-outline hover:text-on-surface p-2 transition-colors shrink-0"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-4 sm:p-6 sm:px-8 overflow-y-auto min-h-0 flex-1">
          {error && (
            <div
              role="alert"
              className="mb-3 sm:mb-4 rounded-xl border border-error/30 bg-error-container p-3 text-xs sm:text-sm text-on-error-container"
            >
              {error}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-3 sm:space-y-4">
              <div>
                <label className="block text-xs sm:text-sm font-bold text-on-surface-variant mb-1">
                  Procurement centre
                </label>
                <select
                  className="w-full p-2.5 sm:p-3 border border-outline-variant rounded-xl bg-surface-container-lowest text-sm text-on-surface"
                  value={formData.centreId}
                  disabled={centresLoading}
                  onChange={(e) => {
                    updateField("centreId", e.target.value);
                    updateField("crop", "");
                  }}
                >
                  <option value="">
                    {centresLoading ? "Loading centres…" : "Select a centre"}
                  </option>
                  {centres.map((centre) => (
                    <option key={centre._id} value={centre._id}>
                      {centre.name}
                      {centre.district ? ` (${centre.district})` : ""}
                    </option>
                  ))}
                </select>
                {!centresLoading && centres.length === 0 && (
                  <p className="text-xs text-secondary mt-1">
                    No active procurement centres are currently available.
                  </p>
                )}
              </div>
              <div>
                <label className="block text-xs sm:text-sm font-bold text-on-surface-variant mb-1">
                  Procurement date
                </label>
                <input
                  type="date"
                  min={localDateString()}
                  value={formData.date}
                  className="w-full p-2.5 sm:p-3 border border-outline-variant rounded-xl bg-surface-container-lowest text-sm text-on-surface"
                  onChange={(e) => {
                    updateField("date", e.target.value);
                    updateField("slotId", "");
                  }}
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3 sm:space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-0">
                <p className="text-xs sm:text-sm text-on-surface-variant">
                  Available times for {formatDate(formData.date)}
                </p>
                <button
                  className="text-xs sm:text-sm text-primary font-semibold self-start sm:self-auto hover:underline"
                  onClick={loadSlots}
                  disabled={loading}
                >
                  Refresh slots
                </button>
              </div>
              {slots.length ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-52 overflow-y-auto p-1">
                  {slots.map((slot) => (
                    <button
                      type="button"
                      key={slot._id}
                      onClick={() => updateField("slotId", slot._id)}
                      className={`p-2.5 sm:p-3 border rounded-xl text-left transition ${
                        formData.slotId === slot._id
                          ? "bg-primary text-on-primary border-primary"
                          : "bg-surface-container-lowest border-outline-variant hover:bg-surface-container"
                      }`}
                    >
                      <span className="block font-bold text-sm">
                        {slot.startTime} – {slot.endTime}
                      </span>
                      <span
                        className={`text-xs ${
                          formData.slotId === slot._id
                            ? "text-on-primary/80"
                            : "text-on-surface-variant"
                        }`}
                      >
                        {Math.max(0, slot.capacity - slot.booked)} spaces
                        remaining
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="rounded-xl bg-surface-container p-4 sm:p-5 text-center text-xs sm:text-sm text-on-surface-variant">
                  No available slots for this centre and date. Choose another
                  date or centre.
                </p>
              )}
              <div>
                <label className="block text-xs sm:text-sm font-bold text-on-surface-variant mb-1">
                  Crop
                </label>
                {crops.length ? (
                  <select
                    className="w-full p-2.5 sm:p-3 border border-outline-variant rounded-xl bg-surface-container-lowest text-sm text-on-surface"
                    value={formData.crop}
                    onChange={(e) => updateField("crop", e.target.value)}
                  >
                    <option value="">Select crop</option>
                    {crops.map((crop) => (
                      <option key={crop} value={crop}>
                        {crop}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    className="w-full p-2.5 sm:p-3 border border-outline-variant rounded-xl bg-surface-container-lowest text-sm text-on-surface"
                    value={formData.crop}
                    onChange={(e) => updateField("crop", e.target.value)}
                    placeholder="Enter crop name"
                  />
                )}
              </div>
              <div>
                <label className="block text-xs sm:text-sm font-bold text-on-surface-variant mb-1">
                  Expected quantity (kg)
                </label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={formData.expectedQtyKg}
                  onChange={(e) => updateField("expectedQtyKg", e.target.value)}
                  className="w-full p-2.5 sm:p-3 border border-outline-variant rounded-xl bg-surface-container-lowest text-sm text-on-surface"
                  placeholder="e.g. 250"
                />
              </div>
            </div>
          )}
        </div>

        <div className="shrink-0 flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 bg-surface-container-lowest border-t border-outline-variant p-3 sm:p-5 sm:px-8 shadow-[0_-8px_18px_rgba(15,23,42,0.06)]">
          {step === 1 ? (
            <button
              onClick={loadSlots}
              disabled={
                loading ||
                centresLoading ||
                centres.length === 0 ||
                !formData.centreId ||
                !formData.date
              }
              className="w-full bg-primary text-on-primary py-2.5 sm:py-3 rounded-xl font-bold text-sm disabled:opacity-50 flex items-center justify-center gap-2 hover:bg-primary-container transition-colors"
            >
              {loading ? (
                <Loader2 className="animate-spin" size={18} />
              ) : (
                "View Available Slots"
              )}
            </button>
          ) : (
            <>
              <button
                onClick={() => {
                  setStep(1);
                  setError("");
                }}
                className="w-full sm:flex-1 py-2.5 sm:py-3 border border-outline-variant rounded-xl font-bold text-sm text-on-surface hover:bg-surface-container transition-colors"
                disabled={loading}
              >
                Back
              </button>
              <button
                onClick={confirmBooking}
                disabled={
                  loading ||
                  !slots.length ||
                  !formData.slotId ||
                  !formData.crop.trim() ||
                  !(Number(formData.expectedQtyKg) > 0)
                }
                className="w-full sm:flex-1 bg-primary text-on-primary py-2.5 sm:py-3 rounded-xl font-bold text-sm disabled:opacity-50 flex items-center justify-center gap-2 hover:bg-primary-container transition-colors"
              >
                {loading ? (
                  <Loader2 className="animate-spin" size={18} />
                ) : (
                  "Confirm Booking"
                )}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
