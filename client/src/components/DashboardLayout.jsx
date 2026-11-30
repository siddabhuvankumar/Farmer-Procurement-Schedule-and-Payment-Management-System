import React, { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import {
  LayoutDashboard,
  MapPin,
  Users,
  ClipboardList,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronRight,
  Wheat,
  Sun,
  Moon,
  Megaphone,
} from "lucide-react";

/* Per-item accent colors — first menu gets brand, others rotate */
const ACCENTS = [
  {
    chip: "bg-primary-fixed text-on-primary-fixed-variant",
    ring: "ring-primary/30",
    glow: "shadow-primary/20",
  },
  {
    chip: "bg-secondary-fixed text-on-secondary-fixed-variant",
    ring: "ring-secondary/30",
    glow: "shadow-secondary/20",
  },
  {
    chip: "bg-tertiary-fixed text-on-tertiary-fixed-variant",
    ring: "ring-tertiary/30",
    glow: "shadow-tertiary/20",
  },
  {
    chip: "bg-error-container text-on-error-container",
    ring: "ring-error/30",
    glow: "shadow-error/20",
  },
];

export default function DashboardLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, toggleTheme, setLightTheme } = useTheme();
  const [isAnnouncementOpen, setIsAnnouncementOpen] = useState(false);

  // Open on desktop, closed on mobile by default
  const [isSidebarOpen, setIsSidebarOpen] = useState(() => {
    if (typeof window === "undefined") return true;
    return window.innerWidth >= 768;
  });

  // ── Settings Modal + Theme State ───────────────────────────
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // const [theme, setTheme] = useState(() => {
  //   if (typeof window === "undefined") return "light";
  //   const saved = localStorage.getItem("theme");
  //   if (saved) return saved;
  //   return window.matchMedia("(prefers-color-scheme: dark)").matches
  //     ? "dark"
  //     : "light";
  // });

  // Apply theme to <html> + persist
  // useEffect(() => {
  //   const root = document.documentElement;
  //   if (theme === "dark") {
  //     root.classList.add("dark");
  //   } else {
  //     root.classList.remove("dark");
  //   }
  //   localStorage.setItem("theme", theme);
  // }, [theme]);

  // Close modal on Escape key
  useEffect(() => {
    if (!isSettingsOpen && !isAnnouncementOpen) return;

    const handleEscape = (e) => {
      if (e.key === "Escape") {
        setIsSettingsOpen(false);
        setIsAnnouncementOpen(false);
      }
    };

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isSettingsOpen, isAnnouncementOpen]);

  // const toggleTheme = () =>
  //   setTheme((prev) => (prev === "dark" ? "light" : "dark"));

  const handleLogout = () => {
    logout();
    setLightTheme();
    navigate("/login");
  };

  const menuItems = {
    admin: [
      {
        name: "Overview",
        path: "/admin?section=overview",
        icon: LayoutDashboard,
      },
      { name: "Centres", path: "/admin?section=centres", icon: MapPin },
      { name: "User Management", path: "/admin?section=officers", icon: Users },
      {
        name: "System Logs",
        path: "/admin?section=reports",
        icon: ClipboardList,
      },
    ],
    officer: [
      { name: "Queue Management", path: "/officer", icon: ClipboardList },
      { name: "My Centre", path: "/officer/centre", icon: MapPin },
      { name: "Daily Stats", path: "/officer/stats", icon: LayoutDashboard },
    ],
    farmer: [
      {
        name: "My Bookings",
        path: "/farmer?section=bookings",
        icon: ClipboardList,
      },
      {
        name: "Book a Slot",
        path: "/farmer?section=book",
        icon: LayoutDashboard,
      },
    ],
  };
  menuItems.super_admin = [
    {
      name: "Organizations",
      path: "/superadmin?section=organizations",
      icon: LayoutDashboard,
    },
    {
      name: "Reports & Audit",
      path: "/superadmin?section=oversight",
      icon: ClipboardList,
    },
  ];

  const currentMenu = menuItems[user?.role] || [];
  const isActive = (path) => {
    return location.pathname + location.search === path;
  };

  const roleGradient =
    {
      admin: "from-primary via-primary-container to-tertiary",
      officer: "from-tertiary via-primary-container to-primary",
      farmer: "from-primary via-tertiary to-primary-container",
      super_admin: "from-secondary via-error to-primary",
    }[user?.role] || "from-primary to-tertiary";

  return (
    <div className="h-screen overflow-hidden bg-background flex">
      {/* ── Mobile backdrop ─────────────────────────────────────── */}
      {isSidebarOpen && (
        <div
          onClick={() => setIsSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-on-background/40 backdrop-blur-sm md:hidden"
          aria-hidden="true"
        />
      )}

      {/* ── Sidebar ─────────────────────────────────────────────── */}
      <aside
        className={`
        fixed inset-y-0 left-0 z-40 w-64 h-full bg-surface-container-lowest border-r border-outline-variant
        transition-[transform,width] duration-300 ease-in-out flex flex-col overflow-hidden
        ${isSidebarOpen ? "translate-x-0" : "-translate-x-full"}
        md:relative md:translate-x-0
        ${isSidebarOpen ? "md:w-64" : "md:w-0 md:border-r-0"}
      `}
      >
        {/* Brand block — gradient */}
        <div
          className={`p-4 sm:p-5 flex items-center gap-3 bg-gradient-to-br ${roleGradient} text-on-primary shrink-0`}
        >
          <div className="p-2 rounded-xl bg-white/20 backdrop-blur-sm shadow-inner shrink-0">
            <Wheat size={22} />
          </div>
          <span className="font-black text-base sm:text-lg tracking-tight truncate">
            AgriSlot <span className="opacity-80">PRO</span>
          </span>
          <button
            onClick={() => setIsSidebarOpen(false)}
            className="md:hidden ml-auto p-1 hover:bg-white/20 rounded-md transition-colors shrink-0"
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-3 sm:p-4 space-y-1 overflow-y-auto">
          <div className="px-3 py-2 text-xs font-bold text-outline uppercase tracking-wider">
            Main Menu
          </div>

          {currentMenu.map((item, i) => {
            const accent = ACCENTS[i % ACCENTS.length];
            const active = isActive(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => {
                  if (window.innerWidth < 768) setIsSidebarOpen(false);
                }}
                className={`
                  relative flex items-center justify-between px-3 py-2.5 rounded-xl transition-all group
                  ${
                    active
                      ? `bg-gradient-to-r from-primary-fixed/60 to-transparent text-on-primary-fixed-variant font-bold ring-1 ${accent.ring} shadow-sm`
                      : "text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
                  }
                `}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`p-1.5 rounded-lg ${accent.chip} transition-transform group-hover:scale-110 shrink-0`}
                  >
                    <item.icon size={16} />
                  </span>
                  <span className="text-sm sm:text-base truncate">
                    {item.name}
                  </span>
                </div>
                {active && <ChevronRight size={16} className="shrink-0" />}
              </Link>
            );
          })}
          {/* Announcements Button */}
          <button
            type="button"
            onClick={() => setIsAnnouncementOpen(true)}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-all group"
          >
            <span className="p-1.5 rounded-lg bg-secondary-container text-on-secondary-container group-hover:scale-110 transition-transform shrink-0">
              <Megaphone size={16} />
            </span>

            <span className="text-sm sm:text-base">Announcements</span>
          </button>

          <div className="pt-6 px-3 py-2 text-xs font-bold text-outline uppercase tracking-wider">
            System
          </div>

          {/* ── Settings Button ─────────────────────────────────── */}
          <button
            type="button"
            onClick={() => setIsSettingsOpen(true)}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-all group"
          >
            <span className="p-1.5 rounded-lg bg-surface-container-high text-on-surface-variant transition-transform group-hover:rotate-45 shrink-0">
              <Settings size={16} />
            </span>
            <span className="text-sm sm:text-base">Settings</span>
          </button>
        </nav>

        {/* Profile + Logout */}
        <div className="p-3 sm:p-4 border-t border-outline-variant bg-surface-container-low/50 shrink-0">
          <div className="flex items-center gap-3 min-w-0 mb-3">
            <div
              className={`p-[2px] rounded-full bg-gradient-to-br ${roleGradient} shrink-0`}
            >
              <div
                className="w-8 h-8 shrink-0 rounded-full bg-primary text-on-primary flex items-center justify-center font-bold text-xs leading-none select-none"
                title={user?.name || "User"}
              >
                {(user?.name?.charAt(0) || "U").toUpperCase()}
              </div>
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-sm sm:text-base font-bold text-on-surface leading-tight truncate">
                {user?.name || "User"}
              </span>
              <span className="text-xs font-bold text-outline tracking-wider uppercase truncate">
                {user?.role || ""}
              </span>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 sm:px-4 py-2.5 rounded-xl text-sm font-bold text-error border border-error/30 hover:bg-error-container hover:border-error/50 transition-all"
          >
            <LogOut size={18} className="shrink-0" />
            Logout
          </button>
        </div>
      </aside>

      {/* ── Main area ───────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top header — toggle lives INSIDE so it never overlaps the title */}
        <header className="h-16 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-20 bg-surface-container-lowest/80 backdrop-blur-md border-b border-outline-variant shadow-[0_1px_0_0_rgba(0,0,0,0.02)]">
          <div className="flex items-center gap-2 sm:gap-4 min-w-0">
            <button
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="flex p-2 rounded-lg text-on-surface-variant hover:bg-surface-container transition-colors shrink-0"
              aria-label={isSidebarOpen ? "Close sidebar" : "Open sidebar"}
            >
              <Menu size={20} />
            </button>
            <h1 className="text-base sm:text-lg lg:text-xl font-bold text-on-surface truncate">
              {currentMenu.find((i) => isActive(i.path))?.name || "Dashboard"}
            </h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            <div className="hidden sm:flex flex-col text-right">
              <span className="text-xs sm:text-sm font-bold text-on-surface">
                {new Date().toLocaleDateString("en-IN", {
                  weekday: "long",
                  day: "numeric",
                  month: "short",
                })}
              </span>
              <span className="inline-flex items-center justify-end gap-1 text-xs text-primary">
                <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                Session Active
              </span>
            </div>
            {/* gradient ring avatar (top-right) */}
            <div
              className={`p-[2px] rounded-full bg-gradient-to-br ${roleGradient} shrink-0`}
              title={user?.name || "User"}
            >
              <div
                className="w-8 h-8 shrink-0 rounded-full bg-primary text-on-primary flex items-center justify-center font-bold text-xs leading-none select-none"
                title={user?.name || "User"}
              >
                {(user?.name?.charAt(0) || "U").toUpperCase()}
              </div>
            </div>
          </div>
        </header>

        {/* Page content — subtle radial glow at top */}
        <main className="flex-1 min-h-0 overflow-y-auto relative">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-48 opacity-40"
            style={{
              background:
                "radial-gradient(60% 100% at 50% 0%, rgba(11,79,54,0.10) 0%, rgba(11,79,54,0) 70%)",
            }}
          />
          <div className="relative max-w-7xl mx-auto p-4 sm:p-6">
            {children}
          </div>
        </main>
      </div>

      {/* ── Right Side Announcements Panel ─────────────────── */}
      {isAnnouncementOpen && (
        <div className="fixed inset-0 z-[90] flex justify-end">
          {/* Background Overlay */}
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200"
            onClick={() => setIsAnnouncementOpen(false)}
          />

          {/* Announcement Drawer */}
          <div className="relative z-10 flex flex-col w-full max-w-xl h-full bg-surface-container-lowest border-l border-outline-variant shadow-2xl animate-in slide-in-from-right duration-300">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-5 border-b border-outline-variant bg-surface-container-low">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-secondary-container text-on-secondary-container">
                  <Megaphone size={21} />
                </div>

                <div>
                  <h2 className="text-lg font-bold text-on-surface">
                    Announcements
                  </h2>
                  <p className="text-xs text-on-surface-variant">
                    Latest updates and important notices
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsAnnouncementOpen(false)}
                className="p-2 rounded-lg text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
                aria-label="Close announcements"
              >
                <X size={20} />
              </button>
            </div>

            {/* Announcement Content */}
            <div className="flex-1 overflow-y-auto p-5">
              {/* Empty State */}
              <div className="min-h-[60vh] flex flex-col items-center justify-center text-center">
                <div className="w-16 h-16 rounded-2xl bg-surface-container flex items-center justify-center mb-4">
                  <Megaphone size={30} className="text-primary" />
                </div>

                <h3 className="text-base font-bold text-on-surface mb-2">
                  No announcements yet
                </h3>

                <p className="text-sm text-on-surface-variant max-w-xs">
                  Important updates, notifications and notices will appear here.
                </p>
              </div>
            </div>

            {/* Footer */}
            <div className="px-5 py-4 border-t border-outline-variant bg-surface-container-low">
              <p className="text-xs text-center text-on-surface-variant">
                AgriSlot PRO · Announcement Centre
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── Settings Centered Modal (Main Page) ─────────────────── */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
          {/* Clicking the dark background closes it */}
          <div
            className="absolute inset-0"
            onClick={() => setIsSettingsOpen(false)}
            aria-hidden="true"
          />

          {/* Popover Box */}
          <div className="relative w-full max-w-sm bg-surface-container-lowest rounded-2xl shadow-2xl border border-outline-variant overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="flex items-center justify-between px-4 sm:px-5 py-4 border-b border-outline-variant bg-surface-container-low">
              <h2 className="text-base sm:text-lg font-bold text-on-surface flex items-center gap-2">
                <Settings size={18} className="text-primary shrink-0" />
                Settings
              </h2>
              <button
                onClick={() => setIsSettingsOpen(false)}
                className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors shrink-0"
                aria-label="Close settings"
              >
                <X size={18} />
              </button>
            </div>

            {/* Content */}
            <div className="p-4 sm:p-5 space-y-4">
              {/* Theme Toggle Row */}
              <div className="flex items-center justify-between gap-3 sm:gap-4 p-3 rounded-xl bg-surface-container/50 border border-outline-variant/50">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="p-2 rounded-lg bg-surface-container-high text-on-surface-variant shrink-0">
                    {theme === "dark" ? <Moon size={18} /> : <Sun size={18} />}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm sm:text-base font-bold text-on-surface truncate">
                      {theme === "dark" ? "Dark Mode" : "Light Mode"}
                    </p>
                    <p className="text-xs text-on-surface-variant truncate">
                      Toggle app appearance
                    </p>
                  </div>
                </div>

                {/* Toggle Switch */}

                <button
                  type="button"
                  role="switch"
                  aria-checked={theme === "dark"}
                  aria-label="Toggle dark mode"
                  onClick={toggleTheme}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer
        items-center rounded-full transition-colors duration-300
        focus:outline-none focus-visible:ring-2
        focus-visible:ring-primary/50 focus-visible:ring-offset-2
        dark:focus-visible:ring-offset-slate-900
        ${theme === "dark" ? "bg-primary" : "bg-outline-variant"}`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4
      rounded-full bg-white shadow-sm transform
      transition-transform duration-300 ease-in-out
      ${theme === "dark" ? "translate-x-6" : "translate-x-1"}`}
                  />
                </button>
              </div>

              {/* You can add more preference rows here in the future */}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
