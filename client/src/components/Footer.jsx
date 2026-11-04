import React, { useState } from "react";

const quickNav = [
  { label: "About Us", href: "#about" },
  { label: "Features", href: "#features" },
  { label: "Crop Standards", href: "#" },
  { label: "DBT Status Guide", href: "#" },
];

const supportLinks = [
  { label: "Kisan Call Center", href: "#" },
  { label: "Grievance Redressal", href: "#" },
  { label: "District Mandi Officers", href: "#" },
];

const legalLinks = [
  { label: "Farmer Privacy Charter", href: "#" },
  { label: "MSP Policy Guidelines", href: "#" },
  { label: "Security & Encryption", href: "#" },
  { label: "Terms of Service", href: "#" },
];

export default function Footer() {
  return (
    <footer className="w-full bg-[#082018]/95 backdrop-blur-md text-emerald-100/90 border-t border-emerald-900/40 mt-auto relative z-20">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 md:px-margin-desktop py-12 sm:py-16 md:py-20 flex flex-col gap-10">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 sm:gap-10 pb-10 sm:pb-12 border-b border-emerald-900/50">
          <div className="sm:col-span-2 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-700/40 border border-emerald-500/30 text-emerald-300 flex items-center justify-center shadow-inner">
                <span
                  className="material-symbols-outlined text-[24px]"
                  data-weight="fill"
                >
                  eco
                </span>
              </div>
              <span className="text-headline-sm font-headline-sm text-white">
                KisanSetu Procurement
              </span>
            </div>
            <p className="text-sm text-emerald-200/70 max-w-sm leading-relaxed font-body-md">
              Empowering farmers with transparent digital mandi scheduling,
              instant weight calibration, and zero-delay DBT bank settlements.
            </p>
            <div className="flex items-center gap-2 text-label-sm font-label-sm text-emerald-300 font-bold pt-1">
              <span
                className="material-symbols-outlined text-[18px] text-amber-400"
                data-weight="fill"
              >
                verified
              </span>
              <span>
                Ministry of Agriculture &amp; Farmers Welfare, Govt of India
              </span>
            </div>
          </div>

          <div>
            <h4 className="text-headline-sm font-headline-sm text-white mb-3.5">
              Quick Navigation
            </h4>
            <ul className="space-y-2.5 text-label-md font-label-md">
              {quickNav.map((l) => (
                <li key={l.label}>
                  <a
                    className="text-emerald-200/70 hover:text-white transition-colors duration-150"
                    href={l.href}
                  >
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-headline-sm font-headline-sm text-white mb-3.5">
              Support &amp; Helpline
            </h4>
            <ul className="space-y-2.5 text-label-md font-label-md">
              <li>
                <a
                  className="text-emerald-300 font-bold hover:underline flex items-center gap-1.5"
                  href="tel:18001801551"
                >
                  <span className="material-symbols-outlined text-[16px]">
                    call
                  </span>{" "}
                  1800-180-1551
                </a>
              </li>
              {supportLinks.map((l) => (
                <li key={l.label}>
                  <a
                    className="text-emerald-200/70 hover:text-white transition-colors duration-150"
                    href={l.href}
                  >
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-headline-sm font-headline-sm text-white mb-3.5">
              Legal &amp; Transparency
            </h4>
            <ul className="space-y-2.5 text-label-md font-label-md">
              {legalLinks.map((l) => (
                <li key={l.label}>
                  <a
                    className="text-emerald-200/70 hover:text-white transition-colors duration-150"
                    href={l.href}
                  >
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row justify-between items-center gap-4 text-center lg:text-left text-label-sm font-label-sm text-emerald-200/60">
          <p>
            © 2025 KisanSetu Agricultural Procurement System. Certified Mandi
            Network.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 text-label-sm font-label-sm font-bold">
            <span className="inline-flex items-center gap-1.5 text-emerald-300 bg-emerald-900/60 backdrop-blur-sm px-3 py-1.5 rounded-full border border-emerald-700/50 shadow-xs">
              <span
                className="material-symbols-outlined text-[16px]"
                data-weight="fill"
              >
                check_circle
              </span>
              100% Direct DBT
            </span>
            <span className="inline-flex items-center gap-1.5 text-emerald-300 bg-emerald-900/60 backdrop-blur-sm px-3 py-1.5 rounded-full border border-emerald-700/50 shadow-xs">
              <span className="material-symbols-outlined text-[16px]">
                security
              </span>
              Data Protected
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
