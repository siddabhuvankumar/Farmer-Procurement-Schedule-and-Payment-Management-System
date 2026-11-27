// import React, { useState } from 'react';
// import { useNavigate, Link } from 'react-router-dom';
// import { useAuth } from '../context/AuthContext';
// import { UserPlus, ShieldCheck } from 'lucide-react';

// export default function Register() {
//   const [role, setRole] = useState('farmer');
//   const [form, setForm] = useState({
//     name: '', phone: '', password: '', role: 'farmer',
//     village: '', district: '', state: '', landSize: '',
//     orgName: '', orgCode: '', orgContact: ''
//   });
//   const [error, setError] = useState('');
//   const { register } = useAuth();
//   const navigate = useNavigate();

//   const handleRegister = async (e) => {
//     e.preventDefault();
//     setError('');
//     try {
//       await register(form);
//       if (role === 'admin') {
//         alert("Registration submitted! Your account is pending Super Admin approval.");
//         navigate('/login');
//       } else {
//         navigate('/farmer');
//       }
//     } catch (e) {
//       setError(e.response?.data?.error || 'Registration failed');
//     }
//   };

//   return (
//     <div className="max-w-3xl mx-auto mt-10 bg-white p-8 rounded-xl shadow-lg">
//       <div className="flex flex-col items-center mb-8">
//         <div className={`p-3 rounded-full text-white mb-4 transition-colors ${role === 'admin' ? 'bg-indigo-600' : 'bg-primary-500'}`}>
//           {role === 'admin' ? <ShieldCheck size={32} /> : <UserPlus size={32} />}
//         </div>
//         <h2 className="text-2xl font-bold text-slate-800">
//           {role === 'admin' ? 'Organization Admin Registration' : 'Farmer Registration'}
//         </h2>
//         <p className="text-slate-500 text-sm text-center">
//           {role === 'admin'
//             ? 'Register your organization. Access will be granted after Super Admin approval.'
//             : 'Create your account to start booking your procurement slots'}
//         </p>
//       </div>

//       <div className="flex justify-center gap-4 mb-8">
//         <button
//           onClick={() => { setRole('farmer'); setForm({...form, role: 'farmer'}); }}
//           className={`px-6 py-2 rounded-full font-bold transition-all ${role === 'farmer' ? 'bg-primary-600 text-white shadow-md' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
//         >
//           Farmer
//         </button>
//         <button
//           onClick={() => { setRole('admin'); setForm({...form, role: 'admin'}); }}
//           className={`px-6 py-2 rounded-full font-bold transition-all ${role === 'admin' ? 'bg-indigo-600 text-white shadow-md' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
//         >
//           Organization Admin
//         </button>
//       </div>

//       <form onSubmit={handleRegister} className="grid grid-cols-1 md:grid-cols-2 gap-6">
//         <div className="space-y-4">
//           <div className="space-y-1">
//             <label className="block text-sm font-medium text-slate-700">Full Name</label>
//             <input type="text" value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-primary-500" required />
//           </div>
//           <div className="space-y-1">
//             <label className="block text-sm font-medium text-slate-700">Phone Number</label>
//             <input type="text" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} className="w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-primary-500" required />
//           </div>
//           <div className="space-y-1">
//             <label className="block text-sm font-medium text-slate-700">Password</label>
//             <input type="password" value={form.password} onChange={e => setForm({...form, password: e.target.value})} className="w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-primary-500" required />
//           </div>

//           {role === 'admin' ? (
//             <div className="space-y-4 p-4 bg-indigo-50 rounded-xl border border-indigo-100">
//               <p className="text-xs font-black text-indigo-600 uppercase">Organization Details</p>
//               <div className="space-y-1">
//                 <label className="block text-xs font-medium text-slate-600">Organization Name</label>
//                 <input name="orgName" value={form.orgName} onChange={e => setForm({...form, orgName: e.target.value})} className="w-full p-2 border rounded-lg outline-none" required />
//               </div>
//               <div className="space-y-1">
//                 <label className="block text-xs font-medium text-slate-600">Organization Code</label>
//                 <input name="orgCode" value={form.orgCode} onChange={e => setForm({...form, orgCode: e.target.value})} className="w-full p-2 border rounded-lg outline-none" required />
//               </div>
//               <div className="space-y-1">
//                 <label className="block text-xs font-medium text-slate-600">Contact Person</label>
//                 <input name="orgContact" value={form.orgContact} onChange={e => setForm({...form, orgContact: e.target.value})} className="w-full p-2 border rounded-lg outline-none" required />
//               </div>
//             </div>
//           ) : (
//             <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
//               <p className="text-xs font-black text-slate-500 uppercase mb-1">Account Role</p>
//               <p className="text-sm font-bold text-primary-600">Farmer Account</p>
//             </div>
//           )}
//         </div>

