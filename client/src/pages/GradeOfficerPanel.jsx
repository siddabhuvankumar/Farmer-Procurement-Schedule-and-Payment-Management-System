import React, { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Award,
  CheckCircle2,
  History,
  RefreshCw,
  Search,
  ShieldCheck,
} from "lucide-react";
import api from "../api/api";

export default function GradeOfficerPanel() {
  const [items, setItems] = useState([]);
  const [history, setHistory] = useState([]);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [grade, setGrade] = useState("A");
  const [moisture, setMoisture] = useState("");
  const [result, setResult] = useState("ACCEPTED");
  const [remarks, setRemarks] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [pending, past] = await Promise.all([
        api.get("/quality/pending"),
        api.get("/quality/history"),
      ]);
      setItems(pending.data.procurements || []);
      setHistory(past.data.procurements || []);
    } catch (err) {
      setError(err.response?.data?.error || "Unable to load quality worklist.");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const filtered = items.filter((item) =>
    `${item.farmer?.name || ""} ${item.crop || ""} ${item.booking?._id || ""}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  function openGrade(item) {
    setSelected(item);
    setGrade("A");
    setMoisture("");
    setResult("ACCEPTED");
    setRemarks("");
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await api.post("/quality/grade", {
        procurementId: selected._id,
        qualityGrade: grade,
        moisture: Number(moisture),
        qualityResult: result,
        qualityRemarks: remarks,
      });
      setMessage(response.data.message || "Quality assessment saved.");
      setSelected(null);
      await load();
    } catch (err) {
      setError(
        err.response?.data?.error || "Could not save quality assessment.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-secondary">
            Grade / Quality Officer
          </p>
          <h1 className="mt-1 text-xl sm:text-2xl lg:text-3xl font-bold text-on-surface">
            Crop Quality Inspection
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-on-surface-variant">
            Inspect weighed crops, record moisture and grade, then accept or
            reject.
          </p>
        </div>
        <button
          onClick={load}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-outline-variant bg-surface-container-lowest px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold text-on-surface hover:bg-surface-container transition-colors"
        >
          <RefreshCw size={15} className="sm:w-4 sm:h-4" /> Refresh
        </button>
      </div>

      {error && (
        <div className="flex gap-2 rounded-xl border border-error/30 bg-error-container p-3 text-xs sm:text-sm text-on-error-container">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span className="min-w-0 break-words">{error}</span>
        </div>
      )}
      {message && (
        <div className="flex gap-2 rounded-xl border border-primary/30 bg-primary-fixed p-3 text-xs sm:text-sm text-on-primary-fixed-variant">
          <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
          <span className="min-w-0 break-words">{message}</span>
        </div>
      )}

      <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-3">
        <Metric
          icon={<Award />}
          label="Awaiting inspection"
          value={items.length}
          tone="secondary"
        />
        <Metric
          icon={<ShieldCheck />}
          label="Reviewed records"
          value={history.length}
          tone="primary"
        />
        <Metric
          icon={<CheckCircle2 />}
          label="Accepted in history"
          value={history.filter((x) => x.qualityResult === "ACCEPTED").length}
          tone="tertiary"
        />
      </div>

      <section className="overflow-hidden rounded-2xl border border-outline-variant bg-surface-container-lowest shadow-sm">
        <div className="flex flex-col gap-3 border-b border-outline-variant p-3 sm:p-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h2 className="font-bold text-sm sm:text-lg text-on-surface">
              Awaiting quality inspection
            </h2>
            <p className="text-xs sm:text-sm text-on-surface-variant">
              Only completed weighing records are shown.
            </p>
          </div>
          <div className="relative w-full sm:w-auto">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 text-outline"
              size={16}
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search farmer or crop"
              className="w-full sm:w-auto rounded-lg border border-outline-variant bg-surface-container-lowest py-2 pl-9 pr-3 text-xs sm:text-sm text-on-surface"
            />
          </div>
        </div>
        {loading ? (
          <div className="p-8 sm:p-10 text-center text-xs sm:text-sm text-on-surface-variant">
            Loading quality worklist…
          </div>
        ) : filtered.length === 0 ? (
          <Empty text="No weighed crops are waiting for quality inspection." />
        ) : (
          <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
            <table className="w-full min-w-[680px] text-left text-xs sm:text-sm">
              <thead className="bg-surface-container-low uppercase text-on-surface-variant">
                <tr>
                  <th className="p-2.5 sm:p-4">Farmer</th>
                  <th className="p-2.5 sm:p-4">Crop</th>
                  <th className="p-2.5 sm:p-4">Actual weight</th>
                  <th className="p-2.5 sm:p-4">Weighed at</th>
                  <th className="p-2.5 sm:p-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {filtered.map((item) => (
                  <tr key={item._id}>
                    <td className="p-2.5 sm:p-4">
                      <div className="font-semibold text-on-surface">
                        {item.farmer?.name || "—"}
                      </div>
                      <div className="text-[11px] sm:text-xs text-on-surface-variant">
                        {item.farmer?.phone || ""}
                      </div>
                    </td>
                    <td className="p-2.5 sm:p-4 text-on-surface">
                      {item.crop}
                    </td>
                    <td className="p-2.5 sm:p-4 font-bold text-on-surface">
                      {item.actualWeight} kg
                    </td>
                    <td className="p-2.5 sm:p-4 text-on-surface">
                      {item.weightRecordedAt
                        ? new Date(item.weightRecordedAt).toLocaleString(
                            "en-IN",
                          )
                        : "—"}
                    </td>
                    <td className="p-2.5 sm:p-4 text-right">
                      <button
                        onClick={() => openGrade(item)}
                        className="rounded-lg bg-secondary-container px-3 py-2 text-[11px] sm:text-xs font-bold text-on-secondary-fixed hover:brightness-95 transition"
                      >
                        Inspect quality
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="overflow-hidden rounded-2xl border border-outline-variant bg-surface-container-lowest shadow-sm">
        <div className="flex items-center gap-2 border-b border-outline-variant p-3 sm:p-5">
          <History size={16} className="text-outline shrink-0" />
          <div className="min-w-0">
            <h2 className="font-bold text-sm sm:text-lg text-on-surface">
              Quality inspection history
            </h2>
            <p className="text-xs sm:text-sm text-on-surface-variant">
              Latest accepted and rejected inspections.
            </p>
          </div>
        </div>
        {history.length === 0 ? (
          <Empty text="No quality inspections have been completed yet." />
        ) : (
          <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
            <table className="w-full min-w-[680px] text-left text-xs sm:text-sm">
              <thead className="bg-surface-container-low uppercase text-on-surface-variant">
                <tr>
                  <th className="p-2.5 sm:p-4">Farmer</th>
                  <th className="p-2.5 sm:p-4">Crop</th>
                  <th className="p-2.5 sm:p-4">Weight</th>
                  <th className="p-2.5 sm:p-4">Grade</th>
                  <th className="p-2.5 sm:p-4">Moisture</th>
                  <th className="p-2.5 sm:p-4">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {history.map((item) => (
                  <tr key={item._id}>
                    <td className="p-2.5 sm:p-4 font-semibold text-on-surface">
                      {item.farmer?.name || "—"}
                    </td>
                    <td className="p-2.5 sm:p-4 text-on-surface">
                      {item.booking?.crop || item.crop}
                    </td>
                    <td className="p-2.5 sm:p-4 text-on-surface">
                      {item.actualWeight} kg
                    </td>
                    <td className="p-2.5 sm:p-4 text-on-surface">
                      {item.qualityGrade || "—"}
                    </td>
                    <td className="p-2.5 sm:p-4 text-on-surface">
                      {item.moisture ?? "—"}%
                    </td>
                    <td className="p-2.5 sm:p-4">
                      <Result value={item.qualityResult} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-on-background/60 p-3 sm:p-4">
          <form
            onSubmit={submit}
            className="w-full max-w-lg max-h-[95vh] overflow-y-auto space-y-4 sm:space-y-5 rounded-2xl bg-surface-container-lowest p-4 sm:p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-semibold text-secondary">
                  Quality inspection
                </p>
                <h2 className="mt-1 text-base sm:text-xl font-bold text-on-surface break-words">
                  {selected.farmer?.name || "Farmer"} · {selected.crop}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="px-2 text-outline hover:text-on-surface transition-colors shrink-0"
              >
                ✕
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-surface-container p-3 sm:p-4 text-xs sm:text-sm text-on-surface">
              <p className="break-words">
                <strong>Actual weight:</strong>
                <br />
                {selected.actualWeight} kg
              </p>
              <p className="break-words">
                <strong>Expected:</strong>
                <br />
                {selected.booking?.expectedQtyKg ?? "—"} kg
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <label className="text-xs sm:text-sm font-semibold text-on-surface">
                Quality grade
                <select
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2.5 text-xs sm:text-sm text-on-surface"
                >
                  <option value="A">Grade A</option>
                  <option value="B">Grade B</option>
                  <option value="C">Grade C</option>
                </select>
              </label>
              <label className="text-xs sm:text-sm font-semibold text-on-surface">
                Moisture (%)
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  required
                  value={moisture}
                  onChange={(e) => setMoisture(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2.5 text-xs sm:text-sm text-on-surface"
                  placeholder="e.g. 12.5"
                />
              </label>
            </div>
            <label className="block text-xs sm:text-sm font-semibold text-on-surface">
              Inspection result
              <select
                value={result}
                onChange={(e) => setResult(e.target.value)}
                className="mt-1 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2.5 text-xs sm:text-sm text-on-surface"
              >
                <option value="ACCEPTED">
                  Accepted – eligible for payment
                </option>
                <option value="REJECTED">Rejected – no payment</option>
              </select>
            </label>
            <label className="block text-xs sm:text-sm font-semibold text-on-surface">
              Remarks
              <textarea
                rows="3"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                className="mt-1 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2.5 text-xs sm:text-sm text-on-surface"
                placeholder="Optional inspection remarks"
              />
            </label>
            {result === "REJECTED" && (
              <p className="rounded-lg bg-error-container p-3 text-xs sm:text-sm text-on-error-container">
                Rejected crops will be closed and will not appear in the Payment
                Officer worklist.
              </p>
            )}
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="w-full sm:w-auto rounded-lg border border-outline-variant px-4 py-2 text-xs sm:text-sm font-semibold text-on-surface hover:bg-surface-container transition-colors"
              >
                Cancel
              </button>
              <button
                disabled={saving}
                className="w-full sm:w-auto rounded-lg bg-secondary-container px-4 py-2 text-xs sm:text-sm font-bold text-on-secondary-fixed disabled:opacity-50 hover:brightness-95 transition"
              >
                {saving ? "Saving…" : "Save quality decision"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function Metric({ icon, label, value, tone = "primary" }) {
  const tones = {
    primary: "bg-primary-fixed text-on-primary-fixed-variant",
    secondary: "bg-secondary-fixed text-on-secondary-fixed-variant",
    tertiary: "bg-tertiary-fixed text-on-tertiary-fixed-variant",
  };
  return (
    <div className="flex items-center gap-3 rounded-xl border border-outline-variant bg-surface-container-lowest p-3 sm:p-4">
      <div className={`rounded-lg p-2.5 sm:p-3 ${tones[tone]} shrink-0`}>
        {React.cloneElement(icon, { size: 18 })}
      </div>
      <div className="min-w-0">
        <p className="text-[11px] sm:text-xs text-on-surface-variant leading-tight">
          {label}
        </p>
        <p className="text-lg sm:text-2xl font-bold text-on-surface break-words">
          {value}
        </p>
      </div>
    </div>
  );
}
function Empty({ text }) {
  return (
    <div className="p-8 sm:p-10 text-center text-xs sm:text-sm text-on-surface-variant">
      {text}
    </div>
  );
}
function Result({ value }) {
  const ok = value === "ACCEPTED";
  return (
    <span
      className={`rounded-full px-2 sm:px-2.5 py-0.5 sm:py-1 text-[11px] sm:text-xs font-bold ${
        ok
          ? "bg-primary-fixed text-on-primary-fixed-variant"
          : "bg-error-container text-on-error-container"
      }`}
    >
      {value || "—"}
    </span>
  );
}
