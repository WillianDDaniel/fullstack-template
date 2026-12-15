import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { useLogout } from "../hooks/useLogout";

type UserProfileMenuProps = {
  user: User;
  expanded: boolean;
  children?: ReactNode;
};

export function UserProfileMenu({ user, expanded, children }: UserProfileMenuProps) {
  const { t, i18n } = useTranslation();
  const [anchor, setAnchor] = useState<{ expanded: boolean; left: number } | null>(null);
  const [failedAvatar, setFailedAvatar] = useState<string>();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const { logout, isLoggingOut, hasLogoutError } = useLogout();
  const open = anchor !== null && anchor.expanded === expanded;

  useEffect(() => {
    if (!open) return;

    menuRef.current?.querySelector<HTMLElement>("a, button")?.focus({ preventScroll: true });

    function closeWhenOutside(event: Event) {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return;

      setAnchor(null);
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;

      setAnchor(null);
      triggerRef.current?.focus({ preventScroll: true });
    }

    document.addEventListener("pointerdown", closeWhenOutside);
    document.addEventListener("focusin", closeWhenOutside);
    document.addEventListener("keydown", closeOnEscape);

    return () => {
      document.removeEventListener("pointerdown", closeWhenOutside);
      document.removeEventListener("focusin", closeWhenOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  function toggleMenu() {
    if (open) {
      setAnchor(null);
      return;
    }

    const trigger = triggerRef.current;
    if (trigger) setAnchor({ expanded, left: expanded ? 0 : trigger.getBoundingClientRect().right + 8 });
  }

  const initials = user.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toLocaleUpperCase(i18n.resolvedLanguage ?? "en");

  const menu = open && (
    <div
      id={menuId}
      ref={menuRef}
      className={`z-20 rounded-lg border border-neutral-800 bg-neutral-950 p-1.5 text-neutral-100 shadow-lg shadow-black/40 ${expanded ? "absolute inset-x-3 bottom-full mb-2" : "fixed bottom-4 w-48"}`}
      style={expanded ? undefined : { left: anchor.left, maxWidth: `calc(100vw - ${anchor.left + 8}px)` }}
    >
      {children}
      <Link
        to="/profile"
        onClick={() => setAnchor(null)}
        className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-sm hover:bg-neutral-900 focus-visible:outline-2 focus-visible:outline-sky-400"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="size-4 shrink-0">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2" />
        </svg>
        {t("profile.title", { defaultValue: "My profile" })}
      </Link>
      <button
        type="button"
        onClick={logout}
        disabled={isLoggingOut}
        className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-left text-sm hover:bg-neutral-900 focus-visible:outline-2 focus-visible:outline-sky-400 disabled:cursor-wait disabled:opacity-60"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="size-4 shrink-0">
          <path d="M11 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h6M9 12h11m-4-4 4 4-4 4" />
        </svg>
        {isLoggingOut
          ? t("profile.loggingOut", { defaultValue: "Logging out…" })
          : t("profile.logout", { defaultValue: "Log out" })}
      </button>
      {hasLogoutError && (
        <p role="alert" className="px-2 py-1 text-xs text-red-300">
          {t("profile.logoutError", { defaultValue: "Could not log out. Please try again." })}
        </p>
      )}
    </div>
  );

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label={t("profile.menuLabel", { defaultValue: "Profile options for {{name}}", name: user.name })}
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        title={expanded ? undefined : user.name}
        onClick={toggleMenu}
        className={`flex h-17 w-full cursor-pointer items-center border-t border-neutral-800 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sky-400 ${expanded ? "gap-3 px-4" : "justify-center"} ${open ? "bg-neutral-900" : ""}`}
      >
        <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-neutral-800 text-xs font-semibold text-neutral-200">
          {user.avatarUrl && user.avatarUrl !== failedAvatar ? (
            <img
              src={user.avatarUrl}
              alt=""
              referrerPolicy="no-referrer"
              className="size-9 rounded-full object-cover"
              onError={(event) => setFailedAvatar(event.currentTarget.getAttribute("src") ?? undefined)}
            />
          ) : initials || t("profile.unknownInitials", { defaultValue: "?" })}
        </span>
        {expanded && (
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium">{user.name}</span>
            <span className="block truncate text-xs text-neutral-400">{user.email}</span>
          </span>
        )}
      </button>
      {menu}
    </div>
  );
}
