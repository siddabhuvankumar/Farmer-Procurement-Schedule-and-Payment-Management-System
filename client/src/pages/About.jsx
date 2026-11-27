import React, { useEffect } from "react";
import Header from "../components/Header";
import Footer from "../components/Footer";

export default function About() {
  // scroll reveal (same pattern as Home)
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
        <section className="relative py-12 sm:py-16 md:py-24 lg:py-28 overflow-hidden z-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-margin-desktop text-center">
            <div className="max-w-4xl mx-auto space-y-5 sm:space-y-6 mb-10 sm:mb-14 scroll-reveal">
              <div className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-1.5 rounded-full bg-emerald-100/70 backdrop-blur-sm border border-emerald-200/60 text-emerald-900 text-xs sm:text-label-sm font-label-sm font-bold shadow-xs mb-1">
                <span className="w-2 h-2 rounded-full bg-emerald-600" />
                Serving Farmers Since 2018 • 1.2 Lakh+ Farmers Empowered
              </div>
              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-display-lg tracking-tight leading-tight bg-gradient-to-r from-[#003629] via-[#0b6e4f] to-[#128a5a] bg-clip-text text-transparent px-2">
                We Are Rebuilding the Farm-to-Mandi Journey Around the Farmer.
              </h1>
              <p className="text-base sm:text-body-lg md:text-body-xl font-body-xl text-on-surface-variant max-w-2xl mx-auto leading-relaxed px-2">
                A transparent, queue-free procurement platform that guarantees
                MSP rates, instant quality assay, and direct bank payments — no
                middlemen, no deductions, no waiting.
              </p>
              <div className="flex flex-col lg:flex-row items-center justify-center gap-3 lg:gap-4 pt-3 sm:pt-4 w-full max-w-md lg:max-w-none mx-auto">
                <a
                  className="w-full lg:w-auto inline-flex items-center justify-center h-[50px] sm:h-[52px] px-8 rounded-full bg-primary-container text-on-primary font-label-lg text-label-lg hover:bg-tertiary active:translate-y-px transition-all shadow-lg shadow-emerald-950/20 gap-2"
                  href="#mission"
                >
                  <span className="material-symbols-outlined text-[20px]">
                    flag
                  </span>
                  <span>Our Mission</span>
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
                  alt="Team of agricultural officers and farmers collaborating at a modern procurement centre"
                  className="w-full h-64 sm:h-80 md:h-[420px] lg:h-[480px] object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
                  src="https://images.unsplash.com/photo-1523348837708-15d4a09cfac2?auto=format&fit=crop&w=1600&q=80"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/70 via-emerald-950/20 to-transparent" />
                <div className="absolute bottom-4 left-4 sm:bottom-5 sm:left-6 text-left text-white max-w-[90%]">
                  <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full text-xs sm:text-label-sm font-label-sm bg-black/50 backdrop-blur-md border border-white/20 text-emerald-200 mb-1.5">
                    <span
                      className="material-symbols-outlined text-[16px] text-emerald-400"
                      data-weight="fill"
                    >
                      diversity_3
                    </span>
                    Farmer-First Procurement Network
                  </span>
                  <p className="text-xs sm:text-sm font-medium text-white/90">
                    Built with farmers, for farmers — across 14 states
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* MISSION / STORY */}
        <MissionSection />

        {/* IMPACT STATS */}
        <StatsSection />

        {/* VALUES */}
        <ValuesSection />

        {/* TEAM */}
        <TeamSection />

        {/* CTA */}
        <CTASection />
      </main>

      <Footer />
    </div>
  );
}

/* ---------- Mission ---------- */

