import React, { useState } from "react";

const navLinks = [
  { label: "About Us", href: "about" },
  { label: "Features", href: "features" },
];

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="w-full sticky top-3 md:top-4 z-50 px-3 sm:px-4 md:px-margin-desktop transition-all duration-300">
      <div className="max-w-7xl mx-auto bg-[#0d3829]/90 md:bg-[#0d3829]/80 backdrop-blur-md border border-white/10 rounded-full shadow-lg text-white px-4 sm:px-6 md:px-8 py-3 md:py-3.5 flex items-center justify-between transition-all duration-300">
        <a
          className="flex items-center gap-2.5 sm:gap-3 group min-w-0"
          href="#"
        >
          <div className="w-9 h-9 sm:w-10 sm:h-10 md:w-11 md:h-11 rounded-xl bg-emerald-600/30 border border-emerald-400/30 text-emerald-300 flex items-center justify-center shadow-inner group-hover:scale-105 transition-transform duration-200 shrink-0">
            <span
              className="material-symbols-outlined text-[22px] sm:text-[24px] md:text-[26px]"
              data-weight="fill"
            >
              eco
            </span>
          </div>
          <div className="truncate">
            <span className="text-sm sm:text-base md:text-headline-md font-headline-md text-white tracking-tight leading-none block truncate">
              KisanSetu <span className="hidden sm:inline">Procurement</span>
            </span>
            <span className="text-[10px] sm:text-[11px] md:text-label-sm font-label-sm text-emerald-200/80 flex items-center gap-1.5 mt-0.5 truncate">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block animate-pulse shrink-0" />
              <span className="hidden sm:inline">
                Direct Benefit Transfer (DBT) Mandi Network
              </span>
              <span className="sm:hidden">Procurement Portal • DBT</span>
            </span>
          </div>
        </a>

        <nav className="hidden lg:flex items-center space-x-8 text-label-md font-label-md font-medium text-emerald-100">
          {navLinks.map((link) => (
            <a
              key={link.href}
              className="hover:text-white transition-colors duration-150 py-1"
              href={link.href}
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden lg:flex items-center gap-3 lg:gap-4">
          <a
            className="text-emerald-100 hover:text-white font-label-md text-label-md font-bold px-3 py-1.5 rounded-full hover:bg-white/5 transition-colors duration-150"
            href="login"
          >
            Login
          </a>
          <a
            className="inline-flex items-center justify-center h-[40px] md:h-[44px] px-5 md:px-6 rounded-full bg-emerald-400 text-[#07241a] font-label-lg text-label-lg font-bold hover:bg-emerald-300 active:translate-y-px transition-all shadow-md shadow-emerald-950/20"
            href="register"
          >
            Register
          </a>
        </div>

        <button
          aria-controls="mobile-nav-drawer"
          aria-expanded={menuOpen}
          aria-label="Toggle navigation menu"
          onClick={() => setMenuOpen((v) => !v)}
          className="lg:hidden w-11 h-11 rounded-full bg-white/10 hover:bg-white/15 border border-white/20 flex items-center justify-center text-emerald-200 transition-colors shrink-0"
        >
          <span className="material-symbols-outlined text-[24px]">
            {menuOpen ? "close" : "menu"}
          </span>
        </button>
      </div>

      {menuOpen && (
        <div className="lg:hidden max-w-7xl mx-auto mt-2 transition-all duration-300">
          <div className="bg-[#0b3325]/95 backdrop-blur-xl border border-white/15 rounded-3xl p-5 shadow-2xl text-white flex flex-col gap-4">
            <nav className="flex flex-col space-y-1 font-label-md text-emerald-100">
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  onClick={() => setMenuOpen(false)}
                  className="px-4 py-3 rounded-2xl hover:bg-white/10 text-base font-medium flex items-center justify-between transition-colors"
                  href={link.href}
                >
                  <span>{link.label}</span>
                  <span className="material-symbols-outlined text-[18px] text-emerald-400">
                    arrow_forward
                  </span>
                </a>
              ))}
            </nav>
            <div className="h-px bg-white/10 w-full" />
            <div className="flex flex-col gap-2.5 pt-1">
              <a
                onClick={() => setMenuOpen(false)}
                className="w-full text-center py-3 rounded-full border border-emerald-400/40 text-emerald-200 font-label-lg text-sm font-bold hover:bg-white/5 active:bg-white/10 transition-colors"
                href="#login"
              >
                Login
              </a>
              <a
                onClick={() => setMenuOpen(false)}
                className="w-full text-center py-3.5 rounded-full bg-emerald-400 text-[#07241a] font-label-lg text-sm font-bold hover:bg-emerald-300 active:scale-[0.99] transition-all shadow-md shadow-emerald-950/30"
                href="#register"
              >
                Register
              </a>
              <a
                className="w-full flex items-center justify-center gap-2 py-3 rounded-full bg-white/10 text-emerald-100 font-label-md text-sm font-medium hover:bg-white/15 transition-colors mt-1"
                href="tel:18001801551"
              >
                <span className="material-symbols-outlined text-[18px] text-emerald-300">
                  call
                </span>
                <span>Call 1800-180-1551</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
