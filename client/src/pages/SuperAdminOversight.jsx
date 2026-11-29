import React, { useEffect, useMemo, useState } from "react";
import {
  Bell,
  ClipboardList,
  FileSpreadsheet,
  RefreshCw,
  Download,
} from "lucide-react";
import api from "../api/api";

const ACTION_LABELS = [
  [/^POST\s+\/api\/admin\/officers\/?$/i, "Created a new officer"],
  [/^PATCH\s+\/api\/admin\/officers\/:[^/]+$/i, "Updated officer details"],
  [/^DELETE\s+\/api\/admin\/officers\/:[^/]+$/i, "Deleted an officer"],
  [/^POST\s+\/api\/admin\/centres\/?$/i, "Created a procurement centre"],
  [/^PATCH\s+\/api\/admin\/centres\/:[^/]+$/i, "Updated centre details"],
  [/^DELETE\s+\/api\/admin\/centres\/:[^/]+$/i, "Deleted a procurement centre"],
  [
    /^PATCH\s+\/api\/admin\/organizations\/:[^/]+\/status$/i,
    "Changed organization status",
  ],
  [
    /^PATCH\s+\/api\/admin\/organizations\/:[^/]+\/block$/i,
    "Blocked an organization",
  ],
  [
    /^PATCH\s+\/api\/admin\/organizations\/:[^/]+\/unblock$/i,
    "Unblocked an organization",
  ],
  [
    /^DELETE\s+\/api\/admin\/organizations\/:[^/]+$/i,
    "Deleted an organization",
  ],
  [/^POST\s+\/api\/reports\/generate\/?$/i, "Generated a report"],
  [/^GET\s+\/api\/reports\/summary\/?$/i, "Viewed procurement report"],
  [/^GET\s+\/api\/reports\/history\/?$/i, "Viewed saved reports"],
  [/^POST\s+\/api\/reporting\/report\/?$/i, "Reported a farmer arrival"],
  [/^POST\s+\/api\/reporting\/:[^/]+\/no-show$/i, "Marked a farmer as no-show"],
  [/^POST\s+\/api\/slots\/officer\/generate\/?$/i, "Generated farmer slots"],
  [/^PATCH\s+\/api\/slots\/officer\/:[^/]+\/status$/i, "Changed a slot status"],
  [/^POST\s+\/api\/weighing\/weigh\/?$/i, "Recorded a weighment"],
  [/^POST\s+\/api\/quality\/grade\/?$/i, "Graded a lot"],
  [/^POST\s+\/api\/payments\/process\/?$/i, "Processed a payment"],
  [/^POST\s+\/api\/messages\/?$/i, "Sent an announcement"],
  [/^PATCH\s+\/api\/messages\/:[^/]+$/i, "Edited an announcement"],
  [/^DELETE\s+\/api\/messages\/:[^/]+$/i, "Deleted an announcement"],
  [
    /^PATCH\s+\/api\/notifications\/:[^/]+\/read$/i,
    "Marked a notification as read",
  ],
  [
    /^PATCH\s+\/api\/notifications\/read-all\/?$/i,
    "Marked all notifications as read",
  ],
  [/^POST\s+\/api\/bookings\/?$/i, "Booked a procurement slot"],
  [/^POST\s+\/api\/bookings\/:[^/]+\/cancel$/i, "Cancelled a booking"],
  [/^POST\s+\/api\/bookings\/:[^/]+\/reschedule$/i, "Rescheduled a booking"],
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
  if (code === 409) return "Conflict";
  if (code === 422) return "Validation failed";
  if (code >= 500) return "Server error";
  return String(code);
}

function statusTone(code) {
  if (code == null) return "bg-surface-container-high text-on-surface-variant";
  if (code >= 200 && code < 300)
    return "bg-primary-fixed text-on-primary-fixed-variant";
  if (code >= 400 && code < 500)
    return "bg-secondary-fixed text-on-secondary-fixed-variant";
  return "bg-error-container text-on-error-container";
}

const today = new Date().toLocaleDateString("en-CA");
const number = (value) => Number(value || 0).toLocaleString("en-IN");