//         <div className="space-y-4">
//           {role === 'farmer' && (
//             <div className="space-y-1">
//               <label className="block text-sm font-medium text-slate-700">Village</label>
//               <input type="text" value={form.village} onChange={e => setForm({...form, village: e.target.value})} className="w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-primary-500" />
//             </div>
//           )}
//           <div className="space-y-1">
//             <label className="block text-sm font-medium text-slate-700">District</label>
//             <input type="text" value={form.district} onChange={e => setForm({...form, district: e.target.value})} className="w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-primary-500" required />
//           </div>
//           <div className="space-y-1">
//             <label className="block text-sm font-medium text-slate-700">State</label>
//             <input type="text" value={form.state} onChange={e => setForm({...form, state: e.target.value})} className="w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-primary-500" required />
//           </div>
//           {role === 'farmer' && (
//             <div className="space-y-1">
//               <label className="block text-sm font-medium text-slate-700">Land Size (Acres)</label>
//               <input type="number" value={form.landSize} onChange={e => setForm({...form, landSize: e.target.value})} className="w-full p-2 border rounded-lg outline-none focus:ring-2 focus:ring-primary-500" />
//             </div>
//           )}
//         </div>

//         <div className="md:col-span-2">
//           {error && <p className="text-red-500 text-sm mb-4">{error}</p>}
//           <button type="submit" className={`w-full p-2 rounded-lg font-semibold text-white transition-colors ${role === 'admin' ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-primary-600 hover:bg-primary-700'}`}>
//             {role === 'admin' ? 'Submit Organization Request' : 'Register as Farmer'}
//           </button>
//         </div>
//       </form>
//       <p className="text-center mt-6 text-sm text-slate-600">
//         Already have an account? <Link to="/login" className="text-primary-600 font-semibold">Log in here</Link>
//       </p>
//     </div>
//   );
// }

