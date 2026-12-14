import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Form, useNavigate, useSearchParams } from "react-router";

import { DataTable, type DataTableColumn } from "~/components/DataTable";
import { Pagination } from "~/components/Pagination";
import { SearchInput } from "~/components/SearchInput";

import { userService } from "~/services/userService";

export default function Users() {
  const { t } = useTranslation();

  const [searchParams] = useSearchParams();
  const query = searchParams.toString();

  const navigate = useNavigate();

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

  const columns: DataTableColumn<UsersResponse["users"][number]>[] = [
    { key: "name", label: t("users.name", { defaultValue: "Name" }), render: (user) => user.name },
    { key: "email", label: t("users.email", { defaultValue: "Email" }), render: (user) => user.email },
    {
      key: "role",
      label: t("users.role", { defaultValue: "Role" }),
      render: (user) => roleLabels[user.role],
      className: "whitespace-nowrap",
    },
  ];

  const tableMessages = {
    loading: t("users.loading", { defaultValue: "Loading users…" }),
    error: t("errors.unexpected", { defaultValue: "An unexpected error occurred." }),
    empty: t("users.empty", { defaultValue: "No users found." }),
  };

  const pageHref = (n: number) => {
    const params = new URLSearchParams(searchParams);
    params.set("page", String(n));
    return { search: `?${params.toString()}` };
  };

  const fieldClass = "w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3 py-2 text-sm text-neutral-100 focus-visible:outline-2 focus-visible:outline-sky-400";

  return (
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
        <SearchInput
          name="q" label={t("users.search", { defaultValue: "Search users" })}
          defaultValue={search} maxLength={100} className={fieldClass}
          placeholder={t("users.searchPlaceholder", { defaultValue: "Name or email" })}
        />

        <label className="space-y-1.5 text-sm text-neutral-300 sm:w-40">
          <span className="block">{t("users.role", { defaultValue: "Role" })}</span>
          <select name="role" defaultValue={role} className={fieldClass}>
            <option value="">{t("users.allRoles", { defaultValue: "All roles" })}</option>
            <option value="REGULAR">{roleLabels.REGULAR}</option>
            <option value="MASTER_ADMIN">{roleLabels.MASTER_ADMIN}</option>
          </select>
        </label>

        <button type="submit"
          className="rounded-lg bg-neutral-100 px-4 py-2 text-sm font-semibold text-neutral-950 hover:bg-neutral-200 focus-visible:outline-2 focus-visible:outline-sky-400"
        >{t("users.applyFilters", { defaultValue: "Apply filters" })}
        </button>

      </Form>

      <DataTable
        columns={columns}
        rows={users}
        getRowKey={(user) => user.email}
        loading={!activeResult}
        error={activeResult?.data === null}
        messages={tableMessages}
      />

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

        <Pagination
          page={page}
          totalPages={totalPages}
          label={t("users.pagination", { defaultValue: "Users pagination" })}
          pageHref={pageHref}
          formValues={{ q: search, role }}
        />
      </footer>
    </section>
  );
}
