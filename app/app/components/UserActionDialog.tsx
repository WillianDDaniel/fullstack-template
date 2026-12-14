import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { AuthField } from "~/components/AuthField";
import type { UserSelection } from "~/hooks/useUsers";

type UserActionDialogProps = {
  selection: UserSelection;
  details: UserDetails | null;
  error: "duplicate" | "request" | null;
  saving: boolean;
  onClose: () => void;
  onResetPassword: () => Promise<string | undefined>;
  onSubmit: (input?: UpdateUserInput | CreateUserInput) => Promise<void>;
};

export function UserActionDialog({ selection, details, error, saving, onClose, onSubmit, onResetPassword }: UserActionDialogProps) {
  const { t, i18n } = useTranslation();
  const dialog = useRef<HTMLDialogElement>(null);
  const passwordField = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const [newPassword, setNewPassword] = useState<string>();
  const [copyStatus, setCopyStatus] = useState<"copied" | "manual">();
  const { action } = selection;
  const editingFields = action === "create" || (action === "edit" && details !== null);

  const titles = {
    create: t("users.actions.addUser", { defaultValue: "Add user" }),
    view: t("users.actions.viewTitle", { defaultValue: "User details" }),
    edit: t("users.actions.editTitle", { defaultValue: "Edit user" }),
    delete: t("users.actions.deleteTitle", { defaultValue: "Delete user" }),
  };

  const submitLabels = {
    create: t("users.actions.create", { defaultValue: "Create user" }),
    edit: t("users.actions.save", { defaultValue: "Save" }),
    delete: t("users.actions.delete", { defaultValue: "Delete" }),
  };

  useEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }, []);

  function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (action === "delete") {
      void onSubmit();
      return;
    }
    if (!editingFields) return;
    const form = new FormData(event.currentTarget);
    const input = { name: String(form.get("name")), email: String(form.get("email")) };

    if (action === "create") {
      void onSubmit({ ...input, password: String(form.get("password")) });
      return;
    }
    void onSubmit(input);
  }

  async function handleResetPassword() {
    const password = await onResetPassword();
    if (password) setNewPassword(password);
  }

  async function handleCopyPassword() {
    if (!newPassword) return;

    try {
      await navigator.clipboard.writeText(newPassword);
      setCopyStatus("copied");
    } catch {
      passwordField.current?.focus();
      passwordField.current?.select();
      setCopyStatus("manual");
    }
  }

  const fieldClass = "mt-1.5 block w-full rounded-lg border border-neutral-800 bg-black px-3 py-2 text-neutral-100 focus-visible:outline-2 focus-visible:outline-sky-400";

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="m-auto w-[min(28rem,calc(100%-2rem))] rounded-xl border border-neutral-800 bg-neutral-950 p-6 text-neutral-100 backdrop:bg-black/60"
    >
      <form onSubmit={handleSubmit} className="space-y-5 text-sm">
        <h2 id={titleId} className="text-xl font-semibold">{titles[action]}</h2>

        {action === "delete" && (
          <p className="text-neutral-300">
            {t("users.actions.deletePrompt", { defaultValue: "Delete {{name}} ({{email}})?", name: selection.user.name, email: selection.user.email })}
          </p>
        )}

        {(action === "view" || action === "edit") && !details && !error && (
          <p role="status" className="text-neutral-400">
            {t("users.actions.loading", { defaultValue: "Loading user…" })}
          </p>
        )}

        {action === "view" && details && (
          <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-3">
            <dt className="text-neutral-400">{t("users.name", { defaultValue: "Name" })}</dt>
            <dd className="wrap-break-word">{details.name}</dd>
            <dt className="text-neutral-400">{t("users.email", { defaultValue: "Email" })}</dt>
            <dd className="wrap-break-word">{details.email}</dd>
            <dt className="text-neutral-400">{t("users.role", { defaultValue: "Role" })}</dt>
            <dd>{t("users.roles.regular", { defaultValue: "Regular" })}</dd>
            <dt className="text-neutral-400">{t("users.actions.status", { defaultValue: "Status" })}</dt>
            <dd>{details.isActive
              ? t("users.actions.active", { defaultValue: "Active" })
              : t("users.actions.inactive", { defaultValue: "Inactive" })}</dd>
            <dt className="text-neutral-400">{t("users.actions.createdAt", { defaultValue: "Created" })}</dt>
            <dd>{new Intl.DateTimeFormat(i18n.resolvedLanguage).format(new Date(details.createdAt))}</dd>
          </dl>
        )}

        {editingFields && (
          <div className="space-y-4">
            <label className="block text-neutral-300">
              {t("users.name", { defaultValue: "Name" })}
              <input name="name" defaultValue={details?.name} maxLength={100} required disabled={saving} className={fieldClass} />
            </label>
            <label className="block text-neutral-300">
              {t("users.email", { defaultValue: "Email" })}
              <input name="email" type="email" defaultValue={details?.email} maxLength={254} required disabled={saving} className={fieldClass} />
            </label>
            {action === "create" && (
              <AuthField
                name="password"
                type="password"
                autoComplete="new-password"
                label={t("login.password", { defaultValue: "Password" })}
              />
            )}
          </div>
        )}

        {action === "edit" && details && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={handleResetPassword}
              disabled={saving || Boolean(newPassword)}
              className="rounded-lg border border-neutral-800 px-3 py-2 hover:bg-neutral-900 disabled:opacity-50"
            >
              {t("users.actions.resetPassword", { defaultValue: "Reset password" })}
            </button>
            {newPassword && (
              <div className="space-y-2">
                <p role="status" className="text-neutral-400">
                  {t("users.actions.copyPassword", { defaultValue: "Copy and save this password. It is shown only once." })}
                </p>
                <div className="flex rounded-lg border border-neutral-800 bg-black">
                  <input
                    ref={passwordField}
                    aria-label={t("users.actions.newPassword", { defaultValue: "New password" })}
                    value={newPassword}
                    readOnly
                    spellCheck={false}
                    className="min-w-0 flex-1 rounded-l-lg bg-transparent px-3 py-2 font-mono focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sky-400"
                  />
                  <button
                    type="button"
                    onClick={handleCopyPassword}
                    aria-live="polite"
                    className="shrink-0 rounded-r-lg border-l border-neutral-800 px-3 py-2 hover:bg-neutral-900 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sky-400"
                  >
                    {copyStatus === "copied"
                      ? t("users.actions.copied", { defaultValue: "Copied" })
                      : t("users.actions.copy", { defaultValue: "Copy" })}
                  </button>
                </div>
                {copyStatus === "manual" && (
                  <p role="status" className="text-neutral-400">
                    {t("users.actions.copyManually", { defaultValue: "Password selected. Copy it manually." })}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {error && (
          <p role="alert" className="text-neutral-300">
            {error === "duplicate"
              ? t("users.actions.emailInUse", { defaultValue: "Email already in use." })
              : t("users.actions.requestError", { defaultValue: "Could not complete the action. Please try again." })}
          </p>
        )}

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={saving} className="rounded-lg border border-neutral-800 px-3 py-2 hover:bg-neutral-900 disabled:opacity-50">
            {action === "view"
              ? t("users.actions.close", { defaultValue: "Close" })
              : t("users.actions.cancel", { defaultValue: "Cancel" })}
          </button>
          {action !== "view" && (action === "delete" || editingFields) && (
            <button type="submit" disabled={saving} className="rounded-lg bg-neutral-100 px-3 py-2 font-medium text-neutral-950 hover:bg-neutral-200 disabled:opacity-50">
              {submitLabels[action]}
            </button>
          )}
        </div>
      </form>
    </dialog>
  );
}
