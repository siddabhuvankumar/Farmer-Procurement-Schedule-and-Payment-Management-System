import React, { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../api/api";
import OperationsCenter from "./OperationsCenter";
import {
  LayoutDashboard,
  Users,
  MapPin,
  FileText,
  RefreshCw,
  Plus,
  Search,
  UserPlus,
  Pencil,
  X,
  Save,
  Trash2,
} from "lucide-react";

const officerRoles = [
  ["procurement_officer", "Procurement Officer"],
  ["reporting_officer", "Reporting Officer"],
  ["weighing_officer", "Weighing Officer"],
  ["grade_officer", "Grade / Quality Officer"],
  ["payment_officer", "Payment Officer"],
];

const emptyCentre = {
  name: "",
  code: "",
  address: "",
  contactPhone: "",
  district: "",
  state: "",
  dailyCapacity: 100,
  cropsAccepted: [],
  openTime: "08:00",
  closeTime: "17:00",
  active: true,
};
const emptyOfficer = {
  name: "",
  email: "",
  phone: "",
  role: "procurement_officer",
  centreId: "",
  status: "active",
};

export default function AdminDash() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const activeTab =
    new URLSearchParams(location.search).get("section") || "overview";
  // const [activeTab, setActiveTab] = useState("overview");
  const [centres, setCentres] = useState([]);
  const [officers, setOfficers] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [officerSearch, setOfficerSearch] = useState("");
  const [centreModal, setCentreModal] = useState(null);
  const [officerModal, setOfficerModal] = useState(null);

  const fetchAllData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [centresRes, officersRes, statsRes] = await Promise.all([
        api.get("/admin/centres"),
        api.get("/admin/officers"),
        api.get("/reports/summary"),
      ]);
      setCentres(centresRes.data.centres || []);
      setOfficers(
        (officersRes.data.officers || []).filter(
          (o) => o.role !== "admin" && o.role !== "super_admin",
        ),
      );
      setStats(statsRes.data || null);
    } catch (e) {
      setError(
        e.response?.data?.error ||
          "Unable to load organization dashboard data.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  useEffect(() => {
    const section = new URLSearchParams(location.search).get("section");
    if (!section) {
      navigate("/admin?section=overview", { replace: true });
    }
  }, [location.search, navigate]);

  async function createCentre(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(e.currentTarget);
    const payload = Object.fromEntries(form);
    payload.dailyCapacity = Number(payload.dailyCapacity);
    payload.cropsAccepted = [...form.getAll("cropsAccepted")];
    try {
      await api.post("/admin/centres", payload);
      setCentreModal(null);
      await fetchAllData();
    } catch (e) {
      setError(e.response?.data?.error || "Unable to create centre.");
    } finally {
      setBusy(false);
    }
  }

  async function saveCentre(e) {
    e.preventDefault();
    if (!centreModal) return;
    setBusy(true);
    setError("");
    try {
      await api.patch(`/admin/centres/${centreModal._id}`, {
        name: centreModal.name,
        code: centreModal.code,
        address: centreModal.address,
        contactPhone: centreModal.contactPhone,
        district: centreModal.district,
        state: centreModal.state,
        dailyCapacity: Number(centreModal.dailyCapacity),
        cropsAccepted: centreModal.cropsAccepted,
        openTime: centreModal.openTime,
        closeTime: centreModal.closeTime,
        active: centreModal.active,
      });
      setCentreModal(null);
      await fetchAllData();
    } catch (e) {
      setError(e.response?.data?.error || "Unable to update centre.");
    } finally {
      setBusy(false);
    }
  }

  async function createOfficer(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(e.currentTarget);
    const payload = Object.fromEntries(form);
    const centre = centres.find(
      (c) => String(c._id) === String(payload.centreId),
    );
    if (!centre) {
      setError("Select a valid procurement centre.");
      setBusy(false);
      return;
    }
    payload.password = centre.code;
    try {
      await api.post("/admin/officers", payload);
      e.currentTarget.reset();
    } catch (err) {
      setError(err.response?.data?.error || "Unable to create officer.");
    } finally {
      await fetchAllData();
      setBusy(false);
    }
  }

  async function saveOfficer(e) {
    e.preventDefault();
    if (!officerModal) return;
    setBusy(true);
    setError("");
    try {
      await api.patch(`/admin/officers/${officerModal._id}`, {
        name: officerModal.name,
        email: officerModal.email,
        phone: officerModal.phone,
        role: officerModal.role,
        centreId: officerModal.centreId,
        status: officerModal.status,
      });
      setOfficerModal(null);
      await fetchAllData();
    } catch (e) {
      setError(e.response?.data?.error || "Unable to update officer.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteOfficer(id) {
    if (!window.confirm("Delete this officer? This cannot be undone.")) return;
    setBusy(true);
    setError("");
    try {
      await api.delete(`/admin/officers/${id}`);
      await fetchAllData();
    } catch (e) {
      setError(e.response?.data?.error || "Unable to delete officer.");
    } finally {
      setBusy(false);
    }
  }

  const cropChoices = [
    "PADDY",
    "WHEAT",
    "COTTON",
    "MIRCHI",
    "MAIZE",
    "GROUNDNUT",
    "SOYBEAN",
    "TUR",
  ];
  const metric = stats?.summary || {};

  if (loading)
    return (
      <div className="min-h-[50vh] grid place-items-center">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary" />
      </div>
    );

  const filteredOfficers = officers.filter((o) => {
    const roleLabel = officerRoles.find((r) => r[0] === o.role)?.[1] || o.role;
    const haystack = `${o.name || ""} ${o.email || ""} ${o.phone || ""} ${
      o.centre?.name || ""
    } ${roleLabel} ${o.role || ""} ${o.status || ""}`.toLowerCase();
    return haystack.includes(officerSearch.toLowerCase());
  });

  return (
    <div className="space-y-5 sm:space-y-6 min-w-0">
      {/* ── Header ─────────────────────────────────────────────────── */}
      <header className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-black text-on-surface">
            Organization Control Panel
          </h1>
          <p className="text-xs sm:text-sm text-on-surface-variant">
            Manage centres, officers and organization operations.
          </p>
          <p className="text-xs text-outline mt-1 break-words">
            Organization:{" "}
            {user?.organization?.name ||
              user?.organizationName ||
              "Your organization"}
          </p>
        </div>
        <nav className="flex flex-wrap gap-2 bg-surface-container-lowest p-2 rounded-xl border border-outline-variant">
          {[
            ["overview", "Overview", LayoutDashboard],
            ["centres", "Centres", MapPin],
            ["officers", "Officers", Users],
            ["reports", "Operations", FileText],
          ].map(([key, label, Icon]) => (
            <button
              key={key}
              onClick={() => navigate(`/admin?section=${key}`)}
              className={`px-2.5 sm:px-3 py-2 rounded-lg text-xs sm:text-sm font-bold flex items-center gap-1.5 sm:gap-2 transition-colors ${
                activeTab === key
                  ? "bg-primary text-on-primary"
                  : "text-on-surface-variant hover:bg-surface-container"
              }`}
            >
              <Icon size={14} className="sm:w-4 sm:h-4" />
              {label}
            </button>
          ))}
        </nav>
      </header>

      {error && (
        <div
          role="alert"
          className="bg-error-container border border-error/30 text-on-error-container p-3 rounded-xl flex justify-between gap-3 text-xs sm:text-sm"
        >
          <span className="min-w-0 break-words">{error}</span>
          <button
            onClick={() => setError("")}
            aria-label="Dismiss"
            className="shrink-0"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* ── Overview ──────────────────────────────────────────────── */}
      {activeTab === "overview" && (
        <section className="space-y-4 sm:space-y-5">
          <div className="flex justify-end">
            <button
              onClick={fetchAllData}
              className="w-full sm:w-auto px-3 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest flex items-center justify-center gap-2 text-xs sm:text-sm text-on-surface font-semibold hover:bg-surface-container transition-colors"
            >
              <RefreshCw size={15} />
              Refresh statistics
            </button>
          </div>
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-2.5 sm:gap-3">
            {[
              [
                "Farmers with bookings",
                metric.totalFarmers ?? metric.farmerCount ?? "—",
              ],
              [
                "Active Centres",
                centres.filter((c) => c.active !== false).length,
              ],
              [
                "Procured Weight",
                `${Number(metric.actualWeightKg || 0).toLocaleString("en-IN")} kg`,
              ],
              [
                "Total Paid",
                `₹${Number(metric.totalPaid || 0).toLocaleString("en-IN")}`,
              ],
            ].map(([label, value]) => (
              <div
                key={label}
                className="bg-surface-container-lowest border border-outline-variant rounded-xl sm:rounded-2xl p-3 sm:p-5"
              >
                <p className="text-[11px] sm:text-xs text-on-surface-variant leading-tight">
                  {label}
                </p>
                <p className="text-base sm:text-xl font-black text-on-surface mt-1 sm:mt-2 break-words">
                  {value}
                </p>
              </div>
            ))}
          </div>
          <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl overflow-hidden">
            <div className="p-3 sm:p-4 border-b border-outline-variant font-bold text-sm sm:text-lg text-on-surface">
              Centre performance
            </div>
            <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
              <table className="w-full text-xs sm:text-sm min-w-[480px]">
                <thead className="bg-surface-container-low text-on-surface-variant">
                  <tr>
                    <th className="text-left p-2 sm:p-3">Centre</th>
                    <th className="p-2 sm:p-3">Bookings</th>
                    <th className="p-2 sm:p-3">Weight (kg)</th>
                    <th className="p-2 sm:p-3">Completed</th>
                  </tr>
                </thead>
                <tbody>
                  {(stats?.byCentre || []).map((c) => (
                    <tr
                      key={c.centreId}
                      className="border-t border-outline-variant"
                    >
                      <td className="p-2 sm:p-3 font-semibold text-on-surface">
                        {c.centreName}
                      </td>
                      <td className="p-2 sm:p-3 text-center">{c.bookings}</td>
                      <td className="p-2 sm:p-3 text-center">
                        {c.actualWeightKg}
                      </td>
                      <td className="p-2 sm:p-3 text-center">{c.completed}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* ── Centres ───────────────────────────────────────────────── */}
      {activeTab === "centres" && (
        <section className="grid grid-cols-1 xl:grid-cols-[360px_minmax(0,1fr)] gap-4 sm:gap-5">
          <form
            onSubmit={createCentre}
            className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-4 sm:p-5 space-y-3 h-fit"
          >
            <h2 className="font-bold text-base sm:text-lg text-on-surface flex items-center gap-2">
              <Plus size={18} className="text-primary shrink-0" />
              Add procurement centre
            </h2>
            <Field label="Centre name" name="name" required />
            <Field label="Centre code" name="code" required />
            <Field label="Address" name="address" />
            <Field label="Contact phone" name="contactPhone" />
            <div className="grid grid-cols-2 gap-2">
              <Field label="District" name="district" required />
              <Field label="State" name="state" defaultValue="Gujarat" />
            </div>
            <Field
              label="Daily capacity"
              name="dailyCapacity"
              type="number"
              defaultValue="100"
              required
            />
            <div>
              <label className="text-xs sm:text-sm font-bold text-on-surface-variant">
                Accepted crops
              </label>
              <div className="grid grid-cols-2 gap-2 mt-2">
                {cropChoices.map((c) => (
                  <label
                    key={c}
                    className="text-xs sm:text-sm text-on-surface flex gap-2 items-center"
                  >
                    <input
                      type="checkbox"
                      name="cropsAccepted"
                      value={c}
                      className="accent-primary"
                    />
                    {c}
                  </label>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Field
                label="Opens"
                name="openTime"
                type="time"
                defaultValue="08:00"
                required
              />
              <Field
                label="Closes"
                name="closeTime"
                type="time"
                defaultValue="17:00"
                required
              />
            </div>
            <button
              disabled={busy}
              className="w-full py-2.5 rounded-lg bg-primary text-on-primary font-bold text-sm disabled:opacity-50 hover:bg-primary-container transition-colors"
            >
              {busy ? "Saving…" : "Add Centre"}
            </button>
          </form>

          <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl overflow-hidden">
            <div className="p-3 sm:p-4 border-b border-outline-variant flex flex-col sm:flex-row sm:flex-wrap sm:justify-between gap-3 sm:items-center">
              <h2 className="font-bold text-base sm:text-lg text-on-surface">
                Managed centres ({centres.length})
              </h2>
              <div className="relative w-full sm:w-auto">
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-outline"
                />
                <input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search centres"
                  className="w-full sm:w-auto border border-outline-variant rounded-lg py-2 pl-8 pr-3 text-xs sm:text-sm bg-surface-container-lowest text-on-surface"
                />
              </div>
            </div>
            <div className="divide-y divide-outline-variant">
              {centres
                .filter((c) =>
                  `${c.name} ${c.code} ${c.district}`
                    .toLowerCase()
                    .includes(searchTerm.toLowerCase()),
                )
                .map((c) => (
                  <div
                    key={c._id}
                    className="p-3 sm:p-4 flex flex-col sm:flex-row sm:flex-wrap sm:justify-between gap-3 sm:items-center"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-on-surface text-sm sm:text-base break-words">
                        {c.name}{" "}
                        <span className="text-xs text-outline">({c.code})</span>
                      </p>
                      <p className="text-xs sm:text-sm text-on-surface-variant break-words">
                        {c.address || c.district} · Capacity {c.dailyCapacity} ·{" "}
                        {(c.cropsAccepted || []).join(", ")}
                      </p>
                      <span
                        className={`text-xs font-bold ${c.active === false ? "text-error" : "text-primary"}`}
                      >
                        {c.active === false ? "Inactive" : "Active"}
                      </span>
                    </div>
                    <button
                      onClick={() =>
                        setCentreModal({
                          ...c,
                          cropsAccepted: (c.cropsAccepted || [])
                            .flatMap((x) => String(x).split(","))
                            .map((x) => x.trim())
                            .filter(Boolean),
                        })
                      }
                      className="w-full sm:w-auto px-3 py-2 border border-outline-variant rounded-lg text-xs sm:text-sm text-on-surface font-bold flex items-center justify-center gap-2 hover:bg-surface-container transition-colors"
                    >
                      <Pencil size={14} />
                      Edit centre
                    </button>
                  </div>
                ))}
            </div>
          </div>
        </section>
      )}

      {/* ── Officers ──────────────────────────────────────────────── */}
      {activeTab === "officers" && (
        <section className="grid grid-cols-1 xl:grid-cols-[360px_minmax(0,1fr)] gap-4 sm:gap-5">
          <form
            onSubmit={createOfficer}
            className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-4 sm:p-5 space-y-3 h-fit"
          >
            <h2 className="font-bold text-base sm:text-lg text-on-surface flex items-center gap-2">
              <UserPlus size={18} className="text-primary shrink-0" />
              Add officer
            </h2>
            <Field label="Full name" name="name" required />
            <Field label="Email (optional)" name="email" type="email" />
            <Field label="Phone number" name="phone" required />
            <label className="block text-xs sm:text-sm font-bold text-on-surface-variant">
              Officer role
              <select
                name="role"
                className="mt-1 w-full border border-outline-variant rounded-lg p-2 bg-surface-container-lowest text-xs sm:text-sm text-on-surface"
              >
                {officerRoles.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs sm:text-sm font-bold text-on-surface-variant">
              Assigned centre
              <select
                name="centreId"
                required
                className="mt-1 w-full border border-outline-variant rounded-lg p-2 bg-surface-container-lowest text-xs sm:text-sm text-on-surface"
              >
                <option value="">Select centre</option>
                {centres.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <p className="text-xs text-on-surface-variant">
              Initial password is set to the selected centre code.
            </p>
            <button
              disabled={busy || !centres.length}
              className="w-full py-2.5 rounded-lg bg-primary text-on-primary font-bold text-sm disabled:opacity-50 hover:bg-primary-container transition-colors"
            >
              {busy ? "Creating…" : "Add Officer"}
            </button>
          </form>

          <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl overflow-hidden">
            <div className="p-3 sm:p-4 border-b border-outline-variant flex flex-col sm:flex-row sm:flex-wrap sm:justify-between gap-3 sm:items-center">
              <h2 className="font-bold text-base sm:text-lg text-on-surface">
                Organization officers ({officers.length})
              </h2>
              <div className="relative w-full sm:w-auto">
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-outline"
                />
                <input
                  value={officerSearch}
                  onChange={(e) => setOfficerSearch(e.target.value)}
                  placeholder="Search officers"
                  className="w-full sm:w-auto border border-outline-variant rounded-lg py-2 pl-8 pr-3 text-xs sm:text-sm bg-surface-container-lowest text-on-surface"
                />
              </div>
            </div>
            <div className="divide-y divide-outline-variant">
              {filteredOfficers.map((o) => (
                <div
                  key={o._id}
                  className="p-3 sm:p-4 flex flex-col sm:flex-row sm:flex-wrap sm:justify-between sm:items-center gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-on-surface text-sm sm:text-base break-words">
                      {o.name}
                    </p>
                    <p className="text-xs sm:text-sm text-on-surface-variant break-words">
                      {o.email || "No email"} · {o.phone} ·{" "}
                      {o.centre?.name || "No centre"}
                    </p>
                    <p className="text-xs text-outline">
                      {officerRoles.find((r) => r[0] === o.role)?.[1] || o.role}{" "}
                      · {o.status || "active"}
                    </p>
                  </div>
                  <div className="flex flex-col xs:flex-row sm:flex-row gap-2 w-full sm:w-auto">
                    <button
                      onClick={() =>
                        setOfficerModal({
                          ...o,
                          centreId: o.centre?._id || o.centre || "",
                        })
                      }
                      className="w-full sm:w-auto px-3 py-2 border border-outline-variant rounded-lg text-xs sm:text-sm text-on-surface font-bold flex items-center justify-center gap-2 hover:bg-surface-container transition-colors"
                    >
                      <Pencil size={14} />
                      Edit details
                    </button>
                    <button
                      onClick={() => deleteOfficer(o._id)}
                      disabled={busy}
                      className="w-full sm:w-auto px-3 py-2 border border-error/40 text-error rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50 hover:bg-error-container transition-colors"
                    >
                      <Trash2 size={14} />
                      Delete
                    </button>
                  </div>
                </div>
              ))}
              {officers.length > 0 && filteredOfficers.length === 0 && (
                <p className="p-4 text-xs sm:text-sm text-on-surface-variant">
                  No officers match "{officerSearch}".
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      {activeTab === "reports" && <OperationsCenter centres={centres} />}

      {/* ── Modals ────────────────────────────────────────────────── */}
      {centreModal && (
        <Modal
          title="Edit procurement centre"
          onClose={() => setCentreModal(null)}
        >
          <form onSubmit={saveCentre} className="space-y-3">
            <Field
              label="Centre name"
              value={centreModal.name}
              onChange={(v) => setCentreModal((s) => ({ ...s, name: v }))}
              required
            />
            <Field
              label="Centre code"
              value={centreModal.code}
              onChange={(v) => setCentreModal((s) => ({ ...s, code: v }))}
              required
            />
            <Field
              label="Address"
              value={centreModal.address || ""}
              onChange={(v) => setCentreModal((s) => ({ ...s, address: v }))}
            />
            <Field
              label="Contact phone"
              value={centreModal.contactPhone || ""}
              onChange={(v) =>
                setCentreModal((s) => ({ ...s, contactPhone: v }))
              }
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Field
                label="District"
                value={centreModal.district || ""}
                onChange={(v) => setCentreModal((s) => ({ ...s, district: v }))}
              />
              <Field
                label="State"
                value={centreModal.state || ""}
                onChange={(v) => setCentreModal((s) => ({ ...s, state: v }))}
              />
            </div>
            <Field
              label="Daily capacity"
              type="number"
              value={centreModal.dailyCapacity}
              onChange={(v) =>
                setCentreModal((s) => ({ ...s, dailyCapacity: v }))
              }
              required
            />
            <div>
              <p className="text-xs sm:text-sm font-bold text-on-surface-variant mb-2">
                Accepted crops
              </p>
              <div className="grid grid-cols-2 gap-2">
                {cropChoices.map((c) => (
                  <label
                    key={c}
                    className="text-xs sm:text-sm text-on-surface flex gap-2 items-center"
                  >
                    <input
                      type="checkbox"
                      checked={centreModal.cropsAccepted.includes(c)}
                      onChange={(e) =>
                        setCentreModal((s) => ({
                          ...s,
                          cropsAccepted: e.target.checked
                            ? [...s.cropsAccepted, c]
                            : s.cropsAccepted.filter((x) => x !== c),
                        }))
                      }
                      className="accent-primary"
                    />
                    {c}
                  </label>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Field
                label="Opens"
                type="time"
                value={centreModal.openTime || ""}
                onChange={(v) => setCentreModal((s) => ({ ...s, openTime: v }))}
              />
              <Field
                label="Closes"
                type="time"
                value={centreModal.closeTime || ""}
                onChange={(v) =>
                  setCentreModal((s) => ({ ...s, closeTime: v }))
                }
              />
            </div>
            <label className="flex gap-2 items-center text-xs sm:text-sm text-on-surface">
              <input
                type="checkbox"
                checked={centreModal.active !== false}
                onChange={(e) =>
                  setCentreModal((s) => ({ ...s, active: e.target.checked }))
                }
                className="accent-primary"
              />
              Centre active
            </label>
            <ModalActions busy={busy} onCancel={() => setCentreModal(null)} />
          </form>
        </Modal>
      )}

      {officerModal && (
        <Modal
          title="Edit officer details"
          onClose={() => setOfficerModal(null)}
        >
          <form onSubmit={saveOfficer} className="space-y-3">
            <Field
              label="Full name"
              value={officerModal.name || ""}
              onChange={(v) => setOfficerModal((s) => ({ ...s, name: v }))}
              required
            />
            <Field
              label="Email"
              type="email"
              value={officerModal.email || ""}
              onChange={(v) => setOfficerModal((s) => ({ ...s, email: v }))}
            />
            <Field
              label="Phone"
              value={officerModal.phone || ""}
              onChange={(v) => setOfficerModal((s) => ({ ...s, phone: v }))}
              required
            />
            <label className="block text-xs sm:text-sm font-bold text-on-surface-variant">
              Role
              <select
                value={officerModal.role}
                onChange={(e) =>
                  setOfficerModal((s) => ({ ...s, role: e.target.value }))
                }
                className="mt-1 w-full border border-outline-variant rounded-lg p-2 bg-surface-container-lowest text-xs sm:text-sm text-on-surface"
              >
                {officerRoles.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs sm:text-sm font-bold text-on-surface-variant">
              Assigned centre
              <select
                value={officerModal.centreId || ""}
                onChange={(e) =>
                  setOfficerModal((s) => ({ ...s, centreId: e.target.value }))
                }
                className="mt-1 w-full border border-outline-variant rounded-lg p-2 bg-surface-container-lowest text-xs sm:text-sm text-on-surface"
              >
                <option value="">No centre</option>
                {centres.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs sm:text-sm font-bold text-on-surface-variant">
              Account status
              <select
                value={officerModal.status || "active"}
                onChange={(e) =>
                  setOfficerModal((s) => ({ ...s, status: e.target.value }))
                }
                className="mt-1 w-full border border-outline-variant rounded-lg p-2 bg-surface-container-lowest text-xs sm:text-sm text-on-surface"
              >
                <option value="active">Active</option>
                <option value="rejected">Disabled</option>
              </select>
            </label>
            <ModalActions busy={busy} onCancel={() => setOfficerModal(null)} />
          </form>
        </Modal>
      )}
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────
   Field
   ──────────────────────────────────────────────────────────────── */
function Field({
  label,
  name,
  value,
  onChange,
  type = "text",
  required = false,
  defaultValue,
}) {
  return (
    <label className="block text-xs sm:text-sm font-bold text-on-surface-variant">
      {label}
      <input
        name={name}
        type={type}
        required={required}
        value={value}
        defaultValue={value === undefined ? defaultValue : undefined}
        onChange={onChange ? (e) => onChange(e.target.value) : undefined}
        className="mt-1 w-full border border-outline-variant rounded-lg p-2.5 text-xs sm:text-sm font-normal bg-surface-container-lowest text-on-surface"
      />
    </label>
  );
}

/* ────────────────────────────────────────────────────────────────
   Modal
   ──────────────────────────────────────────────────────────────── */
function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 bg-on-background/50 p-3 sm:p-6 grid place-items-center">
      <div className="bg-surface-container-lowest w-full max-w-2xl max-h-[95vh] sm:max-h-[92vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        <div className="p-3 sm:p-4 border-b border-outline-variant flex justify-between items-center shrink-0">
          <h2 className="font-bold text-base sm:text-lg text-on-surface truncate">
            {title}
          </h2>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-surface-container text-on-surface-variant transition-colors shrink-0"
          >
            <X size={18} />
          </button>
        </div>
        <div className="p-4 sm:p-5 overflow-y-auto min-h-0 flex-1">
          {children}
        </div>
      </div>
    </div>
  );
}

/* ────────────────────────────────────────────────────────────────
   ModalActions
   ──────────────────────────────────────────────────────────────── */
function ModalActions({ busy, onCancel }) {
  return (
    <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-3 border-t border-outline-variant">
      <button
        type="button"
        onClick={onCancel}
        className="w-full sm:w-auto px-4 py-2 border border-outline-variant rounded-lg text-sm text-on-surface font-semibold hover:bg-surface-container transition-colors"
      >
        Cancel
      </button>
      <button
        disabled={busy}
        className="w-full sm:w-auto px-4 py-2 bg-primary text-on-primary rounded-lg flex items-center justify-center gap-2 text-sm font-semibold disabled:opacity-50 hover:bg-primary-container transition-colors"
      >
        <Save size={15} />
        {busy ? "Saving…" : "Save changes"}
      </button>
    </div>
  );
}
