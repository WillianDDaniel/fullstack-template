import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router";

import { DataTable, type DataTableColumn } from "~/components/DataTable";
import { Pagination } from "~/components/Pagination";
import { SearchInput } from "~/components/SearchInput";

import { UserActionDialog } from "~/components/UserActionDialog";
import { useUsers } from "~/hooks/useUsers";

export default function Users() {
  const { t } = useTranslation();

  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.toString();

  const { activeResult, selection, details, detailsError, isSaving, openAction, closeAction, submitAction, resetPassword } = useUsers(query);
  const users = activeResult?.data?.users ?? [];
  const { page, total, totalPages } = activeResult?.data?.pagination ?? { page: 1, total: 0, totalPages: 1 };
  const search = searchParams.get("q") ?? "";
  const role = searchParams.get("role") ?? "";

  const [searchText, setSearchText] = useState(search);

  useEffect(() => {
    setSearchText(search);
  }, [search]);

  useEffect(() => {
    if (searchText === search) return;

    const timer = window.setTimeout(() => {
      setSearchParams({ q: searchText, role }, { replace: true, preventScrollReset: true });
    }, 1200);

    return () => window.clearTimeout(timer);
  }, [role, search, searchText, setSearchParams]);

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

  const actions = [
    {
      type: "view",
      label: t("users.actions.view", { defaultValue: "View" }),
      icon: <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" /><circle cx="12" cy="12" r="2.5" /></>,
    },
    {
      type: "edit",
      label: t("users.actions.edit", { defaultValue: "Edit" }),
      icon: <path d="m14 6 4 4M4 20l4-1 12-12-3-3L5 16l-1 4Z" />,
    },
    {
      type: "delete",
      label: t("users.actions.delete", { defaultValue: "Delete" }),
      icon: <path d="M4 7h16m-14 0 1 13h10l1-13M9 7V4h6v3m-5 3v7m4-7v7" />,
    },
  ] as const;

  const tableMessages = {
    loading: t("users.loading", { defaultValue: "Loading users…" }),
    error: activeResult?.error ?? t("errors.unexpectederror", { defaultValue: "An unexpected error occurred." }),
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

      <header className="flex shrink-0 items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">
          {t("users.title", { defaultValue: "Users" })}
        </h1>
        <button
          type="button"
          onClick={() => openAction({ action: "create" })}
          className="rounded-lg bg-neutral-100 px-4 py-2 text-sm font-semibold text-neutral-950 hover:bg-neutral-200 focus-visible:outline-2 focus-visible:outline-sky-400"
        >
          {t("users.actions.addUser", { defaultValue: "Add user" })}
        </button>
      </header>

      <div
        role="search"
        aria-label={t("users.search", { defaultValue: "Search users" })}
        className="flex shrink-0 flex-col gap-3 border-b border-neutral-800 pb-6 sm:flex-row sm:items-end"
      >
        <SearchInput
          name="q"
          label={t("users.search", { defaultValue: "Search users" })}
          value={searchText}
          onChange={(event) => setSearchText(event.currentTarget.value)}
          maxLength={100}
          className={fieldClass}
          placeholder={t("users.searchPlaceholder", { defaultValue: "Name or email" })}
        />

        <label className="space-y-1.5 text-sm text-neutral-300 sm:w-40">
          <span className="block">{t("users.role", { defaultValue: "Role" })}</span>
          <select
            name="role"
            value={role}
            onChange={(event) => {
              setSearchParams({ q: searchText, role: event.currentTarget.value }, { preventScrollReset: true });
            }}
            className={fieldClass}
          >
            <option value="">{t("users.allRoles", { defaultValue: "All roles" })}</option>
            <option value="REGULAR">{roleLabels.REGULAR}</option>
            <option value="MASTER_ADMIN">{roleLabels.MASTER_ADMIN}</option>
          </select>
        </label>
      </div>

      <DataTable
        columns={columns}
        rows={users}
        getRowKey={(user) => user.id}
        loading={!activeResult}
        error={activeResult?.data === null}
        messages={tableMessages}
        actions={{
          label: t("users.actions.label", { defaultValue: "Actions" }),
          render: (user) => user.role === "REGULAR" && (
            <div className="flex items-center justify-end gap-1">
              {actions.map(({ type, label, icon }) => (
                <button
                  key={type}
                  type="button"
                  aria-label={t("users.actions.forUser", { defaultValue: "{{action}} {{name}}", action: label, name: user.name })}
                  title={label}
                  onClick={() => openAction({ action: type, user })}
                  className="grid size-8 place-items-center rounded-md text-neutral-300 hover:bg-neutral-900 focus-visible:outline-2 focus-visible:outline-sky-400"
                >
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="size-4">
                    {icon}
                  </svg>
                </button>
              ))}
            </div>
          ),
        }}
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

      {selection && (
        <UserActionDialog
          selection={selection}
          details={details}
          detailsError={detailsError}
          saving={isSaving}
          onClose={closeAction}
          onSubmit={submitAction}
          onResetPassword={resetPassword}
        />
      )}
    </section>
  );
}
