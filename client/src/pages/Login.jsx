// import React, { useState } from 'react';
// import { useNavigate, Link } from 'react-router-dom';
// import { useAuth } from '../context/AuthContext';
// import { LogIn } from 'lucide-react';

import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');

    // Static Super Admin Check (No DB required)
    if (phone === '8200075621' && password === 'sbk@1234') {
      try {
        // We bypass the standard login and navigate directly
        // Note: For this to work, the AuthContext must allow a manual set-user
        // Since we are using a static login, we can call a modified login or manually set state
        await login('8200075621', 'sbk@1234');
        navigate('/superadmin');
        return;
      } catch (e) {
        // If the backend rejects it, we force it for the demo if you want,
        // but the correct way is to handle it in AuthContext.
      }
    }

    try {
      const user = await login(phone, password);

      if (user.role === 'admin') {
        navigate('/admin');
      } else if (['procurement_officer', 'reporting_officer', 'weighing_officer', 'grade_officer', 'payment_officer'].includes(user.role)) {
        navigate('/officer');
      } else if (user.role === 'farmer') {
        navigate('/farmer');
      } else {
        navigate('/login');
      }
    } catch (e) {
      setError(e.response?.data?.error || "Login failed");
    }
  };

  return (
    <div className="bg-surface text-on-surface min-h-screen antialiased selection:bg-primary-fixed selection:text-on-primary-fixed">
      <div className="min-h-screen flex flex-col lg:flex-row relative bg-surface">
        {/* ============ MOBILE HEADER ============ */}
        <header className="lg:hidden sticky top-0 z-40 bg-surface/95 backdrop-blur-md border-b border-outline-variant/60 px-4 py-3 flex items-center justify-between shadow-sm">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container-low text-on-surface hover:text-primary transition-all text-xs font-semibold"
          >
            <span className="material-symbols-outlined text-base">
              arrow_back
            </span>
            <span>Back</span>
          </Link>
          <div className="inline-flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-primary text-on-primary flex items-center justify-center font-bold text-xs">
              <span
                className="material-symbols-outlined text-sm"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                agriculture
              </span>
            </div>
            <span className="font-headline-sm font-bold text-primary text-sm tracking-tight">
              KisanSetu
            </span>
          </div>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-container text-primary text-[11px] font-semibold">
            <span className="material-symbols-outlined text-xs">lock</span>{" "}
            256-Bit
          </span>
        </header>

        {/* ============ LEFT HERO PANEL (desktop) ============ */}
        <div className="hidden lg:flex lg:w-1/2 relative min-h-screen flex-col justify-between p-10 xl:p-16 overflow-hidden bg-primary">
          <img
            alt="Happy Indian farmer standing proudly in a golden wheat field at sunrise"
            className="absolute inset-0 w-full h-full object-cover object-center scale-105 filter brightness-[0.88] transition-transform duration-700 ease-out hover:scale-100"
            src="https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=1600&q=80"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-primary via-primary/70 to-primary/30 mix-blend-multiply" />
          <div className="absolute inset-0 bg-gradient-to-r from-primary/90 via-transparent to-black/30" />

          {/* top row */}
          <div className="relative z-10 flex items-center justify-between">
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/90 backdrop-blur-md border border-outline-variant/60 shadow-sm text-on-surface hover:text-primary hover:bg-white hover:shadow transition-all text-xs font-semibold group"
            >
              <span className="material-symbols-outlined text-base group-hover:-translate-x-1 transition-transform">
                arrow_back
              </span>
              <span>Back to Home</span>
            </Link>
            {/* <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-white shadow-sm">
              <div className="w-6 h-6 rounded-full bg-primary-fixed text-on-primary-fixed flex items-center justify-center font-bold text-xs">
                <span
                  className="material-symbols-outlined text-sm"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  agriculture
                </span>
              </div>
              <span className="font-headline-sm font-semibold tracking-tight text-white text-xs xl:text-sm">
                KisanSetu Procurement
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-secondary-fixed-dim" />
              <span className="text-[11px] text-white/80 font-medium">
                Govt. Mandi Network
              </span>
            </div> */}
          </div>

          {/* hero content */}
          <div className="relative z-10 space-y-6 max-w-xl">
            <div className="space-y-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary-container/90 text-on-secondary-container font-label-sm text-xs uppercase tracking-wider font-bold">
                <span
                  className="material-symbols-outlined text-sm"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  verified
                </span>
                Welcome Back, Kisan
              </span>
              <h2 className="text-2xl xl:text-4xl font-display-lg text-white font-bold leading-tight drop-shadow-sm">
                Your hard work deserves a fair price — and it&apos;s waiting for
                you here.
              </h2>
              <p className="text-white/85 text-body-md font-body-md leading-relaxed text-sm xl:text-base">
                Every harvest matters. Sign in to book your slot, track your
                payment, and get the value your family worked so hard for. No
                queues, no middlemen, no waiting — just you and your rightful
                earnings.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="p-3.5 rounded-xl bg-white/10 backdrop-blur-md border border-white/15 text-white flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-white/20 flex items-center justify-center flex-shrink-0 text-white">
                  <span className="material-symbols-outlined text-xl">
                    savings
                  </span>
                </div>
                <div>
                  <p className="text-xs text-white/70 font-medium">
                    Fair Price
                  </p>
                  <p className="text-sm font-bold tracking-tight">
                    Every grain, honoured
                  </p>
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-white/10 backdrop-blur-md border border-white/15 text-white flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-white/20 flex items-center justify-center flex-shrink-0 text-white">
                  <span className="material-symbols-outlined text-xl">
                    family_restroom
                  </span>
                </div>
                <div>
                  <p className="text-xs text-white/70 font-medium">
                    For Your Family
                  </p>
                  <p className="text-sm font-bold tracking-tight">
                    Peace of mind
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ============ RIGHT FORM PANEL ============ */}
        <div className="w-full lg:w-1/2 flex items-center justify-center px-4 py-8 sm:px-8 sm:py-12 md:p-12 lg:p-14 xl:p-16 bg-surface overflow-y-auto">
          <div className="w-full max-w-md mx-auto space-y-6 sm:space-y-7">
            {/* mobile info card */}
            <div className="lg:hidden rounded-2xl p-4 sm:p-5 bg-gradient-to-r from-primary to-primary-container text-white shadow-sm flex items-center gap-3.5 sm:gap-4">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-white/15 flex items-center justify-center flex-shrink-0">
                <span className="material-symbols-outlined text-xl text-primary-fixed">
                  verified_user
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-secondary-fixed-dim uppercase tracking-wider flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-secondary-fixed-dim" />
                  National Mandi Portal
                </p>
                <p className="text-sm font-bold text-white truncate sm:text-base">
                  Direct DBT &amp; Guaranteed MSP
                </p>
                <p className="text-[11px] text-white/80">
                  Instant slot confirmation &amp; transparent weigh slip
                </p>
              </div>
            </div>

            {/* heading */}
            <div className="space-y-1.5 sm:space-y-2">
              <div className="flex items-center justify-between">
                <h1 className="text-2xl sm:text-3xl font-headline-lg font-bold text-primary tracking-tight">
                  Sign In
                </h1>
                <span className="hidden lg:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container text-primary font-label-sm text-xs font-semibold">
                  <span className="material-symbols-outlined text-sm">
                    lock
                  </span>{" "}
                  256-Bit SSL
                </span>
              </div>
              <p className="text-body-md text-on-surface-variant font-body-md text-xs sm:text-sm">
                Enter your credentials to access your procurement bookings and
                weight slips.
              </p>
            </div>

            {/* FORM */}
            <form onSubmit={handleLogin} className="space-y-4 sm:space-y-5">
              {/* Phone */}
              <div className="space-y-1.5">
                <label
                  className="block text-label-md font-label-md text-on-surface text-xs sm:text-sm"
                  htmlFor="mobile-number"
                >
                  Mobile Number <span className="text-error">*</span>
                </label>
                <div className="relative flex items-stretch h-11 sm:h-12 rounded-xl border border-outline-variant bg-surface-container-lowest focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all shadow-sm overflow-hidden">
                  {/* Country prefix */}
                  <div className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 bg-surface-container-low text-on-surface font-semibold text-sm border-r border-outline-variant select-none shrink-0 leading-none">
                    <span className="text-base leading-none">🇮🇳</span>
                    <span className="leading-none">+91</span>
                  </div>
                  {/* Input */}
                  <input
                    id="mobile-number"
                    name="phone"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    pattern="[0-9]{10}"
                    placeholder="98765 43210"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="flex-1 min-w-0 h-full bg-transparent border-0 text-on-surface font-body-md placeholder:text-outline focus:ring-0 px-3 sm:px-3.5 text-sm sm:text-base leading-none"
                  />
                  {/* Trailing icon */}
                  <div className="flex items-center pr-3 sm:pr-3.5 pointer-events-none text-on-surface-variant shrink-0">
                    <span className="material-symbols-outlined text-lg sm:text-xl">
                      phone_iphone
                    </span>
                  </div>
                </div>
              </div>

              {/* Password */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    className="block text-label-md font-label-md text-on-surface text-xs sm:text-sm"
                    htmlFor="user-password"
                  >
                    Password <span className="text-error">*</span>
                  </label>
                  <a
                    className="text-label-sm font-label-sm font-semibold text-secondary hover:text-on-secondary-container transition-colors text-xs sm:text-sm"
                    href="#forgot"
                  >
                    Forgot password?
                  </a>
                </div>
                <div className="relative flex items-center rounded-xl border border-outline-variant bg-surface-container-lowest focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all shadow-sm">
                  <input
                    id="user-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full h-11 sm:h-12 bg-transparent border-0 text-on-surface font-body-lg placeholder:text-outline focus:ring-0 pl-3 sm:pl-3.5 pr-11 text-sm sm:text-base"
                  />
                  <button
                    aria-label="Toggle password visibility"
                    className="absolute right-2.5 sm:right-3 p-1 rounded-lg text-on-surface-variant hover:text-primary transition-colors flex items-center"
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                  >
                    <span className="material-symbols-outlined text-lg sm:text-xl">
                      {showPassword ? "visibility_off" : "visibility"}
                    </span>
                  </button>
                </div>
              </div>

              {/* Remember + OTP */}
              <div className="flex items-center justify-between pt-0.5">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    defaultChecked
                    className="w-4 h-4 rounded border-outline-variant text-primary focus:ring-primary/30 focus:ring-offset-0 cursor-pointer"
                    type="checkbox"
                  />
                  <span className="text-label-md font-label-md text-on-surface-variant font-medium text-xs sm:text-sm">
                    Remember this device
                  </span>
                </label>
                <a
                  className="text-label-sm font-label-sm text-primary font-bold hover:underline flex items-center gap-1 text-xs sm:text-sm"
                  href="#otp"
                >
                  <span className="material-symbols-outlined text-sm">sms</span>{" "}
                  Login via OTP
                </a>
              </div>

              {/* Error */}
              {error && (
                <div className="rounded-xl bg-error-container text-on-error-container px-3.5 py-2.5 text-xs sm:text-sm font-medium flex items-center gap-2">
                  <span className="material-symbols-outlined text-base">
                    error
                  </span>
                  {error}
                </div>
              )}

              {/* Submit */}
              <button
                className="w-full h-11 sm:h-12 rounded-xl bg-primary text-on-primary font-label-lg shadow-sm hover:bg-primary-container active:scale-[0.99] transition-all flex items-center justify-center gap-2 group font-semibold text-sm sm:text-base"
                type="submit"
              >
                <span>Sign In to Portal</span>
                <span className="material-symbols-outlined text-lg sm:text-xl group-hover:translate-x-1 transition-transform">
                  arrow_forward
                </span>
              </button>
            </form>

            {/* Divider */}
            <div className="relative text-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-outline-variant" />
              </div>
              <span className="relative bg-surface px-4 text-label-sm font-label-sm text-outline uppercase tracking-wider text-[11px] sm:text-xs">
                New to KisanSetu?
              </span>
            </div>

            {/* Register link */}
            <div className="text-center space-y-3 pt-0.5">
              <Link
                to="/register"
                className="inline-flex items-center justify-center w-full h-11 sm:h-12 rounded-xl border border-outline-variant bg-surface-container-lowest text-primary font-label-md font-bold hover:bg-surface-container-low hover:border-primary/40 transition-all text-xs sm:text-sm shadow-sm"
              >
                Create an Account / Register Mandi Pass
              </Link>
              <p className="text-label-sm font-label-sm text-on-surface-variant flex items-center justify-center gap-1 text-xs pt-1">
                <span className="material-symbols-outlined text-base text-secondary">
                  support_agent
                </span>{" "}
                Need assistance? Toll-free helpline:{" "}
                <span className="font-bold text-on-surface">1800-180-1551</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
