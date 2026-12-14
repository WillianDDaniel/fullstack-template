import { useRef, useState } from "react";

import { Navigate, Outlet, matchPath, useLocation } from "react-router";

import { useTranslation } from "react-i18next";
import { UserProfileMenu } from "../components/UserProfileMenu";

import { AuthProvider, useAuth } from "../contexts/authContext";

import { Nav } from "~/components/Nav";

const sidebarPreference = "sidebar-expanded";

export default function Layout() {
  return (
    <AuthProvider>
      <SidebarLayout />
    </AuthProvider>
  );
}

function SidebarLayout() {
  const { t } = useTranslation();
  const { user, isLoading } = useAuth();
  const { pathname } = useLocation();
  const [expanded, setExpanded] = useState(() => {
    try {
      return typeof window === "undefined" || window.localStorage.getItem(sidebarPreference) !== "false";
    } catch {
      return true;
    }
  });
  const toggleButton = useRef<HTMLButtonElement>(null);

  function updateSidebar(nextExpanded: boolean) {
    setExpanded(nextExpanded);
    try {
      window.localStorage.setItem(sidebarPreference, String(nextExpanded));
    } catch {
      // Keep the current state when storage is unavailable.
    }
  }

  const role = user?.role;

  if (!isLoading && !user) return <Navigate to="/login" replace />;

  const isHome = matchPath("/", pathname) || matchPath("/panel", pathname);
  if (role === "MASTER_ADMIN" && isHome) {
    return <Navigate to="/admin/users" replace />;
  }

  const toggleLabel = expanded
    ? t("sidebar.collapse", { defaultValue: "Collapse sidebar" })
    : t("sidebar.expand", { defaultValue: "Expand sidebar" });

  const toggleIcon = (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="size-5">
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M9 4v16" />
      <path d={expanded ? "m16 9-3 3 3 3" : "m13 9 3 3-3 3"} />
    </svg>
  );

  const logo = (
    <span aria-hidden="true" className="relative grid size-9 shrink-0 place-items-center">
      <img
        src="/logo.png"
        alt=""
        width={32}
        height={32}
        className="size-7 object-contain group-hover:invisible group-focus-visible:invisible"
      />
      <span className="invisible absolute inset-0 grid place-items-center rounded-lg bg-neutral-900 text-neutral-200 group-hover:visible group-focus-visible:visible">{toggleIcon}</span>
    </span>
  );

  return (
    <div className="flex h-dvh bg-black font-sans text-neutral-100">
      <aside
        aria-label={t("sidebar.label", { defaultValue: "Sidebar" })}
        className={`flex h-full shrink-0 flex-col overflow-hidden border-r border-neutral-800 bg-neutral-950 motion-safe:transition-[width] motion-safe:duration-200 ${expanded ? "w-[clamp(16rem,22vw,395px)] max-w-[calc(100vw-3.75rem)]" : "w-13.5"
          }`}
      >
        <header className={`flex h-16 shrink-0 items-center ${expanded ? "justify-between gap-2 px-4" : "justify-center"}`}>
          {expanded && (
            <div className="flex items-center gap-2">
              <span>{logo}</span>
              <span className="truncate text-[15px] font-semibold">{t("app.name", { defaultValue: "Full Stack Template" })}</span>
            </div>
          )}

          <button
            ref={toggleButton}
            type="button"
            aria-label={toggleLabel}
            aria-expanded={expanded}
            title={toggleLabel}
            onClick={() => updateSidebar(!expanded)}
            className={`group grid size-10 shrink-0 cursor-pointer place-items-center rounded-lg focus-visible:outline-2 focus-visible:outline-sky-400 ${expanded ? "text-neutral-400 hover:bg-neutral-900 hover:text-neutral-100" : ""}`}
          >
            {expanded ? toggleIcon : logo}
          </button>
        </header>

        {!isLoading && role && <Nav role={role} expanded={expanded} />}

        <footer className="mt-auto">
          {user ? (
            <UserProfileMenu user={user} expanded={expanded} />
          ) : (
            <div aria-hidden="true" className={`flex h-17 items-center gap-3 border-t border-neutral-800 ${expanded ? "px-4" : "justify-center"}`}>
              <div className="size-9 shrink-0 rounded-full bg-neutral-800" />
              {expanded && (
                <div className="space-y-2">
                  <div className="h-3 w-20 rounded bg-neutral-800" />
                  <div className="h-2.5 w-28 rounded bg-neutral-800" />
                </div>
              )}
            </div>
          )}
        </footer>
      </aside>

      <main className="flex-1 overflow-auto" aria-busy={isLoading}>
        {!isLoading && <Outlet />}
      </main>
    </div>
  );
}
