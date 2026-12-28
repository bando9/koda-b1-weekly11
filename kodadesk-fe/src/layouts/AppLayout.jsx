import { useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router";
import { ChevronDown, Headset, LayoutGrid, LogOut, Menu } from "lucide-react";
import { getNavGroupsForRoles } from "@/config/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";
import { NotificationsPopover } from "@/pages/notifications/components/NotificationsPopover";

function getInitials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 1)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

function formatRoleLabel(roles = []) {
  if (!roles.length) return "User";
  const map = {
    ADMIN: "Administrator",
    SUPERVISOR: "Supervisor",
    AGENT: "Agent",
    REQUESTER: "Requester",
  };
  return map[String(roles[0]).toUpperCase()] || roles[0];
}

function getMobileWorkspaceTitle(roles = []) {
  const roleLabel = formatRoleLabel(roles);
  return `${roleLabel.toUpperCase()} WORKSPACE`;
}

// Urutan menu mobile ringkas sesuai desain Figma
const MOBILE_PATHS_BY_ROLE = {
  REQUESTER: ["/dashboard", "/my-tickets", "/tickets/new", "/notifications"],
  AGENT: ["/dashboard", "/assigned-tickets", "/notifications"],
  SUPERVISOR: ["/dashboard", "/approvals", "/reports", "/notifications"],
  ADMIN: ["/dashboard", "/admin/categories", "/reports", "/notifications"],
};

function getMobileNavItems(navGroups, roles = []) {
  const primaryRole = String(roles[0] || "REQUESTER").toUpperCase();
  const allowedPaths = MOBILE_PATHS_BY_ROLE[primaryRole];
  const allItems = navGroups.flatMap((g) => g.items);

  if (!allowedPaths) return allItems;

  return allowedPaths
    .map((path) => allItems.find((item) => item.path === path))
    .filter(Boolean);
}

