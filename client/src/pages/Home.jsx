import React, { useEffect } from "react";
import Header from "../components/Header";
import Footer from "../components/Footer";

export default function Home() {
  // scroll reveal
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
          id="about"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-margin-desktop text-center">
            <div className="max-w-4xl mx-auto space-y-5 sm:space-y-6 mb-10 sm:mb-14 scroll-reveal">
              <div className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-1.5 rounded-full bg-emerald-100/70 backdrop-blur-sm border border-emerald-200/60 text-emerald-900 text-xs sm:text-label-sm font-label-sm font-bold shadow-xs mb-1">
                <span className="w-2 h-2 rounded-full bg-emerald-600" />
                Zero Wait Time • 100% Guaranteed MSP Rate
              </div>
              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-display-lg tracking-tight leading-tight bg-gradient-to-r from-[#003629] via-[#0b6e4f] to-[#128a5a] bg-clip-text text-transparent px-2">
                Eliminate Mandi Queues. Transparent Procurement from Slot to
                Direct Bank Payment.
              </h1>
              <p className="text-base sm:text-body-lg md:text-body-xl font-body-xl text-on-surface-variant max-w-2xl mx-auto leading-relaxed px-2">
                Pre-book your arrival, verify load in 10 minutes, get instant AI
                quality assay, and receive direct DBT credits.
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
                  alt="Indian farmer smiling with harvested wheat crop sacks at modern agricultural procurement center"
                  className="w-full h-64 sm:h-80 md:h-[420px] lg:h-[480px] object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
                  src="https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=1600&q=80"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/70 via-emerald-950/20 to-transparent" />
                <div className="absolute bottom-4 left-4 sm:bottom-5 sm:left-6 text-left text-white max-w-[90%]">
                  <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full text-xs sm:text-label-sm font-label-sm bg-black/50 backdrop-blur-md border border-white/20 text-emerald-200 mb-1.5">
                    <span
                      className="material-symbols-outlined text-[16px] text-emerald-400"
                      data-weight="fill"
                    >
                      verified
                    </span>
                    Real-Time Verified Procurement
                  </span>
                  <p className="text-xs sm:text-sm font-medium text-white/90">
                    Smart gate clearance &amp; automated e-weighing network
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <HowItWorks />

        {/* FEATURES */}
        <Features />
      </main>

      <Footer />
    </div>
  );
}

/* ---------- Inline sections (used only by this page) ---------- */

const steps = [
  {
    n: 1,
    img: "https://images.unsplash.com/photo-1592982537447-7440770cbfc9?auto=format&fit=crop&w=800&q=80",
    alt: "Farmer holding phone in green field selecting procurement slot schedule",
    hindi: "चरण 1: स्लॉट चुनें",
    title: "Book Your Time Slot",
    desc: "Pick date and mandi online or by phone. Instant confirmed slot.",
    icon: "smartphone",
    footer: "Digital SMS Token in 60s",
    footerColor: "text-secondary",
  },
  {
    n: 2,
    img: "https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=800&q=80",
    alt: "Procurement center gate with electronic boom barriers",
    hindi: "चरण 2: केंद्र पहुंचें",
    title: "Arrive at Scheduled Time",
    desc: "Show your digital QR slip at gate entry. Zero queue congestion.",
    icon: "qr_code_scanner",
    footer: "Direct Fast-Track Gate Entry",
    footerColor: "text-secondary",
  },
  {
    n: 3,
    img: "https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=800&q=80",
    alt: "Mandi officer and farmer verifying bag weight on digital scale",
    hindi: "चरण 3: डिजिटल तौल",
    title: "Transparent Digital Weighing",
    desc: "Live public digital scales with an instant tamper-proof weight slip.",
    icon: "print",
    footer: "Official Certified Slip Provided",
    footerColor: "text-emerald-800",
  },
  {
    n: 4,
    img: "https://images.unsplash.com/photo-1595475207225-428b62bda831?auto=format&fit=crop&w=800&q=80",
    alt: "Smiling farmer on tractor showing payment success on phone",
    hindi: "चरण 4: खाते में भुगतान",
    title: "Direct DBT in 24 Hours",
    desc: "Guaranteed payment straight into your bank account with SMS UTR receipt.",
    icon: "account_balance_wallet",
    footer: "Direct Transfer (No Middlemen)",
    footerColor: "text-emerald-800",
  },
];

