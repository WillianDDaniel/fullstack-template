import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Form, Link, useNavigate, useSearchParams } from "react-router";

import { userService } from "../../services/userService";

function getPageItems(page: number, totalPages: number): (number | "…")[] {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);

  const pages = new Set([1, totalPages, page - 1, page, page + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);

  const items: (number | "…")[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) items.push("…");
    items.push(p);
  });
  return items;
}

export default function Users() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const query = searchParams.toString();
  const [result, setResult] = useState<{ query: string; data: UsersResponse | null }>();

  useEffect(() => {
    const controller = new AbortController();

    async function loadUsers() {
      try {
        const data = await userService.getUsers(query, controller.signal);
        if (!controller.signal.aborted) setResult({ query, data });
      } catch (error) {
        if (controller.signal.aborted) return;

        const response = error instanceof Error ? error.cause : undefined;
        if (response instanceof Response && response.status === 401) {
          void navigate("/login", { replace: true });
          return;
        }
        if (response instanceof Response && response.status === 403) {
          void navigate("/", { replace: true });
          return;
        }

        setResult({ query, data: null });
      }
    }

    void loadUsers();
    return () => controller.abort();
  }, [navigate, query]);

  const activeResult = result?.query === query ? result : undefined;
  const users = activeResult?.data?.users ?? [];
  const { page, total, totalPages } = activeResult?.data?.pagination ?? { page: 1, total: 0, totalPages: 1 };
  const search = searchParams.get("q") ?? "";
  const role = searchParams.get("role") ?? "";
  const roleLabels = {
    REGULAR: t("users.roles.regular", { defaultValue: "Regular" }),
    MASTER_ADMIN: t("users.roles.masterAdmin", { defaultValue: "Master admin" }),
  };

  const pageHref = (n: number) => {
    const params = new URLSearchParams(searchParams);
    params.set("page", String(n));
    return { search: `?${params.toString()}` };
  };

  const fieldClass = "w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 focus-visible:outline-2 focus-visible:outline-sky-400";
  const pageItemClass = "inline-flex h-9 min-w-9 items-center justify-center rounded-lg border border-neutral-800 px-3 text-sm";
  const pageLinkClass = `${pageItemClass} hover:bg-neutral-900 focus-visible:outline-2 focus-visible:outline-sky-400`;
  const pageCurrentClass = `${pageItemClass} border-neutral-100 bg-neutral-100 font-semibold text-neutral-950`;
  const pageDisabledClass = `${pageItemClass} opacity-40`;

  return (
    // Ocupa no máximo 1 tela: cabeçalho + filtros fixos, tabela rola por dentro, paginação no rodapé.
    // Se a página estiver dentro de um layout com header, troque h-dvh por h-full.
    <section className="px-16 flex h-dvh flex-col gap-6 p-6">
      <h1 className="shrink-0 text-2xl font-semibold">
        {t("users.title", { defaultValue: "Users" })}
      </h1>

      <Form
        key={searchParams.toString()}
        method="get"
        preventScrollReset
        aria-label={t("users.search", { defaultValue: "Search users" })}
        className="flex shrink-0 flex-col gap-3 border-b border-neutral-800 pb-6 sm:flex-row sm:items-end"
      >
        <label className="min-w-0 flex-1 space-y-1.5 text-sm text-neutral-300">
          <span className="block">{t("users.search", { defaultValue: "Search users" })}</span>
          <input
            type="search"
            name="q"
            defaultValue={search}
            maxLength={100}
            placeholder={t("users.searchPlaceholder", { defaultValue: "Name or email" })}
            className={fieldClass}
          />
        </label>
        <label className="space-y-1.5 text-sm text-neutral-300 sm:w-40">
          <span className="block">{t("users.role", { defaultValue: "Role" })}</span>
          <select name="role" defaultValue={role} className={fieldClass}>
            <option value="">{t("users.allRoles", { defaultValue: "All roles" })}</option>
            <option value="REGULAR">{roleLabels.REGULAR}</option>
            <option value="MASTER_ADMIN">{roleLabels.MASTER_ADMIN}</option>
          </select>
        </label>
        <button
          type="submit"
          className="rounded-lg bg-neutral-100 px-4 py-2 text-sm font-semibold text-neutral-950 hover:bg-neutral-200 focus-visible:outline-2 focus-visible:outline-sky-400"
        >
          {t("users.applyFilters", { defaultValue: "Apply filters" })}
        </button>
      </Form>

      <div className="min-h-0 flex-1 overflow-auto rounded-lg border border-neutral-800">
        <table className="w-full text-left text-sm">
          <thead className="sticky top-0 bg-neutral-950 text-neutral-400">
            <tr>
              <th scope="col" className="px-4 py-3">{t("users.name", { defaultValue: "Name" })}</th>
              <th scope="col" className="px-4 py-3">{t("users.email", { defaultValue: "Email" })}</th>
              <th scope="col" className="px-4 py-3">{t("users.role", { defaultValue: "Role" })}</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.email} className="border-t border-neutral-800">
                <td className="px-4 py-3">{user.name}</td>
                <td className="px-4 py-3">{user.email}</td>
                <td className="whitespace-nowrap px-4 py-3">{roleLabels[user.role]}</td>
              </tr>
            ))}
            {!activeResult && (
              <tr className="border-t border-neutral-800">
                <td colSpan={3} role="status" className="px-4 py-8 text-center text-neutral-400">
                  {t("users.loading", { defaultValue: "Loading users…" })}
                </td>
              </tr>
            )}
            {activeResult?.data === null && (
              <tr className="border-t border-neutral-800">
                <td colSpan={3} role="alert" className="px-4 py-8 text-center text-neutral-400">
                  {t("errors.unexpected", { defaultValue: "An unexpected error occurred." })}
                </td>
              </tr>
            )}
            {activeResult?.data && users.length === 0 && (
              <tr className="border-t border-neutral-800">
                <td colSpan={3} className="px-4 py-8 text-center text-neutral-400">
                  {t("users.empty", { defaultValue: "No users found." })}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Rodapé sempre presente, para a posição não "pular" entre páginas */}
      <footer className="flex shrink-0 flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-neutral-800 pt-4">
        <p className="text-sm text-neutral-400" aria-live="polite">
          {total > 0 &&
            t("users.pageSummary", {
              defaultValue: "Page {{page}} of {{totalPages}} · {{count}} users",
              defaultValue_one: "Page {{page}} of {{totalPages}} · {{count}} user",
              page,
              totalPages,
              count: total,
            })}
        </p>

        {totalPages > 1 && (
          <div className="flex flex-wrap items-center gap-4">
            <nav
              aria-label={t("users.pagination", { defaultValue: "Users pagination" })}
              className="flex items-center gap-1.5"
            >
              {page > 1 ? (
                <Link to={pageHref(page - 1)} preventScrollReset className={pageLinkClass}>
                  ‹ {t("users.previous", { defaultValue: "Previous" })}
                </Link>
              ) : (
                <span aria-disabled="true" className={pageDisabledClass}>
                  ‹ {t("users.previous", { defaultValue: "Previous" })}
                </span>
              )}

              {getPageItems(page, totalPages).map((item, i) =>
                item === "…" ? (
                  <span key={`gap-${i}`} aria-hidden="true" className="px-1 text-sm text-neutral-500">
                    …
                  </span>
                ) : item === page ? (
                  <span key={item} aria-current="page" className={pageCurrentClass}>
                    {item}
                  </span>
                ) : (
                  <Link
                    key={item}
                    to={pageHref(item)}
                    preventScrollReset
                    aria-label={t("users.goToPage", { defaultValue: "Page {{page}}", page: item })}
                    className={pageLinkClass}
                  >
                    {item}
                  </Link>
                )
              )}

              {page < totalPages ? (
                <Link to={pageHref(page + 1)} preventScrollReset className={pageLinkClass}>
                  {t("users.next", { defaultValue: "Next" })} ›
                </Link>
              ) : (
                <span aria-disabled="true" className={pageDisabledClass}>
                  {t("users.next", { defaultValue: "Next" })} ›
                </span>
              )}
            </nav>

            <Form
              key={page}
              method="get"
              preventScrollReset
              className="flex items-center gap-2 text-sm text-neutral-400"
            >
              <input type="hidden" name="q" value={search} />
              <input type="hidden" name="role" value={role} />
              <label htmlFor="go-to-page">{t("users.goTo", { defaultValue: "Go to page" })}</label>
              <input
                id="go-to-page"
                type="number"
                name="page"
                min={1}
                max={totalPages}
                required
                className="h-9 w-16 rounded-lg border border-neutral-800 bg-neutral-950 px-2 text-center text-sm text-neutral-100 focus-visible:outline-2 focus-visible:outline-sky-400"
              />
              <button type="submit" className={pageLinkClass}>
                {t("users.go", { defaultValue: "Go" })}
              </button>
            </Form>
          </div>
        )}
      </footer>
    </section>
  );
}
