"use client";

import React from "react";
import {
  Home,
  BookOpen,
  Database,
  Bookmark,
  History,
  Settings,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Sparkles,
  User,
  ShieldCheck,
  X,
} from "lucide-react";

export type NavTab = "home" | "papers" | "datasets" | "library" | "history" | "settings";

interface SidebarProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  user: { id: string; email: string } | null;
  onOpenAuth: (mode: "login" | "signup") => void;
  onLogout: () => void;
}

export default function Sidebar({
  currentTab,
  onSelectTab,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  user,
  onOpenAuth,
  onLogout,
}: SidebarProps) {
  const navItems = [
    { id: "home" as NavTab, label: "Home", icon: Home, badge: null },
    { id: "papers" as NavTab, label: "Research Papers", icon: BookOpen, badge: "AI Buckets" },
    { id: "datasets" as NavTab, label: "Datasets", icon: Database, badge: "ML/DL" },
    { id: "library" as NavTab, label: "My Library", icon: Bookmark, badge: null },
    { id: "history" as NavTab, label: "Research History", icon: History, badge: null },
    { id: "settings" as NavTab, label: "Settings", icon: Settings, badge: null },
  ];

  const handleItemClick = (tab: NavTab) => {
    onSelectTab(tab);
    onCloseMobile();
  };

  const sidebarContent = (
    <aside
      className={`flex h-full flex-col justify-between border-r border-slate-800 bg-[#070b14] transition-all duration-300 ${
        collapsed ? "w-20" : "w-64"
      }`}
    >
      {/* Top Branding */}
      <div>
        <div className="flex h-16 items-center justify-between px-4 border-b border-slate-800/80">
          <div
            onClick={() => handleItemClick("home")}
            className="flex cursor-pointer items-center space-x-3 overflow-hidden"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-cyan-400 shadow-md shadow-blue-600/30">
              <BookOpen className="h-5 w-5 text-white" />
            </div>
            {!collapsed && (
              <div className="overflow-hidden">
                <span className="text-base font-bold tracking-tight text-white block">
                  Paper<span className="text-blue-400">Buckets</span>
                </span>
                <span className="text-[10px] text-slate-400 font-medium block">
                  AI Research Workspace
                </span>
              </div>
            )}
          </div>

          {/* Desktop Collapse Toggle */}
          <button
            onClick={onToggleCollapse}
            className="hidden lg:flex rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition"
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="p-3 space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = currentTab === item.id;

            return (
              <button
                key={item.id}
                onClick={() => handleItemClick(item.id)}
                title={collapsed ? item.label : undefined}
                className={`flex w-full items-center rounded-xl px-3.5 py-2.5 text-xs font-semibold transition group ${
                  active
                    ? "bg-blue-600 text-white shadow-md shadow-blue-600/30"
                    : "text-slate-400 hover:bg-slate-800/80 hover:text-white"
                } ${collapsed ? "justify-center" : "justify-between"}`}
              >
                <div className="flex items-center space-x-3">
                  <Icon
                    className={`h-4 w-4 shrink-0 transition-colors ${
                      active ? "text-white" : "text-slate-400 group-hover:text-white"
                    }`}
                  />
                  {!collapsed && <span>{item.label}</span>}
                </div>

                {!collapsed && item.badge && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[9px] font-mono font-bold ${
                      active ? "bg-white/20 text-white" : "bg-slate-800 text-slate-400"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* User Session Footer */}
      <div className="p-3 border-t border-slate-800/80 bg-[#090d16]">
        {user ? (
          <div className="space-y-2">
            {!collapsed ? (
              <div className="rounded-xl bg-slate-900/80 p-2.5 border border-slate-800">
                <div className="flex items-center space-x-2">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-xs font-bold text-white uppercase">
                    {user.email.charAt(0)}
                  </div>
                  <div className="overflow-hidden">
                    <p className="text-[11px] font-semibold text-slate-300 truncate">
                      {user.email}
                    </p>
                    <span className="text-[9px] text-emerald-400 font-mono flex items-center space-x-1">
                      <ShieldCheck className="h-2.5 w-2.5 inline" />
                      <span>Authenticated</span>
                    </span>
                  </div>
                </div>

                <button
                  onClick={onLogout}
                  className="mt-2 flex w-full items-center justify-center space-x-1.5 rounded-lg bg-rose-500/10 py-1.5 text-[11px] font-medium text-rose-400 hover:bg-rose-500/20 transition"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <button
                onClick={onLogout}
                title="Sign Out"
                className="flex w-full justify-center rounded-xl p-2.5 text-rose-400 hover:bg-rose-500/10 transition"
              >
                <LogOut className="h-4 w-4" />
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-1.5">
            {!collapsed ? (
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-center">
                <p className="text-[11px] font-medium text-slate-300 mb-2">Free Research Access</p>
                <button
                  onClick={() => onOpenAuth("signup")}
                  className="w-full rounded-lg bg-blue-600 py-1.5 text-xs font-semibold text-white shadow hover:bg-blue-500 transition"
                >
                  Join Free
                </button>
                <button
                  onClick={() => onOpenAuth("login")}
                  className="mt-1.5 w-full text-center text-[10px] text-slate-400 hover:text-white transition"
                >
                  Sign In
                </button>
              </div>
            ) : (
              <button
                onClick={() => onOpenAuth("login")}
                title="Sign In / Register"
                className="flex w-full justify-center rounded-xl p-2.5 text-blue-400 hover:bg-blue-600/10 transition"
              >
                <User className="h-4 w-4" />
              </button>
            )}
          </div>
        )}
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <div className="hidden md:block shrink-0">{sidebarContent}</div>

      {/* Mobile Drawer Backdrop & Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="fixed inset-0 bg-black/75 backdrop-blur-sm" onClick={onCloseMobile} />
          <div className="relative z-50 flex h-full w-72 flex-col bg-[#070b14] shadow-2xl animate-in slide-in-from-left duration-200">
            <button
              onClick={onCloseMobile}
              className="absolute right-3 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
