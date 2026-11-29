import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bell,
  FileSpreadsheet,
  ClipboardList,
  RefreshCw,
  Download,
  CheckCheck,
  Save,
  History,
  MessageSquare,
  Send,
} from "lucide-react";
import api from "../api/api";
import { io } from "socket.io-client";

const today = new Date().toLocaleDateString("en-CA");
const tabs = [
  ["reports", "Reports", FileSpreadsheet],
  ["saved", "Saved reports", History],
  ["notifications", "Notifications", Bell],
  ["messages", "Messages", MessageSquare],
  ["audit", "Audit history", ClipboardList],
];

const ACTION_LABELS = [
  [/^POST\s+\/api\/admin\/officers\/?$/i, "Created a new officer"],
  [/^PATCH\s+\/api\/admin\/officers\/:[^/]+$/i, "Updated officer details"],
  [/^DELETE\s+\/api\/admin\/officers\/:[^/]+$/i, "Deleted an officer"],
  [/^POST\s+\/api\/admin\/centres\/?$/i, "Created a procurement centre"],
  [/^PATCH\s+\/api\/admin\/centres\/:[^/]+$/i, "Updated centre details"],
  [/^DELETE\s+\/api\/admin\/centres\/:[^/]+$/i, "Deleted a procurement centre"],
  [/^POST\s+\/api\/reports\/generate\/?$/i, "Generated a report"],
  [/^GET\s+\/api\/reports\/summary\/?$/i, "Viewed procurement report"],
  [/^GET\s+\/api\/reports\/history\/?$/i, "Viewed saved reports"],
  [/^POST\s+\/api\/reporting\/report\/?$/i, "Submitted a procurement report"],
  [/^POST\s+\/api\/slots\/officer\/generate\/?$/i, "Generated farmer slots"],
  [/^POST\s+\/api\/weighing\/weigh\/?$/i, "Recorded weighment"],
  [/^POST\s+\/api\/quality\/grade\/?$/i, "Graded / quality-checked a lot"],
  [/^POST\s+\/api\/payments\/process\/?$/i, "Processed a payment"],
  [/^POST\s+\/api\/messages\/?$/i, "Sent an announcement"],
  [
    /^PATCH\s+\/api\/notifications\/:[^/]+\/read$/i,
    "Marked a notification as read",
  ],
  [
    /^PATCH\s+\/api\/notifications\/read-all\/?$/i,
    "Marked all notifications as read",
  ],
  [/^POST\s+\/api\/auth\/login\/?$/i, "Signed in"],
  [/^POST\s+\/api\/auth\/logout\/?$/i, "Signed out"],
];

function describeAction(actionString) {
  if (!actionString) return "Unknown action";
  const [method, ...rest] = actionString.trim().split(/\s+/);
  const key = `${method.toUpperCase()} ${rest.join(" ")}`;
  for (const [pattern, label] of ACTION_LABELS) {
    if (pattern.test(key)) return label;
  }
  return actionString;
}

function describeStatus(code) {
  if (code == null) return "—";
  if (code >= 200 && code < 300) return "Success";
  if (code === 400) return "Bad request";
  if (code === 401) return "Not signed in";
  if (code === 403) return "Permission denied";
  if (code === 404) return "Not found";
  if (code === 409) return "Conflict (already exists)";
  if (code === 422) return "Validation failed";
  if (code >= 500) return "Server error";
  return String(code);
}

