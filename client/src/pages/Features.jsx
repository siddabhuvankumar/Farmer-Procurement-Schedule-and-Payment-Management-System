import React, { useEffect } from "react";
import Header from "../components/Header";
import Footer from "../components/Footer";

export default function Features() {
  // scroll reveal (same pattern as Home / About)
  useEffect(() => {
    const elements = document.querySelectorAll(
      ".scroll-reveal, .scroll-reveal-up, .scroll-reveal-down",
    );
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add("is-revealed");
          else if (entry.boundingClientRect.top > 0)
            entry.target.classList.remove("is-revealed");
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -30px 0px" },
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="bg-background text-on-surface antialiased min-h-screen flex flex-col selection:bg-emerald-200 selection:text-emerald-950 relative overflow-x-hidden">
      {/* Ambient glows */}
      <div className="ambient-glow w-[320px] sm:w-[550px] h-[320px] sm:h-[550px] bg-emerald-200/40 -top-32 -left-32" />
      <div className="ambient-glow w-[360px] sm:w-[600px] h-[360px] sm:h-[600px] bg-teal-100/50 top-1/3 -right-48" />
      <div className="ambient-glow w-[300px] sm:w-[500px] h-[300px] sm:h-[500px] bg-emerald-100/45 bottom-1/4 left-1/4" />

      <Header />

      <main className="flex-1">
        {/* HERO */}
        <section
          className="relative py-12 sm:py-16 md:py-24 lg:py-28 overflow-hidden z-10"
          id="features"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-margin-desktop text-center">
            <div className="max-w-4xl mx-auto space-y-5 sm:space-y-6 mb-10 sm:mb-14 scroll-reveal">
              <div className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-1.5 rounded-full bg-emerald-100/70 backdrop-blur-sm border border-emerald-200/60 text-emerald-900 text-xs sm:text-label-sm font-label-sm font-bold shadow-xs mb-1">
                <span className="w-2 h-2 rounded-full bg-emerald-600" />
                Every Feature Built for the Field • Zero Jargon
              </div>
              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-display-lg tracking-tight leading-tight bg-gradient-to-r from-[#003629] via-[#0b6e4f] to-[#128a5a] bg-clip-text text-transparent px-2">
                Everything You Need to Sell Smarter, Faster, and Fairer.
              </h1>
              <p className="text-base sm:text-body-lg md:text-body-xl font-body-xl text-on-surface-variant max-w-2xl mx-auto leading-relaxed px-2">
                From slot booking to DBT settlement — explore the tools that
                remove queues, cut commissions, and put every rupee in your
                account.
              </p>
              <div className="flex flex-col lg:flex-row items-center justify-center gap-3 lg:gap-4 pt-3 sm:pt-4 w-full max-w-md lg:max-w-none mx-auto">
                <a
                  className="w-full lg:w-auto inline-flex items-center justify-center h-[50px] sm:h-[52px] px-8 rounded-full bg-primary-container text-on-primary font-label-lg text-label-lg hover:bg-tertiary active:translate-y-px transition-all shadow-lg shadow-emerald-950/20 gap-2"
                  href="#slots"
                >
                  <span className="material-symbols-outlined text-[20px]">
                    calendar_month
                  </span>
                  <span>Book Mandi Slot</span>
                </a>
                <a
                  className="w-full lg:w-auto inline-flex items-center justify-center h-[50px] sm:h-[52px] px-7 rounded-full bg-white/70 backdrop-blur-md border border-white/80 text-primary font-label-lg text-label-lg hover:bg-white transition-all shadow-sm gap-2"
                  href="tel:18001801551"
                >
                  <span className="material-symbols-outlined text-[20px]">
                    call
                  </span>
                  <span>1800-180-1551</span>
                </a>
              </div>
            </div>

            <div
              className="w-full max-w-5xl mx-auto rounded-3xl overflow-hidden border border-white/60 shadow-2xl bg-white/40 backdrop-blur-sm p-2 sm:p-3 scroll-reveal-up"
              style={{ transitionDelay: "150ms" }}
            >
              <div className="rounded-2xl md:rounded-[22px] overflow-hidden relative group">
                <img
                  alt="Farmer using AgriSlot PRO mobile app at a digital procurement centre"
                  className="w-full h-64 sm:h-80 md:h-[420px] lg:h-[480px] object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
                  src="https://images.unsplash.com/photo-1592982537447-7440770cbfc9?auto=format&fit=crop&w=1600&q=80"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/70 via-emerald-950/20 to-transparent" />
                <div className="absolute bottom-4 left-4 sm:bottom-5 sm:left-6 text-left text-white max-w-[90%]">
                  <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full text-xs sm:text-label-sm font-label-sm bg-black/50 backdrop-blur-md border border-white/20 text-emerald-200 mb-1.5">
                    <span
                      className="material-symbols-outlined text-[16px] text-emerald-400"
                      data-weight="fill"
                    >
                      auto_awesome
                    </span>
                    One Platform, Every Mandi Need
                  </span>
                  <p className="text-xs sm:text-sm font-medium text-white/90">
                    Slot booking • Digital weighing • AI assay • DBT payments
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CORE FEATURES GRID */}
        <CoreFeatures />

        {/* ROLE-BASED FEATURES */}
        <RoleFeatures />

        {/* SECURITY & TRANSPARENCY */}
        <SecuritySection />

        {/* COMPARISON TABLE */}
        <ComparisonSection />

        {/* CTA */}
        <CTASection />
      </main>

      <Footer />
    </div>
  );
}

/* ---------- Core Features ---------- */

const coreFeatures = [
  {
    icon: "calendar_month",
    iconBg: "bg-emerald-100/70 border-emerald-200/50",
    iconColor: "text-primary",
    title: "Pre-Booked Mandi Slots",
    tag: "0 Wait",
    tagClass: "bg-emerald-100 text-emerald-800",
    desc: "Pick your date and time online or via IVR. Get an instant SMS token and walk straight to gate entry — no multi-day tractor lines.",
  },
  {
    icon: "qr_code_scanner",
    iconBg: "bg-blue-100/70 border-blue-200/50",
    iconColor: "text-blue-900",
    title: "QR Gate Clearance",
    tag: "10-Min Entry",
    tagClass: "bg-blue-100 text-blue-800",
    desc: "Show your digital QR slip at the boom barrier. Fast-track entry, automatic lot assignment, and zero manual paperwork.",
  },
  {
    icon: "scale",
    iconBg: "bg-teal-100/70 border-teal-200/50",
    iconColor: "text-teal-900",
    title: "IoT Digital Weighing",
    tag: "Govt Certified",
    tagClass: "bg-teal-100 text-teal-800",
    desc: "Public electronic displays and anti-tamper sensors capture weight in seconds. Tamper-proof slip printed instantly for your records.",
  },
  {
    icon: "science",
    iconBg: "bg-purple-100/70 border-purple-200/50",
    iconColor: "text-purple-900",
    title: "AI Quality Assay",
    tag: "3-Min Lab Slip",
    tagClass: "bg-purple-100 text-purple-800",
    desc: "On-site digital moisture and grade testing in 3 minutes. Protects you against unfair grading deductions with a certified lab slip.",
  },
  {
    icon: "account_balance_wallet",
    iconBg: "bg-emerald-100/70 border-emerald-200/50",
    iconColor: "text-primary",
    title: "Direct DBT Payment",
    tag: "24h SLA",
    tagClass: "bg-emerald-100 text-emerald-800",
    desc: "MSP amount credited straight to your bank account with SMS UTR receipt. No commission agents, no cash handling, no cuts.",
  },
  {
    icon: "record_voice_over",
    iconBg: "bg-amber-100/70 border-amber-200/50",
    iconColor: "text-amber-900",
    title: "Voice & SMS Alerts",
    tag: "8 Dialects",
    tagClass: "bg-amber-100 text-amber-900",
    desc: "Timely audio and text alerts in your regional language — the moment your gate opens, weight is recorded, and payment is released.",
  },
];

function CoreFeatures() {
  return (
    <section className="py-16 sm:py-20 md:py-28 relative z-10 border-t border-emerald-900/10 bg-gradient-to-b from-transparent via-emerald-50/30 to-transparent">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-margin-desktop">
        <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16 scroll-reveal">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-label-sm font-label-sm bg-emerald-100/70 border border-emerald-300/40 text-emerald-900 font-bold mb-3 backdrop-blur-sm shadow-xs">
            <span className="material-symbols-outlined text-[16px] text-emerald-700">
              widgets
            </span>
            Core Platform Capabilities
          </span>
          <h2 className="text-2xl sm:text-headline-lg-mobile md:text-headline-lg font-headline-lg text-primary tracking-tight px-2">
            Six Tools That Replace the Entire Mandi Queue
          </h2>
          <p className="text-sm sm:text-body-md md:text-body-lg font-body-lg text-on-surface-variant mt-2.5 max-w-2xl mx-auto px-2">
            Each feature is field-tested with real farmers across 320+ centres —
            designed for outdoor use, low literacy, and spotty connectivity.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 lg:gap-7">
          {coreFeatures.map((f, i) => (
            <div
              key={f.title}
              className="bg-white/70 backdrop-blur-md border border-white/60 shadow-sm hover:shadow-xl hover:border-emerald-300/50 transition-all duration-300 rounded-3xl p-6 sm:p-7 flex flex-col justify-between scroll-reveal-up"
              style={{ transitionDelay: `${50 + i * 50}ms` }}
            >
              <div>
                <div
                  className={`w-12 h-12 rounded-2xl ${f.iconBg} border flex items-center justify-center ${f.iconColor} mb-5 sm:mb-6 shadow-xs`}
                >
                  <span className="material-symbols-outlined text-[28px]">
                    {f.icon}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 mb-2.5 flex-wrap">
                  <h3 className="text-headline-sm font-headline-sm text-on-surface">
                    {f.title}
                  </h3>
                  <span
                    className={`px-2.5 py-0.5 rounded-full ${f.tagClass} text-label-sm font-label-sm font-bold`}
                  >
                    {f.tag}
                  </span>
                </div>
                <p className="text-sm text-emerald-950/80 leading-relaxed font-body-md">
                  {f.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- Role-Based Features ---------- */

const roles = [
  {
    role: "For Farmers",
    icon: "agriculture",
    accent: "text-emerald-800",
    bg: "bg-emerald-100/70 border-emerald-200/50",
    tagClass: "bg-emerald-100 text-emerald-800",
    items: [
      "One-tap slot booking (app, SMS, or toll-free IVR)",
      "Live queue position & gate-open alerts",
      "Digital weight slip with QR verification",
      "AI assay slip to contest unfair grading",
      "DBT payment tracking with UTR receipt",
      "Land record & bank account linking",
    ],
  },
  {
    role: "For Procurement Officers",
    icon: "badge",
    accent: "text-blue-900",
    bg: "bg-blue-100/70 border-blue-200/50",
    tagClass: "bg-blue-100 text-blue-800",
    items: [
      "Slot-wise arrival dashboard",
      "Lot assignment & gate clearance console",
      "Weighbridge integration & override audit log",
      "Grade entry with AI-assist recommendations",
      "Real-time procurement progress tracking",
      "Shift-wise reconciliation reports",
    ],
  },
  {
    role: "For Organization Admins",
    icon: "shield",
    accent: "text-amber-900",
    bg: "bg-amber-100/70 border-amber-200/50",
    tagClass: "bg-amber-100 text-amber-900",
    items: [
      "Multi-mandi network overview",
      "Officer onboarding & role management",
      "MSP rate configuration & updates",
      "Payment batch approvals & audit trail",
      "District-level analytics dashboard",
      "State APMC compliance exports",
    ],
  },
];

function RoleFeatures() {
  return (
    <section
      className="py-16 sm:py-20 md:py-28 relative z-10 border-t border-emerald-900/10"
      id="roles"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-margin-desktop">
        <div className="flex flex-col md:items-start justify-between mb-12 sm:mb-16 gap-5 sm:gap-6 scroll-reveal">
          <div>
            <span className="inline-block px-3 py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed text-label-sm font-label-sm font-bold uppercase tracking-wider mb-2">
              Built for Every Role
            </span>
            <h2 className="text-2xl sm:text-headline-lg-mobile md:text-headline-lg font-headline-lg text-primary mt-1 tracking-tight">
              The Right Tools for Every Person in the Chain
            </h2>
          </div>
          <p className="text-sm sm:text-body-md font-body-md text-on-surface-variant max-w-md leading-relaxed">
            Whether you're selling a harvest or running a mandi network, the
            platform adapts to your role — no clutter, no confusion.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6 lg:gap-7">
          {roles.map((r, i) => (
            <div
              key={r.role}
              className="bg-white/70 backdrop-blur-md border border-white/60 shadow-sm hover:shadow-xl hover:border-emerald-300/50 transition-all duration-300 rounded-3xl p-6 sm:p-7 flex flex-col scroll-reveal-up"
              style={{ transitionDelay: `${50 + i * 100}ms` }}
            >
              <div className="flex items-center gap-3 mb-5">
                <div
                  className={`w-12 h-12 rounded-2xl ${r.bg} border flex items-center justify-center ${r.accent} shadow-xs`}
                >
                  <span className="material-symbols-outlined text-[26px]">
                    {r.icon}
                  </span>
                </div>
                <div>
                  <h3 className="text-headline-sm font-headline-sm text-on-surface">
                    {r.role}
                  </h3>
                  <span
                    className={`inline-block mt-1 px-2 py-0.5 rounded-full ${r.tagClass} text-[10px] font-label-sm font-bold uppercase tracking-wider`}
                  >
                    {r.items.length} Features
                  </span>
                </div>
              </div>
              <ul className="space-y-2.5 mt-1">
                {r.items.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2 text-sm text-emerald-950/80 leading-relaxed font-body-md"
                  >
                    <span
                      className={`material-symbols-outlined text-[18px] mt-0.5 shrink-0 ${r.accent}`}
                      style={{ fontVariationSettings: "'FILL' 1" }}
                    >
                      check_circle
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- Security & Transparency ---------- */

const securityItems = [
  {
    icon: "lock",
    title: "Tamper-Proof Records",
    desc: "Every weight, grade, and payment entry is time-stamped and cryptographically signed. No manual edits post-capture.",
  },
  {
    icon: "verified_user",
    title: "Government Certified",
    desc: "Weighbridges and assay labs are state APMC certified, with periodic calibration audits logged on-chain.",
  },
  {
    icon: "receipt_long",
    title: "Full Audit Trail",
    desc: "Farmers, officers, and admins each see the same immutable ledger — eliminating disputes at the source.",
  },
  {
    icon: "visibility",
    title: "Public Price Board",
    desc: "Live MSP rates and procurement volumes displayed at every centre and inside the app — no information asymmetry.",
  },
];

function SecuritySection() {
  return (
    <section className="py-16 sm:py-20 md:py-28 relative z-10 border-t border-emerald-900/10 bg-gradient-to-b from-transparent via-emerald-50/30 to-transparent">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-margin-desktop">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center">
          <div className="scroll-reveal">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-label-sm font-label-sm bg-emerald-100/70 border border-emerald-300/40 text-emerald-900 font-bold mb-3 backdrop-blur-sm shadow-xs">
              <span className="material-symbols-outlined text-[16px] text-emerald-700">
                security
              </span>
              Security &amp; Transparency
            </span>
            <h2 className="text-2xl sm:text-headline-lg-mobile md:text-headline-lg font-headline-lg text-primary tracking-tight mb-4">
              Every Rupee, Every Gram, Every Second — Accounted For.
            </h2>
            <p className="text-sm sm:text-body-md font-body-md text-on-surface-variant leading-relaxed mb-6">
              Trust isn't a promise — it's an architecture. Our platform makes
              every step of the procurement journey verifiable by the farmer,
              the officer, and the state.
            </p>
            <div className="space-y-4">
              {securityItems.map((s, i) => (
                <div
                  key={s.title}
                  className="flex items-start gap-3.5 scroll-reveal-up"
                  style={{ transitionDelay: `${50 + i * 80}ms` }}
                >
                  <div className="w-10 h-10 rounded-xl bg-emerald-100/70 border border-emerald-200/50 flex items-center justify-center text-primary shrink-0 shadow-xs">
                    <span className="material-symbols-outlined text-[20px]">
                      {s.icon}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-label-lg font-label-lg font-bold text-on-surface mb-0.5">
                      {s.title}
                    </h3>
                    <p className="text-sm text-emerald-950/80 leading-relaxed font-body-md">
                      {s.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div
            className="scroll-reveal-up"
            style={{ transitionDelay: "100ms" }}
          >
            <div className="rounded-3xl overflow-hidden border border-white/60 shadow-2xl bg-white/40 backdrop-blur-sm p-2 sm:p-3">
              <div className="rounded-2xl overflow-hidden relative group">
                <img
                  alt="Digital weighing and audit dashboard at a certified procurement centre"
                  className="w-full h-72 sm:h-96 md:h-[520px] object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
                  src="https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=1200&q=80"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/70 via-emerald-950/10 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-label-sm bg-black/50 backdrop-blur-md border border-white/20 text-emerald-200">
                    <span
                      className="material-symbols-outlined text-[16px] text-emerald-400"
                      data-weight="fill"
                    >
                      verified
                    </span>
                    Govt Certified Weighbridge
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- Comparison Table ---------- */

const comparisonRows = [
  {
    label: "Queue Wait Time",
    traditional: "2–3 days",
    agrislot: "Under 10 minutes",
    highlight: true,
  },
  {
    label: "Weighing Transparency",
    traditional: "Manual, disputed",
    agrislot: "IoT-certified slip",
    highlight: true,
  },
  {
    label: "Quality Grading",
    traditional: "Officer discretion",
    agrislot: "AI assay + lab slip",
    highlight: true,
  },
  {
    label: "Payment Timeline",
    traditional: "7–15 days",
    agrislot: "24-hour DBT",
    highlight: true,
  },
  {
    label: "Commission Deductions",
    traditional: "2–6% cuts",
    agrislot: "Zero middlemen",
    highlight: true,
  },
  {
    label: "Dispute Resolution",
    traditional: "Weeks, offline",
    agrislot: "Same-day, audited",
    highlight: true,
  },
];

function ComparisonSection() {
  return (
    <section
      className="py-16 sm:py-20 md:py-28 relative z-10 border-t border-emerald-900/10"
      id="comparison"
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6 md:px-margin-desktop">
        <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16 scroll-reveal">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-label-sm font-label-sm bg-emerald-100/70 border border-emerald-300/40 text-emerald-900 font-bold mb-3 backdrop-blur-sm shadow-xs">
            <span className="material-symbols-outlined text-[16px] text-emerald-700">
              compare_arrows
            </span>
            The Difference Is Measurable
          </span>
          <h2 className="text-2xl sm:text-headline-lg-mobile md:text-headline-lg font-headline-lg text-primary tracking-tight px-2">
            Traditional Mandi vs. AgriSlot PRO
          </h2>
          <p className="text-sm sm:text-body-md md:text-body-lg font-body-lg text-on-surface-variant mt-2.5 max-w-2xl mx-auto px-2">
            Real numbers from our field operations across 14 states.
          </p>
        </div>

        <div
          className="bg-white/70 backdrop-blur-md border border-white/60 shadow-xl rounded-3xl overflow-hidden scroll-reveal-up"
          style={{ transitionDelay: "100ms" }}
        >
          {/* Header row */}
          <div className="grid grid-cols-3 gap-2 sm:gap-4 px-4 sm:px-6 md:px-8 py-4 sm:py-5 bg-emerald-50/60 border-b border-emerald-900/10">
            <div className="text-label-sm sm:text-label-md font-label-sm font-bold text-on-surface-variant uppercase tracking-wider">
              What Matters
            </div>
            <div className="text-label-sm sm:text-label-md font-label-sm font-bold text-amber-900 uppercase tracking-wider text-center">
              Traditional Mandi
            </div>
            <div className="text-label-sm sm:text-label-md font-label-sm font-bold text-emerald-800 uppercase tracking-wider text-center">
              AgriSlot PRO
            </div>
          </div>

          {/* Body rows */}
          {comparisonRows.map((row, i) => (
            <div
              key={row.label}
              className={`grid grid-cols-3 gap-2 sm:gap-4 px-4 sm:px-6 md:px-8 py-4 sm:py-5 items-center ${
                i !== comparisonRows.length - 1
                  ? "border-b border-emerald-900/5"
                  : ""
              } hover:bg-emerald-50/30 transition-colors`}
            >
              <div className="text-xs sm:text-sm font-semibold text-on-surface leading-snug">
                {row.label}
              </div>
              <div className="text-center">
                <span className="inline-flex items-center gap-1 px-2 sm:px-3 py-1 rounded-full bg-amber-100/70 border border-amber-200/60 text-amber-900 text-[11px] sm:text-xs font-bold">
                  <span className="material-symbols-outlined text-[14px] hidden sm:inline">
                    close
                  </span>
                  {row.traditional}
                </span>
              </div>
              <div className="text-center">
                <span className="inline-flex items-center gap-1 px-2 sm:px-3 py-1 rounded-full bg-emerald-100/80 border border-emerald-200/60 text-emerald-800 text-[11px] sm:text-xs font-bold">
                  <span
                    className="material-symbols-outlined text-[14px] hidden sm:inline"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    check_circle
                  </span>
                  {row.agrislot}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- CTA ---------- */

function CTASection() {
  return (
    <section className="py-16 sm:py-20 md:py-24 relative z-10 border-t border-emerald-900/10 bg-gradient-to-b from-transparent via-emerald-50/40 to-transparent">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 md:px-margin-desktop text-center scroll-reveal">
        <div className="bg-white/70 backdrop-blur-md border border-white/60 shadow-xl rounded-3xl p-8 sm:p-10 md:p-12">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-label-sm font-label-sm bg-emerald-100/70 border border-emerald-300/40 text-emerald-900 font-bold mb-4 backdrop-blur-sm shadow-xs">
            <span className="material-symbols-outlined text-[16px] text-emerald-700">
              rocket_launch
            </span>
            Experience It Yourself
          </span>
          <h2 className="text-2xl sm:text-headline-lg-mobile md:text-headline-lg font-headline-lg text-primary tracking-tight mb-3">
            See These Features in Action at Your Nearest Mandi.
          </h2>
          <p className="text-sm sm:text-body-md font-body-md text-on-surface-variant max-w-xl mx-auto leading-relaxed mb-7">
            Book a demo slot or walk into any of our 320+ procurement centres.
            Our field team will show you every feature — in your language.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
            <a
              className="w-full sm:w-auto inline-flex items-center justify-center h-[50px] sm:h-[52px] px-8 rounded-full bg-primary-container text-on-primary font-label-lg text-label-lg hover:bg-tertiary active:translate-y-px transition-all shadow-lg shadow-emerald-950/20 gap-2"
              href="#slots"
            >
              <span className="material-symbols-outlined text-[20px]">
                calendar_month
              </span>
              <span>Book Mandi Slot</span>
            </a>
            <a
              className="w-full sm:w-auto inline-flex items-center justify-center h-[50px] sm:h-[52px] px-7 rounded-full bg-white/70 backdrop-blur-md border border-white/80 text-primary font-label-lg text-label-lg hover:bg-white transition-all shadow-sm gap-2"
              href="tel:18001801551"
            >
              <span className="material-symbols-outlined text-[20px]">
                call
              </span>
              <span>1800-180-1551</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
