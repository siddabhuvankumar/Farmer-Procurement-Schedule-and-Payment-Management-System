import React, { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  RefreshCw,
  Scale,
  Search,
  History,
} from "lucide-react";
import api from "../api/api";

function todayIST() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export default function WeighingOfficerPanel() {
  const [date, setDate] = useState(todayIST());
  const [tokens, setTokens] = useState([]);
  const [history, setHistory] = useState([]);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [weight, setWeight] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [pending, past] = await Promise.all([
        api.get("/weighing/pending", { params: { date } }),
        api.get("/weighing/history"),
      ]);
      setTokens(pending.data.tokens || []);
      setHistory(past.data.procurements || []);
    } catch (err) {
      setError(
        err.response?.data?.error || "Unable to load the weighing worklist.",
      );
      setTokens([]);
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = tokens.filter((token) => {
    const farmer = token.farmerId?.name || "";
    const number = token.tokenNumber || "";
    const crop = token.bookingId?.crop || "";
    const term = search.toLowerCase();
    return (
      farmer.toLowerCase().includes(term) ||
      number.toLowerCase().includes(term) ||
      crop.toLowerCase().includes(term)
    );
  });

  async function submitWeight(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await api.post("/weighing/weigh", {
        tokenId: selected._id,
        actualWeight: Number(weight),
      });
      setMessage(response.data.message || "Weight recorded successfully.");
      setSelected(null);
      setWeight("");
      await load();
    } catch (err) {
      setError(err.response?.data?.error || "Could not save actual weight.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-tertiary">
            Weighing Officer
          </p>
          <h1 className="mt-1 text-xl sm:text-2xl lg:text-3xl font-bold text-on-surface">
            Crop Weighing Desk
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-on-surface-variant">
            Record the verified actual weight for farmers reported at your
            centre.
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
        <Summary
          icon={<Scale />}
          label="Awaiting weighing"
          value={tokens.length}
          tone="tertiary"
        />
        <Summary
          icon={<CheckCircle2 />}
          label="Weighed records"
          value={history.length}
          tone="primary"
        />
        <Summary
          icon={<Clock3 />}
          label="Selected work date"
          value={date}
          tone="secondary"
        />
      </div>

      <section className="overflow-hidden rounded-2xl border border-outline-variant bg-surface-container-lowest shadow-sm">
        <div className="flex flex-col gap-3 border-b border-outline-variant p-3 sm:p-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h2 className="font-bold text-sm sm:text-lg text-on-surface">
              Farmers awaiting weighing
            </h2>
            <p className="text-xs sm:text-sm text-on-surface-variant">
              Only queue tokens issued after physical reporting appear here.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            <label className="text-xs sm:text-sm font-semibold text-on-surface-variant">
              Reported date
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 block w-full sm:w-auto rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-xs sm:text-sm text-on-surface"
              />
            </label>
            <div className="relative self-stretch sm:self-end">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 text-outline"
                size={16}
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search farmer, crop, token"
                className="w-full sm:w-auto rounded-lg border border-outline-variant bg-surface-container-lowest py-2 pl-9 pr-3 text-xs sm:text-sm text-on-surface"
              />
            </div>
          </div>
        </div>
        {loading ? (
          <p className="p-8 sm:p-10 text-center text-xs sm:text-sm text-on-surface-variant">
            Loading weighing queue…
          </p>
        ) : filtered.length === 0 ? (
          <Empty text="No farmers are waiting for weighing on this date." />
        ) : (
          <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
            <table className="w-full min-w-[760px] text-left text-xs sm:text-sm">
              <thead className="bg-surface-container-low uppercase text-on-surface-variant">
                <tr>
                  <th className="p-2.5 sm:p-4">Token</th>
                  <th className="p-2.5 sm:p-4">Farmer</th>
                  <th className="p-2.5 sm:p-4">Crop</th>
                  <th className="p-2.5 sm:p-4">Expected</th>
                  <th className="p-2.5 sm:p-4">Slot</th>
                  <th className="p-2.5 sm:p-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {filtered.map((token) => (
                  <tr key={token._id}>
                    <td className="p-2.5 sm:p-4 font-bold text-primary whitespace-nowrap">
                      {token.tokenNumber}
                      <div className="text-[11px] sm:text-xs font-normal text-on-surface-variant">
                        Queue #{token.queuePosition}
                      </div>
                    </td>
                    <td className="p-2.5 sm:p-4">
                      <div className="font-semibold text-on-surface">
                        {token.farmerId?.name || "Farmer"}
                      </div>
                      <div className="text-[11px] sm:text-xs text-on-surface-variant">
                        {token.farmerId?.phone || ""}
                      </div>
                    </td>
                    <td className="p-2.5 sm:p-4 text-on-surface">
                      {token.bookingId?.crop || "—"}
                    </td>
                    <td className="p-2.5 sm:p-4 text-on-surface whitespace-nowrap">
                      {token.bookingId?.expectedQtyKg ?? "—"} kg
                    </td>
                    <td className="p-2.5 sm:p-4 text-on-surface whitespace-nowrap">
                      {token.bookingId?.slot?.startTime || "—"} –{" "}
                      {token.bookingId?.slot?.endTime || "—"}
                    </td>
                    <td className="p-2.5 sm:p-4 text-right">
                      <button
                        onClick={() => {
                          setSelected(token);
                          setWeight("");
                        }}
                        className="rounded-lg bg-tertiary px-2.5 sm:px-3 py-1.5 sm:py-2 text-[11px] sm:text-xs font-bold text-on-tertiary hover:opacity-90 transition whitespace-nowrap"
                      >
                        Record weight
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
              Recent weighing history
            </h2>
            <p className="text-xs sm:text-sm text-on-surface-variant">
              Latest records from your assigned centre.
            </p>
          </div>
        </div>
        {history.length === 0 ? (
          <Empty text="No completed weighing records yet." />
        ) : (
          <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
            <table className="w-full min-w-[600px] text-left text-xs sm:text-sm">
              <thead className="bg-surface-container-low uppercase text-on-surface-variant">
                <tr>
                  <th className="p-2.5 sm:p-4">Farmer</th>
                  <th className="p-2.5 sm:p-4">Crop</th>
                  <th className="p-2.5 sm:p-4">Actual weight</th>
                  <th className="p-2.5 sm:p-4">Recorded at</th>
                  <th className="p-2.5 sm:p-4">Stage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {history.map((item) => (
                  <tr key={item._id}>
                    <td className="p-2.5 sm:p-4 font-semibold text-on-surface">
                      {item.farmer?.name || "—"}
                    </td>
                    <td className="p-2.5 sm:p-4 text-on-surface">
                      {item.crop}
                    </td>
                    <td className="p-2.5 sm:p-4 font-bold text-on-surface whitespace-nowrap">
                      {item.actualWeight} kg
                    </td>
                    <td className="p-2.5 sm:p-4 text-on-surface">
                      {item.weightRecordedAt
                        ? new Date(item.weightRecordedAt).toLocaleString(
                            "en-IN",
                          )
                        : "—"}
                    </td>
                    <td className="p-2.5 sm:p-4">
                      <Stage value={item.status} />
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
            onSubmit={submitWeight}
            className="w-full max-w-md max-h-[95vh] overflow-y-auto space-y-4 sm:space-y-5 rounded-2xl bg-surface-container-lowest p-4 sm:p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-semibold text-tertiary">
                  Record actual crop weight
                </p>
                <h2 className="mt-1 text-base sm:text-xl font-bold text-on-surface break-words">
                  {selected.farmerId?.name || "Farmer"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg px-2 py-1 text-outline hover:text-on-surface transition-colors shrink-0"
              >
                ✕
              </button>
            </div>
            <div className="rounded-xl bg-surface-container p-3 sm:p-4 text-xs sm:text-sm text-on-surface space-y-1">
              <p className="break-words">
                <strong>Token:</strong> {selected.tokenNumber}
              </p>
              <p className="break-words">
                <strong>Crop:</strong> {selected.bookingId?.crop}
              </p>
              <p className="break-words">
                <strong>Expected quantity:</strong>{" "}
                {selected.bookingId?.expectedQtyKg} kg
              </p>
            </div>
            <label className="block text-xs sm:text-sm font-semibold text-on-surface">
              Actual weight (kg)
              <input
                autoFocus
                type="number"
                min="0.01"
                step="0.01"
                required
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                className="mt-1 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-3 text-base sm:text-lg text-on-surface"
                placeholder="Enter measured weight"
              />
            </label>
            <p className="text-[11px] sm:text-xs text-on-surface-variant">
              Enter the weight displayed by the verified weighing scale.
            </p>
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
                className="w-full sm:w-auto rounded-lg bg-tertiary px-4 py-2 text-xs sm:text-sm font-bold text-on-tertiary disabled:opacity-50 hover:opacity-90 transition"
              >
                {saving ? "Saving…" : "Save weight & send to grading"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function Summary({ icon, label, value, tone = "primary" }) {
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
function Stage({ value }) {
  return (
    <span className="rounded-full bg-primary-fixed px-2 sm:px-2.5 py-0.5 sm:py-1 text-[11px] sm:text-xs font-bold text-on-primary-fixed-variant">
      {String(value || "").replaceAll("_", " ")}
    </span>
  );
}