export default function OperationsCenter({ centres = [] }) {
  const [tab, setTab] = useState("reports");
  const [filters, setFilters] = useState({
    from: today,
    to: today,
    centreId: "",
  });
  const [report, setReport] = useState(null);
  const [savedReports, setSavedReports] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [audit, setAudit] = useState([]);
  const [auditSearch, setAuditSearch] = useState("");
  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const params = useMemo(
    () =>
      Object.fromEntries(Object.entries(filters).filter(([, value]) => value)),
    [filters],
  );

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/reports/summary", { params });
      setReport(data);
    } catch (e) {
      setError(e.response?.data?.error || "Unable to load report data.");
    } finally {
      setLoading(false);
    }
  }, [params]);

  const loadNotifications = useCallback(async () => {
    try {
      const { data } = await api.get("/notifications", {
        params: { ...params, limit: 100 },
      });
      setNotifications(data.notifications || []);
    } catch (e) {
      setError(e.response?.data?.error || "Unable to load notifications.");
    }
  }, [params]);

  const loadAudit = useCallback(async () => {
    try {
      const { data } = await api.get("/audit", {
        params: { ...params, limit: 150 },
      });
      setAudit(data.logs || []);
    } catch (e) {
      setError(e.response?.data?.error || "Unable to load audit history.");
    }
  }, [params]);

  const loadSavedReports = useCallback(async () => {
    try {
      const { data } = await api.get("/reports/history", {
        params: { ...params, limit: 100 },
      });
      setSavedReports(data.reports || []);
    } catch (e) {
      setError(e.response?.data?.error || "Unable to load saved reports.");
    }
  }, [params]);

  const loadMessages = useCallback(async () => {
    try {
      const { data } = await api.get("/messages", {
        params: filters.centreId ? { centreId: filters.centreId } : {},
      });
      setMessages(data.messages || []);
    } catch (e) {
      setError(e.response?.data?.error || "Unable to load messages.");
    }
  }, [filters.centreId]);

  useEffect(() => {
    setError("");
    setSuccess("");
    if (tab === "reports") loadReport();
    if (tab === "saved") loadSavedReports();
    if (tab === "notifications") {
      loadNotifications();
      const socket = io("http://localhost:5000", {
        auth: { token: localStorage.getItem("token") },
      });
      socket.on("notification:new", loadNotifications);
      return () => socket.disconnect();
    }
    if (tab === "audit") loadAudit();
    if (tab === "messages") loadMessages();
  }, [
    tab,
    loadReport,
    loadSavedReports,
    loadNotifications,
    loadAudit,
    loadMessages,
  ]);

  async function saveReport() {
    if (!report) return;
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      await api.post("/reports/generate", {
        reportType: "PROCUREMENT",
        title: `Procurement report ${filters.from || "all dates"} to ${filters.to || "present"}`,
        from: filters.from,
        to: filters.to,
        centreId: filters.centreId || undefined,
        summary: report,
      });
      setSuccess("Report snapshot saved to the database.");
      await loadSavedReports();
    } catch (e) {
      setError(e.response?.data?.error || "Unable to save report.");
    } finally {
      setSaving(false);
    }
  }

  async function sendMessage(e) {
    e.preventDefault();
    if (!messageText.trim()) return;
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      await api.post("/messages", {
        message: messageText.trim(),
        centreId: filters.centreId || undefined,
      });
      setMessageText("");
      setSuccess("Announcement saved in the Messages collection.");
      await loadMessages();
    } catch (e) {
      setError(e.response?.data?.error || "Unable to send message.");
    } finally {
      setSaving(false);
    }
  }

  async function markRead(id) {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((old) =>
        old.map((n) => (n._id === id ? { ...n, isRead: true } : n)),
      );
    } catch (e) {
      setError(
        e.response?.data?.error || "Unable to mark notification as read.",
      );
    }
  }
  async function markAllRead() {
    try {
      await api.patch("/notifications/read-all");
      setNotifications((old) => old.map((n) => ({ ...n, isRead: true })));
    } catch (e) {
      setError(
        e.response?.data?.error || "Unable to mark notifications as read.",
      );
    }
  }

  function exportCsv() {
    if (!report) return;
    const rows = [["Metric", "Value"], ...Object.entries(report.summary || {})];
    rows.push(
      [],
      ["Crop", "Transactions", "Actual weight (kg)", "Accepted", "Rejected"],
    );
    (report.byCrop || []).forEach((x) =>
      rows.push([
        x.crop,
        x.transactions,
        x.actualWeightKg,
        x.accepted,
        x.rejected,
      ]),
    );
    rows.push([], ["Centre", "Bookings", "Actual weight (kg)", "Completed"]);
    (report.byCentre || []).forEach((x) =>
      rows.push([x.centreName, x.bookings, x.actualWeightKg, x.completed]),
    );
    const csv = rows
      .map((row) =>
        row
          .map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`)
          .join(","),
      )
      .join("\n");
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8;" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `procurement-report-${today}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const metrics = report?.summary || {};
  const cards = [
    ["Bookings", metrics.totalBookings],
    ["Expected quantity (kg)", metrics.expectedQuantityKg],
    ["Actual procurement (kg)", metrics.actualWeightKg],
    ["Accepted lots", metrics.accepted],
    ["Rejected lots", metrics.rejected],
    ["Paid amount (₹)", metrics.totalPaid],
    ["Pending payments", metrics.pendingPayments],
    ["Cancelled bookings", metrics.cancelled],
  ];

  return (
    <div className="space-y-4 sm:space-y-5 min-w-0">
      <div className="flex flex-wrap gap-2">
        {tabs.map(([key, label, Icon]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 sm:gap-2 ${tab === key ? "bg-indigo-600 text-white" : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"}`}
          >
            <Icon size={14} className="sm:w-4 sm:h-4" />
            {label}
          </button>
        ))}
      </div>
      {["reports", "saved", "notifications", "audit", "messages"].includes(
        tab,
      ) && (
        <div className="bg-white border rounded-2xl p-3 sm:p-4 grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-end gap-3">
          <label className="text-xs font-bold text-slate-500">
            From
            <input
              type="date"
              value={filters.from}
              onChange={(e) =>
                setFilters((f) => ({ ...f, from: e.target.value }))
              }
              className="block mt-1 w-full lg:w-auto p-2 border rounded-lg text-xs sm:text-sm"
            />
          </label>
          <label className="text-xs font-bold text-slate-500">
            To
            <input
              type="date"
              value={filters.to}
              onChange={(e) =>
                setFilters((f) => ({ ...f, to: e.target.value }))
              }
              className="block mt-1 w-full lg:w-auto p-2 border rounded-lg text-xs sm:text-sm"
            />
          </label>
          <label className="text-xs font-bold text-slate-500">
            Centre
            <select
              value={filters.centreId}
              onChange={(e) =>
                setFilters((f) => ({ ...f, centreId: e.target.value }))
              }
              className="block mt-1 w-full lg:w-auto p-2 border rounded-lg text-xs sm:text-sm"
            >
              <option value="">All centres</option>
              {centres.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={() =>
              tab === "reports"
                ? loadReport()
                : tab === "saved"
                  ? loadSavedReports()
                  : tab === "notifications"
                    ? loadNotifications()
                    : tab === "messages"
                      ? loadMessages()
                      : loadAudit()
            }
            className="col-span-1 sm:col-span-2 lg:col-span-1 w-full lg:w-auto px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs sm:text-sm font-semibold"
          >
            Apply filters
          </button>
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="bg-red-50 text-red-700 border border-red-100 rounded-xl p-3 text-xs sm:text-sm break-words"
        >
          {error}
        </div>
      )}
      {success && (
        <div
          role="status"
          className="bg-green-50 text-green-700 border border-green-100 rounded-xl p-3 text-xs sm:text-sm break-words"
        >
          {success}
        </div>
      )}

      {tab === "reports" && (
        <section className="bg-white rounded-2xl border p-4 sm:p-5 space-y-4 sm:space-y-5">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={loadReport}
              className="flex-1 sm:flex-none px-3 sm:px-4 py-2 bg-indigo-600 text-white rounded-lg flex items-center justify-center gap-2 text-xs sm:text-sm"
            >
              <RefreshCw size={15} />
              Refresh report
            </button>
            <button
              onClick={saveReport}
              disabled={!report || saving}
              className="flex-1 sm:flex-none px-3 sm:px-4 py-2 bg-emerald-600 text-white rounded-lg flex items-center justify-center gap-2 disabled:opacity-40 text-xs sm:text-sm"
            >
              <Save size={15} />
              {saving ? "Saving…" : "Generate & Save"}
            </button>
            <button
              onClick={exportCsv}
              disabled={!report}
              className="flex-1 sm:flex-none px-3 sm:px-4 py-2 border rounded-lg flex items-center justify-center gap-2 disabled:opacity-40 text-xs sm:text-sm"
            >
              <Download size={15} />
              Export CSV
            </button>
          </div>
          {loading ? (
            <p className="text-slate-500 text-xs sm:text-sm">Loading report…</p>
          ) : (
            report && (
              <>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
                  {cards.map(([label, value]) => (
                    <div
                      key={label}
                      className="bg-slate-50 border rounded-xl p-3 sm:p-4"
                    >
                      <p className="text-[11px] sm:text-xs text-slate-500 leading-tight">
                        {label}
                      </p>
                      <p className="text-base sm:text-xl font-black text-slate-800 mt-1 break-words">
                        {Number(value || 0).toLocaleString("en-IN")}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="grid lg:grid-cols-2 gap-4 sm:gap-5">
                  <div>
                    <h3 className="font-bold mb-2 text-sm sm:text-base">
                      Crop-wise procurement
                    </h3>
                    <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
                      <table className="w-full text-xs sm:text-sm min-w-[420px]">
                        <thead>
                          <tr className="text-left text-slate-500">
                            <th className="p-2">Crop</th>
                            <th className="p-2">Weight kg</th>
                            <th className="p-2">Accepted</th>
                            <th className="p-2">Rejected</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(report.byCrop || []).map((x) => (
                            <tr key={x.crop} className="border-t">
                              <td className="p-2">{x.crop}</td>
                              <td className="p-2">{x.actualWeightKg}</td>
                              <td className="p-2">{x.accepted}</td>
                              <td className="p-2">{x.rejected}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                  <div>
                    <h3 className="font-bold mb-2 text-sm sm:text-base">
                      Centre-wise performance
                    </h3>
                    <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
                      <table className="w-full text-xs sm:text-sm min-w-[420px]">
                        <thead>
                          <tr className="text-left text-slate-500">
                            <th className="p-2">Centre</th>
                            <th className="p-2">Bookings</th>
                            <th className="p-2">Weight kg</th>
                            <th className="p-2">Done</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(report.byCentre || []).map((x) => (
                            <tr key={x.centreId} className="border-t">
                              <td className="p-2">{x.centreName}</td>
                              <td className="p-2">{x.bookings}</td>
                              <td className="p-2">{x.actualWeightKg}</td>
                              <td className="p-2">{x.completed}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </>
            )
          )}
        </section>
      )}

      {tab === "saved" && (
        <section className="bg-white rounded-2xl border p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 mb-3 sm:mb-4">
            <h3 className="font-bold text-sm sm:text-base">
              Saved report snapshots
            </h3>
            <button
              onClick={loadSavedReports}
              className="text-xs sm:text-sm text-indigo-600 self-start sm:self-auto"
            >
              Refresh history
            </button>
          </div>
          {savedReports.length === 0 ? (
            <p className="text-slate-500 text-xs sm:text-sm">
              No saved reports for these filters.
            </p>
          ) : (
            <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
              <table className="w-full text-xs sm:text-sm min-w-[600px]">
                <thead>
                  <tr className="text-left text-slate-500">
                    <th className="p-2">Title</th>
                    <th className="p-2">Type</th>
                    <th className="p-2">Centre</th>
                    <th className="p-2">Created</th>
                    <th className="p-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {savedReports.map((item) => (
                    <tr key={item._id} className="border-t">
                      <td className="p-2 font-semibold">{item.title}</td>
                      <td className="p-2">{item.reportType}</td>
                      <td className="p-2">
                        {item.centreId?.name || "All centres"}
                      </td>
                      <td className="p-2">
                        {new Date(item.createdAt).toLocaleString()}
                      </td>
                      <td className="p-2">{item.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {tab === "notifications" && (
        <section className="bg-white rounded-2xl border p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 mb-3 sm:mb-4">
            <h3 className="font-bold text-sm sm:text-base">
              Notification inbox
            </h3>
            <button
              onClick={markAllRead}
              className="text-xs sm:text-sm text-indigo-600 flex items-center gap-1 self-start sm:self-auto"
            >
              <CheckCheck size={15} />
              Mark all read
            </button>
          </div>
          {notifications.length === 0 ? (
            <p className="text-slate-500 text-xs sm:text-sm">
              No notifications yet.
            </p>
          ) : (
            notifications.map((n) => (
              <div
                key={n._id}
                className={`border-b py-3 flex flex-col sm:flex-row sm:justify-between gap-2 sm:gap-3 ${n.isRead ? "opacity-60" : ""}`}
              >
                <div className="min-w-0">
                  <p className="font-semibold text-xs sm:text-sm break-words">
                    {n.title}
                  </p>
                  <p className="text-xs sm:text-sm text-slate-600 break-words">
                    {n.message}
                  </p>
                  <p className="text-[11px] sm:text-xs text-slate-400 mt-1">
                    {new Date(n.createdAt).toLocaleString()}
                  </p>
                </div>
                {!n.isRead && (
                  <button
                    onClick={() => markRead(n._id)}
                    className="text-[11px] sm:text-xs text-indigo-600 self-start sm:self-auto shrink-0"
                  >
                    Mark read
                  </button>
                )}
              </div>
            ))
          )}
        </section>
      )}

      {tab === "messages" && (
        <section className="bg-white rounded-2xl border p-4 sm:p-5 space-y-4">
          <h3 className="font-bold text-sm sm:text-base">
            Organization messages and announcements
          </h3>
          <form onSubmit={sendMessage} className="space-y-3">
            <textarea
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              maxLength={2000}
              rows={3}
              placeholder="Write an announcement for your organization…"
              className="w-full border rounded-xl p-3 text-xs sm:text-sm"
            />
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
              <span className="text-[11px] sm:text-xs text-slate-500">
                {messageText.length}/2000 characters ·{" "}
                {filters.centreId ? "Selected centre" : "Entire organization"}
              </span>
              <button
                disabled={!messageText.trim() || saving}
                className="w-full sm:w-auto px-4 py-2 bg-indigo-600 text-white rounded-lg flex justify-center gap-2 items-center disabled:opacity-40 text-xs sm:text-sm"
              >
                <Send size={15} />
                Send announcement
              </button>
            </div>
          </form>
          <div className="border-t pt-3 space-y-3">
            {messages.length === 0 ? (
              <p className="text-slate-500 text-xs sm:text-sm">
                No messages have been saved yet.
              </p>
            ) : (
              messages.map((m) => (
                <article key={m._id} className="border rounded-xl p-3 sm:p-4">
                  <div className="flex flex-wrap justify-between gap-1 sm:gap-2">
                    <strong className="text-xs sm:text-sm break-words">
                      {m.senderId?.name || "Admin"}
                    </strong>
                    <span className="text-[11px] sm:text-xs text-slate-400 shrink-0">
                      {new Date(m.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-700 mt-2 whitespace-pre-wrap break-words">
                    {m.message}
                  </p>
                  <p className="text-[11px] sm:text-xs text-slate-400 mt-2">
                    {m.centreId
                      ? "Centre announcement"
                      : "Organization-wide announcement"}
                  </p>
                </article>
              ))
            )}
          </div>
        </section>
      )}

      {tab === "audit" && (
        <section className="bg-white rounded-2xl border p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:justify-between gap-2 sm:gap-3 mb-3 sm:mb-4">
            <h3 className="font-bold text-sm sm:text-base">
              Immutable activity history
            </h3>
            <div className="flex gap-2 w-full sm:w-auto">
              <input
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                placeholder="Search user or action"
                className="flex-1 sm:flex-none border rounded-lg px-3 py-2 text-xs sm:text-sm"
              />
              <button
                onClick={loadAudit}
                className="text-xs sm:text-sm text-indigo-600 shrink-0"
              >
                Refresh
              </button>
            </div>
          </div>
          <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
            <table className="w-full text-xs sm:text-sm min-w-[720px]">
              <thead>
                <tr className="text-left text-slate-500">
                  <th className="p-2">Time</th>
                  <th className="p-2">User</th>
                  <th className="p-2">Role</th>
                  <th className="p-2">Action</th>
                  <th className="p-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {audit
                  .filter((log) =>
                    `${log.actorName || ""} ${log.actorRole || ""} ${log.action || ""} ${log.route || ""}`
                      .toLowerCase()
                      .includes(auditSearch.toLowerCase()),
                  )
                  .map((log) => (
                    <tr key={log._id} className="border-t">
                      <td className="p-2 whitespace-nowrap">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                      <td className="p-2">{log.actorName || "User"}</td>
                      <td className="p-2">{log.actorRole}</td>
                      <td className="p-2">{describeAction(log.action)}</td>
                      <td className="p-2">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[11px] sm:text-xs font-semibold ${
                            log.statusCode >= 200 && log.statusCode < 300
                              ? "bg-emerald-50 text-emerald-700"
                              : log.statusCode >= 400 && log.statusCode < 500
                                ? "bg-amber-50 text-amber-700"
                                : "bg-red-50 text-red-700"
                          }`}
                        >
                          {describeStatus(log.statusCode)}
                        </span>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
