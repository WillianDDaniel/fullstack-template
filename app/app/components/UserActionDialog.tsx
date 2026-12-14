import { useEffect, useId, useRef, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import type { UserSelection } from "~/hooks/useUsers";

type UserActionDialogProps = {
  selection: UserSelection;
  details: UserDetails | null;
  error: "duplicate" | "request" | null;
  saving: boolean;
  onClose: () => void;
  onSubmit: (input?: UpdateUserInput) => Promise<void>;
};

export function UserActionDialog({ selection, details, error, saving, onClose, onSubmit }: UserActionDialogProps) {
  const { t, i18n } = useTranslation();
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const { action, user } = selection;
  const titles = {
    view: t("users.actions.viewTitle", { defaultValue: "User details" }),
    edit: t("users.actions.editTitle", { defaultValue: "Edit user" }),
    delete: t("users.actions.deleteTitle", { defaultValue: "Delete user" }),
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
    if (action === "edit") {
      const form = new FormData(event.currentTarget);
      void onSubmit({ name: String(form.get("name")), email: String(form.get("email")) });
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
            {t("users.actions.deletePrompt", { defaultValue: "Delete {{name}} ({{email}})?", name: user.name, email: user.email })}
          </p>
        )}

        {action !== "delete" && !details && !error && (
          <p role="status" className="text-neutral-400">
            {t("users.actions.loading", { defaultValue: "Loading user…" })}
          </p>
        )}

        {action === "view" && details && (
          <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-3">
            <dt className="text-neutral-400">{t("users.name", { defaultValue: "Name" })}</dt>
            <dd className="break-words">{details.name}</dd>
            <dt className="text-neutral-400">{t("users.email", { defaultValue: "Email" })}</dt>
            <dd className="break-words">{details.email}</dd>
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

        {action === "edit" && details && (
          <div className="space-y-4">
            <label className="block text-neutral-300">
              {t("users.name", { defaultValue: "Name" })}
              <input name="name" defaultValue={details.name} maxLength={100} required disabled={saving} className={fieldClass} />
            </label>
            <label className="block text-neutral-300">
              {t("users.email", { defaultValue: "Email" })}
              <input name="email" type="email" defaultValue={details.email} maxLength={254} required disabled={saving} className={fieldClass} />
            </label>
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
          {(action === "delete" || (action === "edit" && details)) && (
            <button type="submit" disabled={saving} className="rounded-lg bg-neutral-100 px-3 py-2 font-medium text-neutral-950 hover:bg-neutral-200 disabled:opacity-50">
              {action === "delete"
                ? t("users.actions.delete", { defaultValue: "Delete" })
                : t("users.actions.save", { defaultValue: "Save" })}
            </button>
          )}
        </div>
      </form>
    </dialog>
  );
}