function MissionSection() {
  return (
    <section
      className="py-16 sm:py-20 md:py-28 relative z-10 border-t border-emerald-900/10 bg-gradient-to-b from-transparent via-emerald-50/30 to-transparent"
      id="mission"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-margin-desktop">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center">
          <div className="scroll-reveal">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-label-sm font-label-sm bg-emerald-100/70 border border-emerald-300/40 text-emerald-900 font-bold mb-3 backdrop-blur-sm shadow-xs">
              <span className="material-symbols-outlined text-[16px] text-emerald-700">
                eco
              </span>
              Our Story
            </span>
            <h2 className="text-2xl sm:text-headline-lg-mobile md:text-headline-lg font-headline-lg text-primary tracking-tight mb-4">
              Born in the Fields, Built for the Fields.
            </h2>
            <div className="space-y-4 text-sm sm:text-body-md font-body-md text-on-surface-variant leading-relaxed">
              <p>
                In 2018, our founders — a group of agri-engineers and farmers'
                sons — watched their own families wait three days in a mandi
                queue only to receive an unfair weight slip and a delayed
                payment.
              </p>
              <p>
                That frustration became our blueprint. We built a digital
                procurement layer that replaces chaos with clarity: pre-booked
                slots, IoT-verified weighbridges, AI-based quality assay, and
                DBT payments that hit the bank within 24 hours.
              </p>
              <p>
                Today, over <strong>1.2 lakh farmers</strong> across{" "}
                <strong>14 states</strong> use our network to sell their harvest
                with dignity, transparency, and zero wait time.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/70 backdrop-blur-md border border-white/60 text-primary text-label-sm font-bold shadow-sm">
                <span className="material-symbols-outlined text-[18px] text-emerald-700">
                  verified_user
                </span>
                Govt. Registered Platform
              </div>
              <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/70 backdrop-blur-md border border-white/60 text-primary text-label-sm font-bold shadow-sm">
                <span className="material-symbols-outlined text-[18px] text-emerald-700">
                  public
                </span>
                14 States • 320+ Mandis
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:gap-5 scroll-reveal-up">
            <div className="rounded-3xl overflow-hidden border border-white/60 shadow-lg bg-white/40 backdrop-blur-sm p-1.5">
              <img
                alt="Farmer using smartphone app in wheat field"
                className="w-full h-40 sm:h-52 md:h-60 object-cover rounded-2xl"
                src="https://images.unsplash.com/photo-1592982537447-7440770cbfc9?auto=format&fit=crop&w=800&q=80"
              />
            </div>
            <div className="rounded-3xl overflow-hidden border border-white/60 shadow-lg bg-white/40 backdrop-blur-sm p-1.5 mt-6 sm:mt-8">
              <img
                alt="Digital weighing scale at procurement centre"
                className="w-full h-40 sm:h-52 md:h-60 object-cover rounded-2xl"
                src="https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=800&q=80"
              />
            </div>
            <div className="rounded-3xl overflow-hidden border border-white/60 shadow-lg bg-white/40 backdrop-blur-sm p-1.5 -mt-2 sm:-mt-4">
              <img
                alt="Officer inspecting grain quality in lab"
                className="w-full h-40 sm:h-52 md:h-60 object-cover rounded-2xl"
                src="https://images.unsplash.com/photo-1595475207225-428b62bda831?auto=format&fit=crop&w=800&q=80"
              />
            </div>
            <div className="rounded-3xl overflow-hidden border border-white/60 shadow-lg bg-white/40 backdrop-blur-sm p-1.5 mt-4 sm:mt-6">
              <img
                alt="Farmer receiving DBT payment confirmation on phone"
                className="w-full h-40 sm:h-52 md:h-60 object-cover rounded-2xl"
                src="https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=800&q=80"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- Impact Stats ---------- */

const stats = [
  {
    value: "1.2 Lakh+",
    label: "Farmers Served",
    icon: "groups",
    color: "text-primary",
    bg: "bg-emerald-100/70 border-emerald-200/50",
  },
  {
    value: "₹840 Cr+",
    label: "Direct Payments Released",
    icon: "account_balance_wallet",
    color: "text-blue-900",
    bg: "bg-blue-100/70 border-blue-200/50",
  },
  {
    value: "320+",
    label: "Procurement Centres",
    icon: "warehouse",
    color: "text-amber-900",
    bg: "bg-amber-100/70 border-amber-200/50",
  },
  {
    value: "24 Hrs",
    label: "Average Payment SLA",
    icon: "schedule",
    color: "text-teal-900",
    bg: "bg-teal-100/70 border-teal-200/50",
  },
];

function StatsSection() {
  return (
    <section className="py-14 sm:py-16 md:py-20 relative z-10 border-t border-emerald-900/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-margin-desktop">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 lg:gap-7">
          {stats.map((s, i) => (
            <div
              key={s.label}
              className="bg-white/70 backdrop-blur-md border border-white/60 shadow-sm hover:shadow-xl hover:border-emerald-300/50 transition-all duration-300 rounded-3xl p-5 sm:p-6 flex flex-col items-start scroll-reveal-up"
              style={{ transitionDelay: `${50 + i * 80}ms` }}
            >
              <div
                className={`w-11 h-11 rounded-2xl ${s.bg} border flex items-center justify-center ${s.color} mb-4 shadow-xs`}
              >
                <span className="material-symbols-outlined text-[24px]">
                  {s.icon}
                </span>
              </div>
              <div className="text-2xl sm:text-3xl font-headline-lg text-primary tracking-tight">
                {s.value}
              </div>
              <div className="text-xs sm:text-label-sm font-label-sm text-on-surface-variant mt-1">
                {s.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- Values ---------- */

const values = [
  {
    icon: "visibility",
    iconBg: "bg-emerald-100/70 border-emerald-200/50",
    iconColor: "text-primary",
    title: "Radical Transparency",
    tag: "No Hidden Cuts",
    tagClass: "bg-emerald-100 text-emerald-800",
    desc: "Every weight, grade, and deduction is visible to the farmer in real time — on-screen, on SMS, and in the app.",
  },
  {
    icon: "handshake",
    iconBg: "bg-blue-100/70 border-blue-200/50",
    iconColor: "text-blue-900",
    title: "Farmer Dignity First",
    tag: "Zero Middlemen",
    tagClass: "bg-blue-100 text-blue-800",
    desc: "We remove commission agents from the value chain so the farmer keeps 100% of the MSP entitlement.",
  },
  {
    icon: "bolt",
    iconBg: "bg-amber-100/70 border-amber-200/50",
    iconColor: "text-amber-900",
    title: "Speed as a Service",
    tag: "10-Min Clearance",
    tagClass: "bg-amber-100 text-amber-900",
    desc: "Slot-based arrival, QR gate entry, and automated weighing cut the entire mandi visit to under 10 minutes.",
  },
  {
    icon: "science",
    iconBg: "bg-purple-100/70 border-purple-200/50",
    iconColor: "text-purple-900",
    title: "Technology with Empathy",
    tag: "Voice-First Design",
    tagClass: "bg-purple-100 text-purple-800",
    desc: "Regional-language voice alerts and assisted helplines ensure no farmer is left behind by digitisation.",
  },
  {
    icon: "verified_user",
    iconBg: "bg-teal-100/70 border-teal-200/50",
    iconColor: "text-teal-900",
    title: "Accountable Governance",
    tag: "Audited Process",
    tagClass: "bg-teal-100 text-teal-800",
    desc: "Every transaction is time-stamped and audit-ready, with government-certified weighbridges and lab slips.",
  },
  {
    icon: "diversity_3",
    iconBg: "bg-emerald-100/70 border-emerald-200/50",
    iconColor: "text-primary",
    title: "Community Owned",
    tag: "Farmer Advisory Board",
    tagClass: "bg-emerald-100 text-emerald-800",
    desc: "A rotating advisory board of practising farmers reviews every major product decision we make.",
  },
];

function ValuesSection() {
  return (
    <section
      className="py-16 sm:py-20 md:py-28 relative z-10 border-t border-emerald-900/10 bg-gradient-to-b from-transparent via-emerald-50/30 to-transparent"
      id="values"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-margin-desktop">
        <div className="flex flex-col md:items-start justify-between mb-12 sm:mb-16 gap-5 sm:gap-6 scroll-reveal">
          <div>
            <span className="inline-block px-3 py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed text-label-sm font-label-sm font-bold uppercase tracking-wider mb-2">
              What We Stand For
            </span>
            <h2 className="text-2xl sm:text-headline-lg-mobile md:text-headline-lg font-headline-lg text-primary mt-1 tracking-tight">
              The Values Behind Every Weighing Slip
            </h2>
          </div>
          <p className="text-sm sm:text-body-md font-body-md text-on-surface-variant max-w-md leading-relaxed">
            Our product decisions, field operations, and payment pipelines are
            all anchored to six non-negotiable principles.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 lg:gap-7">
          {values.map((v, i) => (
            <div
              key={v.title}
              className="bg-white/70 backdrop-blur-md border border-white/60 shadow-sm hover:shadow-xl hover:border-emerald-300/50 transition-all duration-300 rounded-3xl p-6 sm:p-7 flex flex-col justify-between scroll-reveal-up"
              style={{ transitionDelay: `${50 + i * 50}ms` }}
            >
              <div>
                <div
                  className={`w-12 h-12 rounded-2xl ${v.iconBg} border flex items-center justify-center ${v.iconColor} mb-5 sm:mb-6 shadow-xs`}
                >
                  <span className="material-symbols-outlined text-[28px]">
                    {v.icon}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 mb-2.5 flex-wrap">
                  <h3 className="text-headline-sm font-headline-sm text-on-surface">
                    {v.title}
                  </h3>
                  <span
                    className={`px-2.5 py-0.5 rounded-full ${v.tagClass} text-label-sm font-label-sm font-bold`}
                  >
                    {v.tag}
                  </span>
                </div>
                <p className="text-sm text-emerald-950/80 leading-relaxed font-body-md">
                  {v.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- Team ---------- */

const team = [
  {
    name: "Dr. Ramesh Patil",
    role: "Founder & CEO",
    bio: "Third-generation farmer and IIT agri-engineering alumnus. Leads field operations and government partnerships.",
    img: "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=400&q=80",
  },
  {
    name: "Sunita Devi",
    role: "Head of Farmer Success",
    bio: "Former KVK extension officer. Built our regional voice-alert system and 24/7 helpline in 8 dialects.",
    img: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80",
  },
  {
    name: "Arjun Mehta",
    role: "CTO",
    bio: "Built the IoT weighbridge and AI assay stack. Previously led fintech infrastructure at a national payments network.",
    img: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=400&q=80",
  },
  {
    name: "Kavita Rao",
    role: "Head of Payments & Compliance",
    bio: "Ex-banker specialising in DBT rails and audit-ready settlement pipelines across state procurement boards.",
    img: "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=400&q=80",
  },
];

function TeamSection() {
  return (
    <section
      className="py-16 sm:py-20 md:py-28 relative z-10 border-t border-emerald-900/10"
      id="team"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-margin-desktop">
        <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16 scroll-reveal">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-label-sm font-label-sm bg-emerald-100/70 border border-emerald-300/40 text-emerald-900 font-bold mb-3 backdrop-blur-sm shadow-xs">
            <span className="material-symbols-outlined text-[16px] text-emerald-700">
              groups
            </span>
            The People Behind the Platform
          </span>
          <h2 className="text-2xl sm:text-headline-lg-mobile md:text-headline-lg font-headline-lg text-primary tracking-tight px-2">
            Field Experts, Engineers &amp; Farmers
          </h2>
          <p className="text-sm sm:text-body-md md:text-body-lg font-body-lg text-on-surface-variant mt-2.5 max-w-2xl mx-auto px-2">
            A leadership team that has actually stood in the mandi queue — and
            is now engineering it out of existence.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6 lg:gap-7">
          {team.map((member, i) => (
            <div
              key={member.name}
              className="bg-white/70 backdrop-blur-md border border-white/60 shadow-sm hover:shadow-xl hover:border-emerald-300/50 transition-all duration-300 rounded-3xl overflow-hidden flex flex-col group scroll-reveal-up"
              style={{ transitionDelay: `${50 + i * 80}ms` }}
            >
              <div className="relative h-56 sm:h-60 bg-surface-container overflow-hidden">
                <img
                  alt={member.name}
                  className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500 ease-out"
                  src={member.img}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-emerald-950/50 via-transparent to-transparent" />
                <div className="absolute bottom-3 left-3 right-3">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/85 backdrop-blur-md text-label-sm font-label-sm text-primary font-bold border border-white/60 shadow-xs">
                    <span className="material-symbols-outlined text-[14px] text-emerald-700">
                      badge
                    </span>
                    {member.role}
                  </div>
                </div>
              </div>
              <div className="p-5 sm:p-6 flex-1 flex flex-col">
                <h3 className="text-headline-sm font-headline-sm text-primary mb-1.5">
                  {member.name}
                </h3>
                <p className="text-sm text-emerald-950/80 leading-relaxed font-body-md">
                  {member.bio}
                </p>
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
              waving_hand
            </span>
            Join the Movement
          </span>
          <h2 className="text-2xl sm:text-headline-lg-mobile md:text-headline-lg font-headline-lg text-primary tracking-tight mb-3">
            Ready to Skip the Mandi Queue?
          </h2>
          <p className="text-sm sm:text-body-md font-body-md text-on-surface-variant max-w-xl mx-auto leading-relaxed mb-7">
            Book your first slot today or call our toll-free helpline. Our field
            team will walk you through every step — in your language.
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
