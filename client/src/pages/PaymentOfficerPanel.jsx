import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  History,
  IndianRupee,
  RefreshCw,
  Search,
  Wallet,
} from "lucide-react";
import api from "../api/api";

export default function PaymentOfficerPanel() {
  const [items, setItems] = useState([]);
  const [payments, setPayments] = useState([]);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [rate, setRate] = useState("");
  const [method, setMethod] = useState("UPI");
  const [reference, setReference] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [pending, history] = await Promise.all([
        api.get("/payments/pending"),
        api.get("/payments/history"),
      ]);
      setItems(pending.data.procurements || []);
      setPayments(history.data.payments || []);
    } catch (err) {
      setError(err.response?.data?.error || "Unable to load payment worklist.");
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
  const calculatedAmount = useMemo(() => {
    const weight = Number(selected?.actualWeight || 0);
    const perKg = Number(rate || 0);
    return weight > 0 && perKg > 0 ? (weight * perKg).toFixed(2) : "0.00";
  }, [selected, rate]);

  function openPayment(item) {
    setSelected(item);
    setRate("");
    setMethod("UPI");
    setReference("");
    setConfirmed(false);
  }
  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await api.post("/payments/process", {
        procurementId: selected._id,
        ratePerKg: Number(rate),
        paymentMethod: method,
        transactionReference: reference,
        paymentConfirmed: confirmed,
      });
      setMessage(
        `${response.data.message} Amount recorded: ₹${Number(response.data.payment.amount).toFixed(2)}.`,
      );
      setSelected(null);
      await load();
    } catch (err) {
      setError(err.response?.data?.error || "Could not record payment.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">
            Payment Officer
          </p>
          <h1 className="mt-1 text-xl sm:text-2xl lg:text-3xl font-bold text-on-surface">
            Farmer Payment Desk
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-on-surface-variant">
            Calculate payable value from accepted actual weight and record
            verified payment.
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

      {/* Metrics */}
      <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-3">
        <Metric
          icon={<Wallet />}
          label="Awaiting payment"
          value={items.length}
          tone="primary"
        />
        <Metric
          icon={<CheckCircle2 />}
          label="Recorded payments"
          value={payments.length}
          tone="tertiary"
        />
        <Metric
          icon={<IndianRupee />}
          label="Total paid (history)"
          value={`₹${payments
            .filter((p) => p.status === "PAID")
            .reduce((sum, p) => sum + Number(p.amount || 0), 0)
            .toLocaleString("en-IN", { maximumFractionDigits: 2 })}`}
          tone="secondary"
        />
      </div>

      {/* Pending worklist */}
      <section className="overflow-hidden rounded-2xl border border-outline-variant bg-surface-container-lowest shadow-sm">
        <div className="flex flex-col gap-3 border-b border-outline-variant p-3 sm:p-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h2 className="font-bold text-sm sm:text-lg text-on-surface">
              Quality-approved procurements
            </h2>
            <p className="text-xs sm:text-sm text-on-surface-variant">
              Only accepted and graded crops are eligible for payment.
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
            Loading payment worklist…
          </div>
        ) : filtered.length === 0 ? (
          <Empty text="No quality-approved procurements are waiting for payment." />
        ) : (
          <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
            <table className="w-full min-w-[720px] text-left text-xs sm:text-sm">
              <thead className="bg-surface-container-low uppercase text-on-surface-variant">
                <tr>
                  <th className="p-2.5 sm:p-4">Farmer</th>
                  <th className="p-2.5 sm:p-4">Crop</th>
                  <th className="p-2.5 sm:p-4">Actual weight</th>
                  <th className="p-2.5 sm:p-4">Grade</th>
                  <th className="p-2.5 sm:p-4">Moisture</th>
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
                      {item.qualityGrade || "—"}
                    </td>
                    <td className="p-2.5 sm:p-4 text-on-surface">
                      {item.moisture ?? "—"}%
                    </td>
                    <td className="p-2.5 sm:p-4 text-right">
                      <button
                        onClick={() => openPayment(item)}
                        className="rounded-lg bg-primary px-3 py-2 text-[11px] sm:text-xs font-bold text-on-primary hover:bg-primary-container transition-colors"
                      >
                        Prepare payment
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Payment history */}
      <section className="overflow-hidden rounded-2xl border border-outline-variant bg-surface-container-lowest shadow-sm">
        <div className="flex items-center gap-2 border-b border-outline-variant p-3 sm:p-5">
          <History size={16} className="text-outline shrink-0" />
          <div className="min-w-0">
            <h2 className="font-bold text-sm sm:text-lg text-on-surface">
              Payment history
            </h2>
            <p className="text-xs sm:text-sm text-on-surface-variant">
              Payment entries recorded by this centre.
            </p>
          </div>
        </div>
        {payments.length === 0 ? (
          <Empty text="No payment history yet." />
        ) : (
          <div className="overflow-x-auto -mx-4 sm:mx-0 px-4 sm:px-0">
            <table className="w-full min-w-[700px] text-left text-xs sm:text-sm">
              <thead className="bg-surface-container-low uppercase text-on-surface-variant">
                <tr>
                  <th className="p-2.5 sm:p-4">Farmer</th>
                  <th className="p-2.5 sm:p-4">Amount</th>
                  <th className="p-2.5 sm:p-4">Method</th>
                  <th className="p-2.5 sm:p-4">Reference</th>
                  <th className="p-2.5 sm:p-4">Date</th>
                  <th className="p-2.5 sm:p-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {payments.map((payment) => (
                  <tr key={payment._id}>
                    <td className="p-2.5 sm:p-4 font-semibold text-on-surface">
                      {payment.farmerId?.name || "—"}
                    </td>
                    <td className="p-2.5 sm:p-4 font-bold text-on-surface">
                      ₹
                      {Number(payment.amount).toLocaleString("en-IN", {
                        minimumFractionDigits: 2,
                      })}
                    </td>
                    <td className="p-2.5 sm:p-4 text-on-surface">
                      {payment.paymentMethod}
                    </td>
                    <td className="p-2.5 sm:p-4 text-on-surface">
                      {payment.transactionReference || "—"}
                    </td>
                    <td className="p-2.5 sm:p-4 text-on-surface">
                      {payment.processedAt
                        ? new Date(payment.processedAt).toLocaleString("en-IN")
                        : "—"}
                    </td>
                    <td className="p-2.5 sm:p-4">
                      <span className="rounded-full bg-primary-fixed px-2 sm:px-2.5 py-0.5 sm:py-1 text-[11px] sm:text-xs font-bold text-on-primary-fixed-variant">
                        {payment.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Payment modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-on-background/60 p-3 sm:p-4">
          <form
            onSubmit={submit}
            className="w-full max-w-lg max-h-[95vh] overflow-y-auto space-y-4 sm:space-y-5 rounded-2xl bg-surface-container-lowest p-4 sm:p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-semibold text-primary">
                  Payment calculation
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

            <div className="grid grid-cols-2 gap-3 rounded-xl bg-surface-container-low p-3 sm:p-4 text-xs sm:text-sm text-on-surface">
              <p className="break-words">
                <strong>Actual weight</strong>
                <br />
                {selected.actualWeight} kg
              </p>
              <p className="break-words">
                <strong>Quality grade</strong>
                <br />
                {selected.qualityGrade} · {selected.moisture}% moisture
              </p>
            </div>

            <label className="block text-xs sm:text-sm font-semibold text-on-surface">
              Approved rate (₹ per kg)
              <input
                type="number"
                min="0.01"
                step="0.01"
                required
                value={rate}
                onChange={(e) => setRate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2.5 text-xs sm:text-sm text-on-surface"
                placeholder="Enter the authorized rate"
              />
            </label>

            <div className="rounded-xl border border-primary/20 bg-primary-fixed p-3 sm:p-4">
              <p className="text-xs sm:text-sm font-medium text-on-primary-fixed-variant">
                Calculated payable amount
              </p>
              <p className="mt-1 text-lg sm:text-2xl font-extrabold text-on-primary-fixed break-words">
                ₹
                {Number(calculatedAmount).toLocaleString("en-IN", {
                  minimumFractionDigits: 2,
                })}
              </p>
              <p className="mt-1 text-[11px] sm:text-xs text-on-primary-fixed-variant">
                {selected.actualWeight} kg × ₹{rate || "0"} per kg
              </p>
            </div>

            <label className="block text-xs sm:text-sm font-semibold text-on-surface">
              Payment method
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                className="mt-1 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2.5 text-xs sm:text-sm text-on-surface"
              >
                <option value="UPI">UPI</option>
                <option value="BANK_TRANSFER">Bank transfer</option>
                <option value="DBT">DBT</option>
                <option value="OTHER">Other</option>
              </select>
            </label>

            <label className="block text-xs sm:text-sm font-semibold text-on-surface">
              Transaction reference
              <input
                required
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                className="mt-1 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2.5 text-xs sm:text-sm text-on-surface"
                placeholder="Enter UTR / transaction reference"
              />
            </label>

            <label className="flex items-start gap-3 rounded-xl border border-secondary/30 bg-secondary-fixed/60 p-3 text-xs sm:text-sm text-on-secondary-fixed">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-primary shrink-0"
              />
              <span className="min-w-0 break-words">
                I have verified that this amount has actually been transferred
                to the farmer and the transaction reference is correct.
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
                disabled={
                  saving || !confirmed || Number(rate) <= 0 || !reference.trim()
                }
                className="w-full sm:w-auto rounded-lg bg-primary px-4 py-2 text-xs sm:text-sm font-bold text-on-primary disabled:opacity-50 hover:bg-primary-container transition-colors"
              >
                {saving ? "Recording…" : "Confirm payment & complete"}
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
    neutral: "bg-surface-container-high text-on-surface-variant",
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