import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Register() {
  const [role, setRole] = useState("farmer");
  const [form, setForm] = useState({
    name: "",
    phone: "",
    password: "",
    role: "farmer",
    village: "",
    district: "",
    state: "",
    landSize: "",
    orgName: "",
    orgCode: "",
    orgContact: "",
  });
  const [error, setError] = useState("");

  // ---- UI-only state ----
  const [showFarmerPassword, setShowFarmerPassword] = useState(false);
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [consent, setConsent] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();
  const isFarmer = role === "farmer";

  // ---- Backend logic UNCHANGED ----
  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await register(form);
      if (role === "admin") {
        alert(
          "Registration submitted! Your account is pending Super Admin approval.",
        );
        navigate("/login");
      } else {
        navigate("/farmer");
      }
    } catch (e) {
      setError(e.response?.data?.error || "Registration failed");
    }
  };

  // =============================================================
  // THEME:
  //   Farmer       → GREEN  (primary)
  //   Organization → BROWN  (secondary)
  // =============================================================
  const theme = isFarmer
    ? {
        // GREEN theme (farmer)
        accent: "bg-primary-container",
        accentHover: "hover:brightness-95",
        accentText: "text-primary-container",
        accentShadow: "shadow-md",
        accentBgSoft: "bg-primary-fixed/40",
        accentBorder: "border-primary-fixed",
        accentRing: "focus:border-primary focus:ring-2 focus:ring-primary/20",
        accentInner: "bg-primary-fixed/30 border-primary-fixed",
        accentInnerText: "text-primary-container",
        accentFocusInput:
          "focus:border-primary-container focus:ring-2 focus:ring-primary-container/20",
        buttonText: "text-on-primary",
        panelBg: "bg-primary",
        panelOverlay:
          "linear-gradient(rgba(0, 54, 41, 0.6) 0%, rgba(0, 54, 41, 0.88) 100%)",
        panelImage:
          'url("https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1600&q=80")', // green farm field
        quoteIconBg: "bg-primary-fixed/30",
        quoteIconBorder: "border-primary-fixed/40",
        quoteIconText: "text-primary-fixed",
        checkboxColor: "text-primary focus:ring-primary/30",
        noticeBg:
          "bg-primary-fixed/30 border-primary-fixed text-on-primary-fixed",
        noticeIcon: "text-primary",
        noticeIconName: "verified",
        mobileHeaderBg: "bg-primary",
        mobileHeaderText: "text-on-primary",
      }
    : {
        // BROWN / AMBER theme (organization)
        accent: "bg-secondary",
        accentHover: "hover:brightness-95",
        accentText: "text-secondary",
        accentShadow: "shadow-md",
        accentBgSoft: "bg-secondary-container/40",
        accentBorder: "border-secondary-container",
        accentRing:
          "focus:border-secondary focus:ring-2 focus:ring-secondary/20",
        accentInner: "bg-secondary-container/30 border-secondary-container",
        accentInnerText: "text-on-secondary-container",
        accentFocusInput:
          "focus:border-secondary focus:ring-2 focus:ring-secondary/20",
        buttonText: "text-on-secondary",
        panelBg: "bg-secondary",
        panelOverlay:
          "linear-gradient(rgba(58, 36, 0, 0.55) 0%, rgba(58, 36, 0, 0.88) 100%)",
        panelImage:
          'url("https://images.unsplash.com/photo-1592982537447-7440770cbfc9?auto=format&fit=crop&w=1600&q=80")', // mandi / grain market
        quoteIconBg: "bg-secondary-container/30",
        quoteIconBorder: "border-secondary-fixed/40",
        quoteIconText: "text-secondary-fixed",
        checkboxColor: "text-secondary focus:ring-secondary/30",
        noticeBg:
          "bg-secondary-fixed/40 border-secondary-container text-on-secondary-fixed",
        noticeIcon: "text-secondary",
        noticeIconName: "warning",
        mobileHeaderBg: "bg-secondary",
        mobileHeaderText: "text-on-secondary",
      };

  const inputBase =
    "w-full px-3.5 py-2.5 rounded-xl text-body-md text-on-surface placeholder:text-outline bg-surface-container-lowest border border-outline-variant transition-all outline-none";
  const inputCls = `${inputBase} ${theme.accentRing}`;

  return (
    <div className="bg-surface text-on-surface min-h-screen antialiased font-body-md selection:bg-primary-fixed selection:text-on-primary-fixed">
      <div className="min-h-screen flex flex-col lg:flex-row relative bg-surface">
        {/* ============================================================ */}
        {/* MOBILE HEADER — back to home             */}
        {/* ============================================================ */}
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
        </header>
        {/* ============================================================ */}
        {/* LEFT BRANDING PANEL — image + overlay swap with role         */}
        {/* ============================================================ */}
        <aside
          className={`hidden lg:flex lg:w-5/12 xl:w-4/12 ${theme.panelBg} text-on-primary p-8 lg:p-12 flex-col justify-between relative overflow-hidden shrink-0 transition-all duration-500`}
          style={{
            backgroundImage: `${theme.panelOverlay}, ${theme.panelImage}`,
            backgroundSize: "cover",
            backgroundPosition: "center center",
            transition: "background-image 0.5s ease-in-out",
          }}
        >
          <div className="relative z-10">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-label-sm font-label-sm bg-white/10 hover:bg-white/15 text-white/90 border border-white/15 backdrop-blur-md transition-colors"
            >
              <span className="material-symbols-outlined text-sm">
                arrow_back
              </span>
              <span>Back to Portal Home</span>
            </Link>
          </div>

          <div className="relative z-10">
            <div className="p-6 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 shadow-xl text-white space-y-3">
              <div
                className={`w-9 h-9 rounded-full ${theme.quoteIconBg} ${theme.quoteIconText} flex items-center justify-center border ${theme.quoteIconBorder}`}
              >
                <span
                  className="material-symbols-outlined text-lg"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  {isFarmer ? "eco" : "apartment"}
                </span>
              </div>
              <p className="text-body-lg font-semibold leading-relaxed tracking-tight text-white/95">
                {isFarmer
                  ? "“To those who work in acres, not hours — we bridge your toil with guaranteed prosperity.”"
                  : "“Transparent mandi operations start with trusted leadership. Build the network your district deserves.”"}
              </p>
              <div className="pt-2 border-t border-white/10 flex items-center justify-between text-label-sm font-label-sm text-white/70">
                <span className="uppercase tracking-wider">
                  {isFarmer
                    ? "AgriSlot PRO • Empowering Farmers"
                    : "AgriSlot PRO • Mandi Network"}
                </span>
              </div>
            </div>
          </div>
        </aside>

        {/* ============================================================ */}
        {/* RIGHT FORM AREA                                              */}
        {/* ============================================================ */}
        <main className="flex-1 flex flex-col justify-center items-center p-4 sm:p-8 lg:p-12 overflow-y-auto">
          <div className="w-full max-w-2xl bg-surface-container-lowest rounded-2xl shadow-xl shadow-on-surface/5 border border-outline-variant/60 p-6 sm:p-10 relative">
            {/* Dynamic Avatar */}
            <div className="flex flex-col items-center text-center">
              <div
                className={`w-16 h-16 rounded-full ${theme.accentBgSoft} ${theme.accentText} ${theme.accentBorder} flex items-center justify-center mb-4 transition-all duration-300 shadow-sm border`}
              >
                <span
                  className="material-symbols-outlined text-3xl"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  {isFarmer ? "person_add" : "verified_user"}
                </span>
              </div>
              <h2 className="text-headline-lg font-headline-lg text-on-surface tracking-tight">
                {isFarmer
                  ? "Farmer Registration"
                  : "Organization Admin Registration"}
              </h2>
              <p className="text-body-md text-on-surface-variant mt-1.5 max-w-md">
                {isFarmer
                  ? "Create your account to start booking your procurement slots"
                  : "Register your organization. Access will be granted after Super Admin approval."}
              </p>
            </div>

            {/* Role Switcher Pills */}
            <div className="my-7 flex justify-center">
              <div
                role="tablist"
                aria-label="Registration Role Selector"
                className="inline-flex p-1 bg-surface-container rounded-full border border-outline-variant/60 shadow-inner"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={isFarmer}
                  onClick={() => {
                    setRole("farmer");
                    setForm({ ...form, role: "farmer" });
                  }}
                  className={`px-6 py-2 rounded-full text-label-lg font-label-lg transition-all duration-200 flex items-center gap-2 ${
                    isFarmer
                      ? "bg-primary-container text-on-primary shadow-md"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  <span className="material-symbols-outlined text-base">
                    agriculture
                  </span>
                  <span>Farmer</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={!isFarmer}
                  onClick={() => {
                    setRole("admin");
                    setForm({ ...form, role: "admin" });
                  }}
                  className={`px-6 py-2 rounded-full text-label-lg font-label-lg transition-all duration-200 flex items-center gap-2 ${
                    !isFarmer
                      ? "bg-secondary text-on-secondary shadow-md"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  <span className="material-symbols-outlined text-base">
                    shield
                  </span>
                  <span>Organization Admin</span>
                </button>
              </div>
            </div>

            {/* ===================================================== */}
            {/* FORM — same onSubmit handler, same form data          */}
            {/* ===================================================== */}
            <form onSubmit={handleRegister} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Full Name */}
                <div>
                  <label className="block text-label-md font-label-md text-on-surface uppercase tracking-wide mb-1.5">
                    Full Name <span className="text-error">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                    placeholder="e.g. Gurpreet Singh Sandhu"
                    className={inputCls}
                  />
                </div>

                {/* Phone with +91 badge */}
                <div>
                  <label className="block text-label-md font-label-md text-on-surface uppercase tracking-wide mb-1.5">
                    Phone Number <span className="text-error">*</span>
                  </label>
                  <div className="flex rounded-xl shadow-sm overflow-hidden">
                    <span className="inline-flex items-center px-3 border border-r-0 border-outline-variant bg-surface-container-low text-on-surface-variant text-label-sm font-label-sm">
                      +91
                    </span>
                    <input
                      type="tel"
                      maxLength={10}
                      pattern="[0-9]{10}"
                      value={form.phone}
                      onChange={(e) =>
                        setForm({ ...form, phone: e.target.value })
                      }
                      required
                      placeholder="98765 43210"
                      className={`${inputBase} ${theme.accentRing} rounded-l-none rounded-r-xl`}
                    />
                  </div>
                </div>

                {/* Password with eye toggle */}
                <div>
                  <label className="block text-label-md font-label-md text-on-surface uppercase tracking-wide mb-1.5">
                    Password <span className="text-error">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={
                        (isFarmer ? showFarmerPassword : showAdminPassword)
                          ? "text"
                          : "password"
                      }
                      value={form.password}
                      onChange={(e) =>
                        setForm({ ...form, password: e.target.value })
                      }
                      required
                      placeholder="••••••••••••"
                      className={`${inputCls} pr-11`}
                    />
                    <button
                      type="button"
                      aria-label="Toggle Password Visibility"
                      onClick={() =>
                        isFarmer
                          ? setShowFarmerPassword((v) => !v)
                          : setShowAdminPassword((v) => !v)
                      }
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-on-surface-variant hover:text-primary transition-colors"
                    >
                      <span className="material-symbols-outlined text-lg">
                        {(isFarmer ? showFarmerPassword : showAdminPassword)
                          ? "visibility_off"
                          : "visibility"}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Village (farmer only) */}
                {isFarmer && (
                  <div>
                    <label className="block text-label-md font-label-md text-on-surface uppercase tracking-wide mb-1.5">
                      Village
                    </label>
                    <input
                      type="text"
                      value={form.village}
                      onChange={(e) =>
                        setForm({ ...form, village: e.target.value })
                      }
                      placeholder="e.g. Kharar / Kurali Rural"
                      className={inputCls}
                    />
                  </div>
                )}

                {/* District */}
                <div>
                  <label className="block text-label-md font-label-md text-on-surface uppercase tracking-wide mb-1.5">
                    District <span className="text-error">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.district}
                    onChange={(e) =>
                      setForm({ ...form, district: e.target.value })
                    }
                    required
                    placeholder={
                      isFarmer
                        ? "e.g. SAS Nagar (Mohali)"
                        : "Operating District"
                    }
                    className={inputCls}
                  />
                </div>

                {/* State */}
                <div>
                  <label className="block text-label-md font-label-md text-on-surface uppercase tracking-wide mb-1.5">
                    State <span className="text-error">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.state}
                    onChange={(e) =>
                      setForm({ ...form, state: e.target.value })
                    }
                    required
                    placeholder="State / UT"
                    className={inputCls}
                  />
                </div>

                {/* Land Size (farmer only) */}
                {isFarmer && (
                  <div>
                    <label className="block text-label-md font-label-md text-on-surface uppercase tracking-wide mb-1.5">
                      Land Size (Acres)
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        min="0.1"
                        step="0.1"
                        value={form.landSize}
                        onChange={(e) =>
                          setForm({ ...form, landSize: e.target.value })
                        }
                        placeholder="e.g. 12.5"
                        className={`${inputCls} pr-16`}
                      />
                      <span className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-label-sm font-label-sm text-outline pointer-events-none">
                        Acres
                      </span>
                    </div>
                  </div>
                )}

                {/* Account Role indicator — GREEN for farmer */}
                {isFarmer && (
                  <div
                    className={`p-3.5 rounded-xl ${theme.accentInner} flex flex-col justify-center`}
                  >
                    <span
                      className={`text-[10px] font-extrabold uppercase tracking-wider ${theme.accentInnerText}`}
                    >
                      Account Role
                    </span>
                    <span
                      className={`text-label-lg font-label-lg ${theme.accentInnerText} mt-0.5 flex items-center gap-1.5`}
                    >
                      <span
                        className="material-symbols-outlined text-sm"
                        style={{ fontVariationSettings: "'FILL' 1" }}
                      >
                        check_circle
                      </span>
                      Farmer Account
                    </span>
                  </div>
                )}
              </div>

              {/* Organization Details — BROWN for org */}
              {!isFarmer && (
                <div
                  className={`p-4 sm:p-5 rounded-2xl ${theme.accentInner} space-y-4`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-label-md font-label-md uppercase tracking-wider ${theme.accentInnerText} flex items-center gap-1.5`}
                    >
                      <span className="material-symbols-outlined text-sm">
                        corporate_fare
                      </span>
                      Organization Details
                    </span>
                    <span
                      className={`text-label-sm font-label-sm ${theme.accentInnerText} bg-secondary-fixed/60 px-2 py-0.5 rounded`}
                    >
                      Official Mandi / APMC Unit
                    </span>
                  </div>

                  <div>
                    <label className="block text-label-md font-label-md text-on-surface uppercase tracking-wide mb-1.5">
                      Organization Name <span className="text-error">*</span>
                    </label>
                    <input
                      name="orgName"
                      value={form.orgName}
                      onChange={(e) =>
                        setForm({ ...form, orgName: e.target.value })
                      }
                      required
                      placeholder="e.g. Punjab State Agricultural Marketing Board"
                      className={`${inputBase} ${theme.accentFocusInput}`}
                    />
                  </div>

                  <div>
                    <label className="block text-label-md font-label-md text-on-surface uppercase tracking-wide mb-1.5">
                      Organization Code <span className="text-error">*</span>
                    </label>
                    <input
                      name="orgCode"
                      value={form.orgCode}
                      onChange={(e) =>
                        setForm({ ...form, orgCode: e.target.value })
                      }
                      required
                      placeholder="e.g. APMC-PB-4012"
                      className={`${inputBase} ${theme.accentFocusInput}`}
                    />
                  </div>

                  <div>
                    <label className="block text-label-md font-label-md text-on-surface uppercase tracking-wide mb-1.5">
                      Contact Person <span className="text-error">*</span>
                    </label>
                    <input
                      name="orgContact"
                      value={form.orgContact}
                      onChange={(e) =>
                        setForm({ ...form, orgContact: e.target.value })
                      }
                      required
                      placeholder="e.g. Er. Rajeshwar Singh (Procurement Lead)"
                      className={`${inputBase} ${theme.accentFocusInput}`}
                    />
                  </div>
                </div>
              )}

              {/* Consent (farmer only) — UI-only, not sent to backend */}
              {isFarmer && (
                <div className="flex items-start gap-2.5 pt-1">
                  <input
                    id="consent"
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className={`w-4 h-4 mt-0.5 rounded border-outline-variant ${theme.checkboxColor} focus:ring-offset-0 cursor-pointer`}
                  />
                  <label
                    htmlFor="consent"
                    className="text-label-sm font-label-sm text-on-surface-variant leading-normal cursor-pointer select-none"
                  >
                    I certify that provided details are authentic and authorize
                    AgriSlot PRO to verify land registry and send Mandi
                    procurement slot tokens via SMS/WhatsApp under MSP
                    regulations.
                  </label>
                </div>
              )}

              {/* Approval Notice (admin only) — BROWN tone */}
              {!isFarmer && (
                <div
                  className={`flex items-start gap-2.5 p-3 rounded-xl border text-label-sm font-label-sm ${theme.noticeBg}`}
                >
                  <span
                    className={`material-symbols-outlined text-base shrink-0 mt-0.5 ${theme.noticeIcon}`}
                  >
                    {theme.noticeIconName}
                  </span>
                  <span>
                    <strong>Super Admin Approval:</strong> New Mandi
                    organization profiles are vetted against state APMC master
                    databases within 24 operational hours before portal
                    issuance.
                  </span>
                </div>
              )}

              {/* Error display (unchanged from original) */}
              {error && (
                <div className="rounded-xl bg-error-container border border-error/30 text-on-error-container px-3.5 py-2.5 text-label-md font-label-md flex items-center gap-2">
                  <span className="material-symbols-outlined text-base">
                    error
                  </span>
                  {error}
                </div>
              )}

              {/* Submit */}
              <div className="pt-1">
                <button
                  type="submit"
                  className={`w-full py-3.5 px-6 rounded-xl font-label-lg text-label-lg ${theme.buttonText} ${theme.accent} ${theme.accentHover} active:scale-[0.99] transition-all ${theme.accentShadow} flex items-center justify-center gap-2`}
                >
                  <span>
                    {isFarmer
                      ? "Register as Farmer"
                      : "Submit Organization Request"}
                  </span>
                  <span className="material-symbols-outlined text-lg">
                    {isFarmer ? "arrow_forward" : "send"}
                  </span>
                </button>
              </div>
            </form>

            {/* Bottom Login link */}
            <div className="mt-8 pt-6 border-t border-outline-variant/60 text-center">
              <p className="text-body-md text-on-surface-variant">
                Already have an account?{" "}
                <Link
                  to="/login"
                  className={`font-label-lg text-label-lg font-bold hover:underline transition-colors ${theme.accentText}`}
                >
                  Log in here
                </Link>
              </p>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
