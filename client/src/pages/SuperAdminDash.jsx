import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../api/api";
import SuperAdminOversight from "./SuperAdminOversight";
import {
  Building2,
  ShieldCheck,
  Trash2,
  Search,
  CheckCircle,
  XCircle,
  AlertCircle,
} from "lucide-react";

export default function SuperAdminDash() {
  const { user } = useAuth();
  const location = useLocation();
  const [pendingOrgs, setPendingOrgs] = useState([]);
  const [approvedOrgs, setApprovedOrgs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState("organizations");

  useEffect(() => {
    fetchData();
  }, []);
  useEffect(() => {
    const section = new URLSearchParams(location.search).get("section");
    if (section === "oversight" || section === "organizations")
      setActiveTab(section);
  }, [location.search]);

  async function fetchData() {
    setLoading(true);
    try {
      const { data } = await api.get("/admin/organizations");
      const all = data.organizations || [];
      setPendingOrgs(all.filter((org) => org.status === "pending"));
      setApprovedOrgs(all.filter((org) => org.status === "active"));
    } catch (e) {
      console.error("Failed to fetch organizations", e);
    } finally {
      setLoading(false);
    }
  }

  async function handleApproval(orgId, status) {
    try {
      await api.patch(`/admin/organizations/${orgId}/status`, { status });
      fetchData();
      alert(`Organization ${status === "active" ? "Approved" : "Rejected"}`);
    } catch (e) {
      alert("Error updating status");
    }
  }

  async function handleBlockOrg(org) {
    const mode = window.prompt(
      "Type TEMPORARY for a 7-day block or PERMANENT for a block that only Super Admin can remove:",
      "TEMPORARY",
    );
    if (!mode) return;
    const normalized = mode.trim().toLowerCase();
    if (!["temporary", "permanent"].includes(normalized)) {
      alert("Enter TEMPORARY or PERMANENT.");
      return;
    }
    const reason =
      window.prompt("Reason for blocking this organization:", "") ?? "";
    try {
      await api.patch(`/admin/organizations/${org._id}/block`, {
        mode: normalized,
        reason,
      });
      await fetchData();
      alert(
        `Organization ${normalized === "temporary" ? "temporarily blocked for 7 days" : "permanently blocked"}.`,
      );
    } catch (e) {
      alert(e.response?.data?.error || "Unable to block organization.");
    }
  }

  async function handleUnblockOrg(org) {
    if (!window.confirm(`Unblock ${org.name}?`)) return;
    try {
      await api.patch(`/admin/organizations/${org._id}/unblock`);
      await fetchData();
      alert("Organization unblocked.");
    } catch (e) {
      alert(e.response?.data?.error || "Unable to unblock organization.");
    }
  }

  async function handleDeleteOrg(orgId) {
    if (
      !window.confirm(
        "Are you sure you want to delete this organization? This will remove all its centres and officers.",
      )
    )
      return;
    try {
      await api.delete(`/admin/organizations/${orgId}`);
      fetchData();
      alert("Organization deleted");
    } catch (e) {
      alert("Error deleting organization");
    }
  }

  if (loading)
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-10 w-10 sm:h-12 sm:w-12 border-b-2 border-primary" />
      </div>
    );

  const isBlocked = (org) =>
    org.blockMode === "permanent" ||
    (org.blockMode === "temporary" &&
      org.blockExpiresAt &&
      new Date(org.blockExpiresAt) > new Date());

  return (
    <div className="space-y-5 sm:space-y-6 lg:space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2.5 sm:p-3 bg-primary text-on-primary rounded-2xl shadow-lg shrink-0">
            <ShieldCheck size={24} className="sm:w-7 sm:h-7" />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg sm:text-2xl lg:text-3xl font-black text-on-surface truncate">
              Super Admin Console
            </h2>
            <p className="text-xs sm:text-sm text-on-surface-variant">
              Organization Approval & System Governance
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-outline-variant pb-3">
        <button
          onClick={() => setActiveTab("organizations")}
          className={`px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
            activeTab === "organizations"
              ? "bg-primary text-on-primary"
              : "bg-surface-container-lowest border border-outline-variant text-on-surface-variant hover:bg-surface-container"
          }`}
        >
          Organizations
        </button>
        <button
          onClick={() => setActiveTab("oversight")}
          className={`px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
            activeTab === "oversight"
              ? "bg-primary text-on-primary"
              : "bg-surface-container-lowest border border-outline-variant text-on-surface-variant hover:bg-surface-container"
          }`}
        >
          Reports, Notifications & Audit
        </button>
      </div>

      {activeTab === "oversight" ? (
        <SuperAdminOversight organizations={approvedOrgs} />
      ) : (
        <>
          {/* Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4 md:gap-6">
            <StatCard
              icon={<Building2 />}
              label="Total Organizations"
              value={approvedOrgs.length + pendingOrgs.length}
              tone="primary"
            />
            <StatCard
              icon={<CheckCircle />}
              label="Approved"
              value={approvedOrgs.length}
              tone="tertiary"
            />
            <StatCard
              icon={<AlertCircle />}
              label="Pending Approval"
              value={pendingOrgs.length}
              tone="secondary"
            />
          </div>

          {/* Approval Queue */}
          {pendingOrgs.length > 0 && (
            <div className="bg-surface-container-lowest rounded-2xl sm:rounded-3xl shadow-sm border border-secondary/40 overflow-hidden">
              <div className="p-4 sm:p-6 bg-secondary-fixed border-b border-secondary/20 flex items-center gap-2">
                <AlertCircle
                  className="text-on-secondary-fixed-variant shrink-0"
                  size={18}
                />
                <h3 className="text-sm sm:text-lg font-bold text-on-secondary-fixed">
                  Pending Organization Approvals
                </h3>
              </div>
              <div className="divide-y divide-outline-variant">
                {pendingOrgs.map((org) => (
                  <div
                    key={org._id}
                    className="p-4 sm:p-6 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 hover:bg-surface-container transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-sm sm:text-base text-on-surface break-words">
                        {org.name}
                      </p>
                      <p className="text-xs sm:text-sm text-on-surface-variant break-words">
                        {org.code} • {org.district}, {org.state}
                      </p>
                      <p className="text-xs font-semibold mt-1 text-on-secondary-fixed-variant">
                        {org.blockMode === "permanent"
                          ? "Permanently blocked"
                          : org.blockMode === "temporary" &&
                              org.blockExpiresAt &&
                              new Date(org.blockExpiresAt) > new Date()
                            ? `Temporarily blocked until ${new Date(org.blockExpiresAt).toLocaleString()}`
                            : ""}
                      </p>
                    </div>
                    <div className="flex gap-2 shrink-0 self-end sm:self-auto">
                      <button
                        onClick={() => handleApproval(org._id, "rejected")}
                        className="p-2 text-error hover:bg-error-container rounded-lg transition-colors"
                        title="Reject"
                      >
                        <XCircle size={22} className="sm:w-6 sm:h-6" />
                      </button>
                      <button
                        onClick={() => handleApproval(org._id, "active")}
                        className="p-2 text-primary hover:bg-primary-fixed rounded-lg transition-colors"
                        title="Approve"
                      >
                        <CheckCircle size={22} className="sm:w-6 sm:h-6" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* All Organizations */}
          <div className="bg-surface-container-lowest rounded-2xl sm:rounded-3xl shadow-sm border border-outline-variant overflow-hidden">
            <div className="p-4 sm:p-6 border-b border-outline-variant flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
              <h3 className="text-sm sm:text-lg font-bold text-on-surface">
                All Organizations
              </h3>
              <div className="relative w-full sm:w-auto">
                <Search
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-outline"
                  size={16}
                />
                <input
                  type="text"
                  placeholder="Search..."
                  className="w-full sm:w-64 pl-9 pr-4 py-2 border border-outline-variant rounded-lg text-xs sm:text-sm bg-surface-container-lowest text-on-surface outline-none focus:ring-2 focus:ring-primary"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
            <div className="divide-y divide-outline-variant">
              {approvedOrgs
                .filter((org) =>
                  org.name.toLowerCase().includes(searchTerm.toLowerCase()),
                )
                .map((org) => (
                  <div
                    key={org._id}
                    className="p-4 sm:p-6 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 hover:bg-surface-container transition-colors"
                  >
                    <div className="flex items-start sm:items-center gap-3 min-w-0">
                      <div className="p-2.5 sm:p-3 bg-primary-fixed text-on-primary-fixed-variant rounded-xl shrink-0">
                        <Building2 size={18} className="sm:w-5 sm:h-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-sm sm:text-base text-on-surface break-words">
                          {org.name}
                        </p>
                        <p className="text-xs sm:text-sm text-on-surface-variant break-words">
                          {org.code} • {org.district}, {org.state}
                        </p>
                        <p className="text-xs font-semibold mt-1 text-on-secondary-fixed-variant break-words">
                          {org.blockMode === "permanent"
                            ? "Permanently blocked"
                            : org.blockMode === "temporary" &&
                                org.blockExpiresAt &&
                                new Date(org.blockExpiresAt) > new Date()
                              ? `Temporarily blocked until ${new Date(org.blockExpiresAt).toLocaleString()}`
                              : ""}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0 self-end sm:self-auto">
                      {isBlocked(org) ? (
                        <button
                          onClick={() => handleUnblockOrg(org)}
                          className="px-3 py-2 rounded-lg bg-primary-fixed text-on-primary-fixed-variant text-xs sm:text-sm font-bold hover:brightness-95 transition"
                        >
                          Unblock
                        </button>
                      ) : (
                        <button
                          onClick={() => handleBlockOrg(org)}
                          className="px-3 py-2 rounded-lg bg-secondary-fixed text-on-secondary-fixed-variant text-xs sm:text-sm font-bold hover:brightness-95 transition"
                        >
                          Block
                        </button>
                      )}
                      <button
                        onClick={() => handleDeleteOrg(org._id)}
                        className="p-2 text-outline hover:text-error transition-colors"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                ))}
              {approvedOrgs.length === 0 && (
                <div className="p-8 sm:p-12 text-center text-on-surface-variant text-xs sm:text-sm">
                  No approved organizations found.
                </div>
              )}
            </div>
          </div>
        </>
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
    <div className="bg-surface-container-lowest p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-outline-variant shadow-sm transition-all hover:shadow-md group">
      <div className="flex items-center gap-2 sm:gap-3 mb-2 sm:mb-3">
        <div className={`p-1.5 sm:p-2 rounded-lg ${tones[tone]} shrink-0`}>
          {React.cloneElement(icon, { size: 18 })}
        </div>
        <span className="text-[11px] sm:text-xs font-bold text-on-surface-variant uppercase tracking-wide leading-tight">
          {label}
        </span>
      </div>
      <div className="text-2xl sm:text-3xl font-black text-on-surface">
        {value}
      </div>
    </div>
  );
}