export default function SuperAdminOversight({ organizations = [] }) {
  const [tab, setTab] = useState("reports");
  const [filters, setFilters] = useState({
    organizationId: "",
    centreId: "",
    from: today,
    to: today,
  });
  const [report, setReport] = useState(null);
  const [centres, setCentres] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [audit, setAudit] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const params = useMemo(
    () => Object.fromEntries(Object.entries(filters).filter(([, v]) => v)),
    [filters],
  );

  async function loadReport() {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/reports/summary", { params });
      setReport(data);
      setCentres(data.centres || []);
    } catch (e) {
      setError(
        e.response?.data?.error || "Unable to load organization reports.",
      );
    } finally {
      setLoading(false);
    }
  }
  async function loadNotifications() {
    setError("");
    try {
      const { data } = await api.get("/notifications/oversight", {
        params: {
          organizationId: filters.organizationId || undefined,
          centreId: filters.centreId || undefined,
          from: filters.from || undefined,
          to: filters.to || undefined,
          limit: 200,
        },
      });
      setNotifications(data.notifications || []);
    } catch (e) {
      setError(
        e.response?.data?.error || "Unable to load notification history.",
      );
    }
  }
  async function loadAudit() {
    setError("");
    try {
      const { data } = await api.get("/audit", {
        params: {
          organizationId: filters.organizationId || undefined,
          centreId: filters.centreId || undefined,
          from: filters.from || undefined,
          to: filters.to || undefined,
          limit: 300,
        },
      });
      setAudit(data.logs || []);
    } catch (e) {
      setError(e.response?.data?.error || "Unable to load audit history.");
    }
  }
  useEffect(() => {
    if (tab === "reports") loadReport();
    if (tab === "notifications") loadNotifications();
    if (tab === "audit") loadAudit();
  }, [tab]);

  function exportCsv() {
    if (!report) return;
    const rows = [["Metric", "Value"], ...Object.entries(report.summary || {})];
    rows.push(
      [],
      ["Crop", "Transactions", "Actual weight (kg)", "Accepted", "Rejected"],
    );
    (report.byCrop || []).forEach((row) =>
      rows.push([
        row.crop,
        row.transactions,
        row.actualWeightKg,
        row.accepted,
        row.rejected,
      ]),
    );
    rows.push([], ["Centre", "Bookings", "Actual weight (kg)", "Completed"]);
    (report.byCentre || []).forEach((row) =>
      rows.push([
        row.centreName,
        row.bookings,
        row.actualWeightKg,
        row.completed,
      ]),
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
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `system-procurement-report-${today}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  const summary = report?.summary || {};
  const metrics = [
    ["Bookings", summary.totalBookings],
    ["Expected quantity (kg)", summary.expectedQuantityKg],
    ["Actual procurement (kg)", summary.actualWeightKg],
    ["Accepted lots", summary.accepted],
    ["Rejected lots", summary.rejected],
    ["Paid amount (₹)", summary.totalPaid],
    ["Pending payments", summary.pendingPayments],
    ["Cancelled bookings", summary.cancelled],
  ];
  const tabs = [
    ["reports", "Reports", FileSpreadsheet],
    ["notifications", "Notifications", Bell],
    ["audit", "Audit history", ClipboardList],
  ];

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map(([key, label, Icon]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 sm:gap-2 transition-colors ${
              tab === key
                ? "bg-primary text-on-primary"
                : "bg-surface-container-lowest border border-outline-variant text-on-surface-variant hover:bg-surface-container"
            }`}
          >
            <Icon size={14} className="sm:w-4 sm:h-4" />
            {label}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-3 sm:p-4 grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-end gap-3">
        <label className="text-xs sm:text-sm font-bold text-on-surface-variant">
          Organization
          <select
            value={filters.organizationId}
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                organizationId: e.target.value,
                centreId: "",
              }))
            }
            className="block mt-1 w-full lg:min-w-52 p-2 border border-outline-variant rounded-lg bg-surface-container-lowest text-xs sm:text-sm text-on-surface"
          >
            <option value="">All organizations</option>
            {organizations.map((org) => (
              <option key={org._id} value={org._id}>
                {org.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs sm:text-sm font-bold text-on-surface-variant">
          Centre
          <select
            value={filters.centreId}
            onChange={(e) =>
              setFilters((f) => ({ ...f, centreId: e.target.value }))
            }
            className="block mt-1 w-full lg:min-w-44 p-2 border border-outline-variant rounded-lg bg-surface-container-lowest text-xs sm:text-sm text-on-surface"
          >
            <option value="">All centres</option>
            {centres
              .filter(
                (c) =>
                  !filters.organizationId ||
                  String(c.organizationId) === String(filters.organizationId),
              )
              .map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
          </select>
        </label>
        <label className="text-xs sm:text-sm font-bold text-on-surface-variant">
          From
          <input
            type="date"
            value={filters.from}
            onChange={(e) =>
              setFilters((f) => ({ ...f, from: e.target.value }))
            }
            className="block mt-1 w-full lg:w-auto p-2 border border-outline-variant rounded-lg bg-surface-container-lowest text-xs sm:text-sm text-on-surface"
          />
        </label>
        <label className="text-xs sm:text-sm font-bold text-on-surface-variant">
          To
          <input
            type="date"
            value={filters.to}
            onChange={(e) => setFilters((f) => ({ ...f, to: e.target.value }))}
            className="block mt-1 w-full lg:w-auto p-2 border border-outline-variant rounded-lg bg-surface-container-lowest text-xs sm:text-sm text-on-surface"
          />
        </label>
        <button
          onClick={() =>
            tab === "reports"
              ? loadReport()
              : tab === "audit"
                ? loadAudit()
                : loadNotifications()
          }
          className="col-span-1 sm:col-span-2 lg:col-span-1 w-full lg:w-auto px-4 py-2.5 bg-primary text-on-primary rounded-lg flex items-center justify-center gap-2 text-xs sm:text-sm font-bold hover:bg-primary-container transition-colors"
        >
          <RefreshCw size={15} />
          Apply filters
        </button>
      </div>

      {error && (
        <div className="bg-error-container text-on-error-container border border-error/30 rounded-xl p-3 text-xs sm:text-sm">
          {error}
        </div>
      )}

      {/* Reports */}
      {tab === "reports" && (
        <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-4 sm:p-5 space-y-4 sm:space-y-5">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
            <h3 className="font-bold text-sm sm:text-lg text-on-surface">
              Organization-wide procurement summary
            </h3>
            <button
              onClick={exportCsv}
              disabled={!report}
              className="w-full sm:w-auto px-3 py-2 border border-outline-variant rounded-lg flex items-center justify-center gap-2 text-xs sm:text-sm text-on-surface hover:bg-surface-container disabled:opacity-40 transition-colors"
            >
              <Download size={15} />
              Export CSV
            </button>
          </div>
          {loading ? (
            <p className="text-xs sm:text-sm text-on-surface-variant">
              Loading reports…
            </p>
          ) : (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
                {metrics.map(([label, value]) => (
                  <div
                    key={label}
                    className="bg-surface-container-low border border-outline-variant rounded-xl p-3 sm:p-4"
                  >
                    <p className="text-[11px] sm:text-xs text-on-surface-variant leading-tight">
                      {label}
                    </p>
                    <p className="text-lg sm:text-2xl font-black text-on-surface mt-1">
                      {number(value)}
                    </p>
                  </div>
                ))}
              </div>
              <div className="grid lg:grid-cols-2 gap-4 sm:gap-5">
                <div>
                  <h4 className="font-bold text-sm sm:text-base text-on-surface mb-2">
                    Crop-wise procurement
                  </h4>
                  <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
                    <table className="w-full text-xs sm:text-sm min-w-[420px]">
                      <thead>
                        <tr className="text-left text-on-surface-variant">
                          <th className="p-2">Crop</th>
                          <th className="p-2">Weight kg</th>
                          <th className="p-2">Accepted</th>
                          <th className="p-2">Rejected</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(report?.byCrop || []).map((row) => (
                          <tr
                            key={row.crop}
                            className="border-t border-outline-variant"
                          >
                            <td className="p-2 text-on-surface">{row.crop}</td>
                            <td className="p-2 text-on-surface">
                              {number(row.actualWeightKg)}
                            </td>
                            <td className="p-2 text-on-surface">
                              {row.accepted}
                            </td>
                            <td className="p-2 text-on-surface">
                              {row.rejected}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
                <div>
                  <h4 className="font-bold text-sm sm:text-base text-on-surface mb-2">
                    Centre-wise performance
                  </h4>
                  <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
                    <table className="w-full text-xs sm:text-sm min-w-[420px]">
                      <thead>
                        <tr className="text-left text-on-surface-variant">
                          <th className="p-2">Centre</th>
                          <th className="p-2">Bookings</th>
                          <th className="p-2">Weight kg</th>
                          <th className="p-2">Done</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(report?.byCentre || []).map((row) => (
                          <tr
                            key={row.centreId}
                            className="border-t border-outline-variant"
                          >
                            <td className="p-2 text-on-surface">
                              {row.centreName}
                            </td>
                            <td className="p-2 text-on-surface">
                              {row.bookings}
                            </td>
                            <td className="p-2 text-on-surface">
                              {number(row.actualWeightKg)}
                            </td>
                            <td className="p-2 text-on-surface">
                              {row.completed}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </>
          )}
        </section>
      )}

      {/* Notifications */}
      {tab === "notifications" && (
        <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1 sm:gap-0 mb-3 sm:mb-4">
            <h3 className="font-bold text-sm sm:text-lg text-on-surface">
              System notification history
            </h3>
            <span className="text-xs text-on-surface-variant">
              Read-only oversight
            </span>
          </div>
          {notifications.length === 0 ? (
            <p className="text-xs sm:text-sm text-on-surface-variant">
              No notifications found for this filter.
            </p>
          ) : (
            notifications.map((n) => (
              <div
                key={n._id}
                className="border-b border-outline-variant py-3 last:border-0"
              >
                <div className="flex flex-wrap justify-between gap-1 sm:gap-2">
                  <p className="font-semibold text-xs sm:text-sm text-on-surface break-words">
                    {n.title}
                  </p>
                  <span className="text-[11px] sm:text-xs text-outline shrink-0">
                    {new Date(n.createdAt).toLocaleString()}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-on-surface-variant break-words">
                  {n.message}
                </p>
                <p className="text-[11px] sm:text-xs text-outline mt-1 break-words">
                  Recipient: {n.userId?.name || "Unknown"}{" "}
                  {n.userId?.role ? `(${n.userId.role})` : ""} · {n.type}
                </p>
              </div>
            ))
          )}
        </section>
      )}

      {/* Audit */}
      {tab === "audit" && (
        <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1 sm:gap-0 mb-3 sm:mb-4">
            <h3 className="font-bold text-sm sm:text-lg text-on-surface">
              Append-only activity history
            </h3>
            <span className="text-xs text-on-surface-variant">
              Read-only oversight
            </span>
          </div>
          <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
            <table className="w-full text-xs sm:text-sm min-w-[720px]">
              <thead>
                <tr className="text-left text-on-surface-variant">
                  <th className="p-2">Time</th>
                  <th className="p-2">Organization</th>
                  <th className="p-2">User</th>
                  <th className="p-2">Role</th>
                  <th className="p-2">Action</th>
                  <th className="p-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {audit.map((log) => (
                  <tr key={log._id} className="border-t border-outline-variant">
                    <td className="p-2 whitespace-nowrap text-on-surface">
                      {new Date(log.createdAt).toLocaleString("en-IN")}
                    </td>
                    <td className="p-2 text-on-surface">
                      {log.organizationName || (
                        <span className="text-outline italic">—</span>
                      )}
                    </td>
                    <td className="p-2 text-on-surface">
                      {log.actorName || "User"}
                    </td>
                    <td className="p-2 text-on-surface-variant">
                      <span className="rounded-full bg-surface-container-high px-2 py-0.5 text-[11px] sm:text-xs font-bold uppercase">
                        {String(log.actorRole || "").replaceAll("_", " ")}
                      </span>
                    </td>
                    <td className="p-2 text-on-surface">
                      {describeAction(log.action)}
                    </td>
                    <td className="p-2">
                      <span
                        className={`inline-block rounded-full px-2 sm:px-2.5 py-0.5 sm:py-1 text-[11px] sm:text-xs font-bold ${statusTone(log.statusCode)}`}
                        title={
                          log.statusCode != null ? `HTTP ${log.statusCode}` : ""
                        }
                      >
                        {describeStatus(log.statusCode)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {audit.length === 0 && (
              <p className="p-4 text-xs sm:text-sm text-on-surface-variant">
                No audit events found for this filter.
              </p>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
