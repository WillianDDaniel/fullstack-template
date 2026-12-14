import { Link } from "react-router";
import { useTranslation } from "react-i18next";

interface NavProps {
  role: "REGULAR" | "MASTER_ADMIN"
  expanded: boolean;
}

export function Nav({ role, expanded }: NavProps) {
  const { t } = useTranslation();

  const homeLabel = t("sidebar.home", { defaultValue: "Home" });
  const itemLayout = expanded ? "gap-3 px-3" : "justify-center";

  return (
    <nav aria-label={t("sidebar.navigation", { defaultValue: "Main navigation" })} className={expanded ? "px-3 pt-2" : "px-2 pt-2"}>
      {role === "REGULAR" && (
        <Link
          to="/"
          aria-current="page"
          aria-label={homeLabel}
          title={expanded ? undefined : homeLabel}
          className={`flex h-10 items-center rounded-lg bg-neutral-900 text-sm font-medium text-sky-200 focus-visible:outline-2 focus-visible:outline-sky-400 ${itemLayout}`}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="size-5 shrink-0">
            <path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
            <path d="M9 21v-7h6v7" />
          </svg>
          {expanded && homeLabel}
        </Link>
      )}

      {role === "MASTER_ADMIN" && (
        <>
          <Link
            to="/admin/dashboard"
            aria-label={t("dash.title", { defaultValue: "Dashboard" })}
            className={`flex h-10 items-center rounded-lg text-sm font-medium hover:bg-neutral-900 ${itemLayout}`}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-5 shrink-0"
            >
              <rect x="3" y="3" width="7" height="9" rx="1" />
              <rect x="14" y="3" width="7" height="5" rx="1" />
              <rect x="14" y="12" width="7" height="9" rx="1" />
              <rect x="3" y="16" width="7" height="5" rx="1" />
            </svg>
            {expanded && t("dash.title", { defaultValue: "Dashboard" })}
          </Link>

          <Link
            to="/admin/users"
            aria-label={t("users.title", { defaultValue: "Users" })}
            className={`flex h-10 items-center rounded-lg text-sm font-medium hover:bg-neutral-900 ${itemLayout}`}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="size-5 shrink-0">
              <circle cx="9" cy="8" r="3" />
              <path d="M3 20v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2M16 5a3 3 0 0 1 0 6m2 3a4 4 0 0 1 3 4v2" />
            </svg>
            {expanded && t("users.title", { defaultValue: "Users" })}
          </Link>
        </>
      )}
    </nav>
  )
}