function SidebarContent({ navGroups, user, onItemClick, onLogout }) {
  const displayName = user?.fullName || user?.name || user?.username || "User";
  const roleLabel = formatRoleLabel(user?.roles);

  return (
    <div className="flex h-full flex-col bg-sidebar pt-4 text-white">
      {/* Brand Logo */}
      <div className="flex h-topbar shrink-0 items-center gap-3 px-6">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-white">
          <Headset className="h-5 w-5" aria-hidden="true" />
        </div>
        <span className="text-lg font-semibold tracking-tight">KodaDesk</span>
      </div>

      {/* Navigation Groups */}
      <nav className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 py-3 scrollbar-none [&::-webkit-scrollbar]:hidden">
        {navGroups.map((group) => (
          <div key={group.id} className="flex flex-col gap-1">
            <p className="px-3 text-[10px] font-semibold tracking-widest text-slate-400 uppercase">
              {group.label}
            </p>
            <div className="flex flex-col gap-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={onItemClick}
                    className={({ isActive }) =>
                      cn(
                        "flex min-h-9 items-center gap-3 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                        isActive
                          ? "bg-white/15 text-white"
                          : "text-slate-300 hover:bg-white/10 hover:text-white",
                      )
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom User Card */}
      <div className="flex flex-col gap-2 border-t border-white/10 p-4">
        <Link
          to="/profile"
          onClick={onItemClick}
          className="flex items-center justify-between gap-3 rounded-lg bg-white/5 px-3 py-2.5 transition-colors hover:bg-white/10"
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xs font-semibold text-text-primary">
              {getInitials(displayName)}
            </div>
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-sm font-semibold text-white">
                {displayName}
              </span>
              <span className="truncate text-xs text-slate-400">
                {roleLabel}
              </span>
            </div>
          </div>
          <ChevronDown
            className="h-4 w-4 shrink-0 text-slate-400"
            aria-hidden="true"
          />
        </Link>

        <button
          type="button"
          onClick={onLogout}
          className="flex min-h-9 w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-red-300 transition-colors hover:bg-red-500/10 hover:text-red-200"
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );
}

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const userRoles = user?.roles || [];
  const navGroups = getNavGroupsForRoles(userRoles);
  const mobileNavItems = getMobileNavItems(navGroups, userRoles);
  const displayName = user?.fullName || user?.name || user?.username || "User";

  // Cari label halaman aktif untuk breadcrumb
  const allItems = navGroups.flatMap((g) =>
    g.items.map((item) => ({ ...item, groupLabel: g.label })),
  );
  const currentItem = allItems.find((item) =>
    location.pathname.startsWith(item.path),
  );
  const sectionLabel = currentItem?.groupLabel
    ? currentItem.groupLabel.charAt(0) +
      currentItem.groupLabel.slice(1).toLowerCase()
    : "Workspace";
  const pageLabel = currentItem?.label || "Dashboard";

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="flex min-h-screen w-full bg-background">
      {/* Sidebar Desktop (248px) */}
      <aside className="hidden shrink-0 lg:sticky lg:top-0 lg:block lg:h-screen lg:w-sidebar">
        <SidebarContent
          navGroups={navGroups}
          user={user}
          onLogout={handleLogout}
        />
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar (64px) — Navy di mobile, Putih di desktop */}
        <header className="sticky top-0 z-30 flex h-topbar shrink-0 items-center justify-between gap-4 border-b border-transparent bg-sidebar px-4 text-white lg:border-border lg:bg-surface lg:px-8 lg:text-text-primary">
          <div className="flex min-w-0 items-center gap-3 p-3">
            {/* Mobile Dropdown Trigger */}
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={
                mobileOpen ? "Close navigation menu" : "Open navigation menu"
              }
              aria-expanded={mobileOpen}
              className="flex h-10 w-10 items-center justify-center rounded-lg text-white hover:bg-white/10 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Mobile Brand Logo (KodaDesk) */}
            <Link
              to="/dashboard"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2.5 lg:hidden"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white">
                <Headset className="h-4 w-4" aria-hidden="true" />
              </div>
              <span className="text-base font-semibold tracking-tight text-white">
                KodaDesk
              </span>
            </Link>

            {/* Breadcrumb (Desktop) */}
            <div className="hidden min-w-0 items-center gap-2 text-sm lg:flex">
              <LayoutGrid
                className="h-4 w-4 shrink-0 text-text-secondary"
                aria-hidden="true"
              />
              <span className="truncate text-text-secondary">
                {sectionLabel}
              </span>
              <span className="text-text-secondary">/</span>
              <span className="truncate font-semibold text-text-primary">
                {pageLabel}
              </span>
            </div>
          </div>

          {/* Right Actions: Notifications & Avatar */}
          <div className="flex shrink-0 items-center gap-3">
            <NotificationsPopover />

            <Link
              to="/profile"
              onClick={() => setMobileOpen(false)}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-xs font-semibold text-primary hover:bg-blue-50 lg:bg-primary-soft lg:hover:bg-blue-100"
              title={displayName}
            >
              {getInitials(displayName)}
            </Link>
          </div>
        </header>

        {/* Mobile Dropdown Navigation Card (muncul tepat di bawah topbar) */}
        {mobileOpen && (
          <div className="fixed inset-x-0 top-topbar bottom-0 z-20 flex flex-col gap-4 overflow-y-auto bg-background p-4 lg:hidden">
            <div className="flex flex-col gap-2 rounded-2xl bg-sidebar p-5 text-white shadow-sm">
              <p className="mb-1 text-[11px] font-semibold tracking-wider text-slate-300 uppercase">
                {getMobileWorkspaceTitle(userRoles)}
              </p>

              <nav className="flex flex-col gap-1">
                {mobileNavItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          "flex items-center gap-3.5 rounded-xl px-3 py-3 text-sm font-medium transition-colors",
                          isActive
                            ? "bg-white/10 text-white"
                            : "text-slate-200 hover:bg-white/10 hover:text-white",
                        )
                      }
                    >
                      <Icon
                        className="h-5 w-5 shrink-0 text-slate-300"
                        aria-hidden="true"
                      />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </nav>

              <div className="mt-2 border-t border-white/10 pt-2">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-3.5 rounded-xl px-3 py-3 text-sm font-medium text-red-300 transition-colors hover:bg-red-500/10 hover:text-red-200"
                >
                  <LogOut className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="h-12 w-full rounded-xl border border-border bg-surface text-sm font-semibold text-text-primary transition-colors hover:bg-slate-50"
            >
              Close Navigation
            </button>
          </div>
        )}

        {/* Workspace Content */}
        <main className="flex-1 p-4 lg:p-workspace">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