function HowItWorks() {
  return (
    <section className="py-16 sm:py-20 md:py-28 relative z-10 border-t border-emerald-900/10 bg-gradient-to-b from-transparent via-emerald-50/30 to-transparent">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-margin-desktop">
        <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16 scroll-reveal">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-label-sm font-label-sm bg-emerald-100/70 border border-emerald-300/40 text-emerald-900 font-bold mb-3 backdrop-blur-sm shadow-xs">
            <span className="material-symbols-outlined text-[16px] text-emerald-700">
              touch_app
            </span>
            Field-Tested Simple Process
          </span>
          <h2 className="text-2xl sm:text-headline-lg-mobile md:text-headline-lg font-headline-lg text-primary tracking-tight px-2">
            How It Works: 4 Simple Steps to Sell &amp; Get Paid
          </h2>
          <p className="text-sm sm:text-body-md md:text-body-lg font-body-lg text-on-surface-variant mt-2.5 max-w-2xl mx-auto px-2">
            Designed for quick outdoor use. Every farmer gets a certified slot
            ticket, immediate weight slip, and hassle-free bank deposit.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5 sm:gap-6 lg:gap-7">
          {steps.map((step, i) => (
            <div
              key={step.n}
              className="bg-white/70 backdrop-blur-md border border-white/60 shadow-sm hover:shadow-xl hover:border-emerald-300/50 transition-all duration-300 rounded-3xl overflow-hidden flex flex-col group scroll-reveal-up"
              style={{ transitionDelay: `${50 + i * 100}ms` }}
            >
              <div className="relative h-48 sm:h-52 bg-surface-container overflow-hidden">
                <img
                  alt={step.alt}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                  src={step.img}
                />
                <div className="absolute top-3 left-3 w-9 h-9 rounded-full bg-primary-container text-on-primary font-headline-sm text-headline-sm flex items-center justify-center shadow-md">
                  {step.n}
                </div>
                <div className="absolute bottom-3 right-3 bg-white/85 backdrop-blur-md px-2.5 py-1 rounded-full text-label-sm font-label-sm text-primary font-bold border border-white/60 shadow-xs">
                  {step.hindi}
                </div>
              </div>
              <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="text-headline-sm font-headline-sm text-primary mb-1.5">
                    {step.title}
                  </h3>
                  <p className="text-sm text-emerald-950/80 leading-relaxed font-body-md">
                    {step.desc}
                  </p>
                </div>
                <div
                  className={`mt-5 pt-3.5 border-t border-emerald-950/10 flex items-center text-label-sm font-label-sm font-bold gap-1.5 ${step.footerColor}`}
                >
                  <span className="material-symbols-outlined text-[16px]">
                    {step.icon}
                  </span>
                  {step.footer}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const features = [
  {
    icon: "schedule",
    iconBg: "bg-emerald-100/70 border-emerald-200/50",
    iconColor: "text-primary",
    title: "Zero Queue Guarantee",
    tag: "0 Wait",
    tagClass: "bg-emerald-100 text-emerald-800",
    desc: "Scheduled check-in slots completely eliminate multi-day tractor lineups.",
  },
  {
    icon: "scale",
    iconBg: "bg-blue-100/70 border-blue-200/50",
    iconColor: "text-blue-900",
    title: "100% Transparent Scales",
    tag: "Govt Certified",
    tagClass: "bg-blue-100 text-blue-800",
    desc: "Public electronic displays and anti-tamper IoT weighbridges for exact accuracy.",
  },
  {
    icon: "account_balance",
    iconBg: "bg-emerald-100/70 border-emerald-200/50",
    iconColor: "text-primary",
    title: "Direct DBT Bank Transfer",
    tag: "24h SLA",
    tagClass: "bg-emerald-100 text-emerald-800",
    desc: "State funds deposited directly to your bank account with zero cuts.",
  },
  {
    icon: "record_voice_over",
    iconBg: "bg-amber-100/70 border-amber-200/50",
    iconColor: "text-amber-900",
    title: "Voice & SMS Alerts",
    tag: "Regional Dialects",
    tagClass: "bg-amber-100 text-amber-900",
    desc: "Timely audio and text alerts notify you the moment your gate opens.",
  },
  {
    icon: "science",
    iconBg: "bg-purple-100/70 border-purple-200/50",
    iconColor: "text-purple-900",
    title: "Instant Quality Assay",
    tag: "Instant Lab Slip",
    tagClass: "bg-purple-100 text-purple-800",
    desc: "On-site digital testing in 3 minutes protects against unfair grading deductions.",
  },
  {
    icon: "support_agent",
    iconBg: "bg-teal-100/70 border-teal-200/50",
    iconColor: "text-teal-900",
    title: "24/7 Assisted Helpline",
    tag: "Toll Free 24/7",
    tagClass: "bg-teal-100 text-teal-800",
    desc: "Dedicated operators book appointments and confirm weight receipts over the phone.",
  },
];

function Features() {
  return (
    <section
      className="py-16 sm:py-20 md:py-28 relative z-10 border-t border-emerald-900/10"
      id="features"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-margin-desktop">
        <div className="flex flex-col md:items-start  justify-between mb-12 sm:mb-16 gap-5 sm:gap-6 scroll-reveal">
          <div>
            <span className="inline-block px-3 py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed text-label-sm font-label-sm font-bold uppercase tracking-wider mb-2">
              Field-Ready Security &amp; Transparency
            </span>
            <h2 className="text-2xl sm:text-headline-lg-mobile md:text-headline-lg font-headline-lg text-primary mt-1 tracking-tight">
              Key System Features Built for Farmers
            </h2>
          </div>
          <p className="text-sm sm:text-body-md font-body-md text-on-surface-variant max-w-md leading-relaxed">
            Engineered to eradicate wait times, eliminate commission cuts, and
            make the procurement journey completely transparent.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6 lg:gap-7">
          {features.map((f, i) => (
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
