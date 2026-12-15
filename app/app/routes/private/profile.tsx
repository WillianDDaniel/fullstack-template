import { useTranslation } from "react-i18next";
import { AuthField } from "~/components/AuthField";
import { useProfile } from "~/hooks/useProfile";

export default function Profile() {
  const { t } = useTranslation();
  const { user, pending, profileStatus, passwordError, saveProfile, changePassword } = useProfile();

  if (!user) return null;

  const buttonClass = "rounded-lg bg-neutral-100 px-4 py-2 text-sm font-semibold text-neutral-950 hover:bg-neutral-200 focus-visible:outline-2 focus-visible:outline-sky-400 disabled:opacity-50";

  return (
    <section className="px-16 space-y-6 p-6">
      <h1 className="text-2xl font-semibold">{t("profile.title", { defaultValue: "My profile" })}</h1>

      <form
        key={JSON.stringify([user.name, user.avatarUrl])}
        aria-label={t("profile.details", { defaultValue: "Profile details" })}
        className="space-y-4 rounded-xl border border-neutral-800 bg-neutral-950 p-5"
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          void saveProfile({
            name: String(form.get("name") ?? ""),
            avatarUrl: String(form.get("avatarUrl") ?? "").trim() || null,
          });
        }}
      >
        <h2 className="text-lg font-semibold">{t("profile.details", { defaultValue: "Profile details" })}</h2>

        <div className="grid items-start gap-4 md:grid-cols-2">
          <AuthField
            name="name"
            type="text"
            autoComplete="name"
            label={t("profile.name", { defaultValue: "Name" })}
            defaultValue={user.name}
          />
          <label className="block text-sm font-medium text-neutral-200">
            {t("profile.photoUrl", { defaultValue: "Photo URL" })}
            <input
              name="avatarUrl"
              type="url"
              maxLength={2048}
              defaultValue={user.avatarUrl ?? ""}
              className="mt-2 w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3.5 py-3 text-base text-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 md:text-sm"
            />
          </label>
        </div>

        {profileStatus === "saved" && (
          <p role="status" className="text-sm text-neutral-300">
            {t("profile.saved", { defaultValue: "Profile updated." })}
          </p>
        )}

        {profileStatus === "error" && (
          <p role="alert" className="text-sm text-neutral-300">
            {t("profile.saveError", { defaultValue: "Could not update your profile." })}
          </p>
        )}

        <div className="flex justify-end mt-8">
          <button type="submit" disabled={pending !== null} className={buttonClass}>
            {t("profile.save", { defaultValue: "Save profile" })}
          </button>
        </div>
      </form>

      <form
        aria-label={t("profile.changePassword", { defaultValue: "Change password" })}
        className="space-y-4 rounded-xl border border-neutral-800 bg-neutral-950 p-5"
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          void changePassword({
            currentPassword: String(form.get("currentPassword") ?? ""),
            newPassword: String(form.get("newPassword") ?? ""),
          });
        }}
      >
        <h2 className="text-lg font-semibold">{t("profile.changePassword", { defaultValue: "Change password" })}</h2>
        <p className="text-sm text-neutral-400">
          {t("profile.signInAgain", { defaultValue: "After changing your password, sign in again with your new one." })}
        </p>

        <div className="grid items-start gap-4 md:grid-cols-2">
          <AuthField
            name="currentPassword"
            type="password"
            autoComplete="current-password"
            label={t("profile.currentPassword", { defaultValue: "Current password" })}
          />
          <AuthField
            name="newPassword"
            type="password"
            autoComplete="new-password"
            label={t("profile.newPassword", { defaultValue: "New password" })}
          />
        </div>

        {passwordError && (
          <p role="alert" className="text-sm text-neutral-300">
            {passwordError === "incorrect"
              ? t("profile.invalidPassword", { defaultValue: "Current password is incorrect." })
              : t("profile.passwordError", { defaultValue: "Could not change your password." })}
          </p>
        )}

        <div className="flex justify-end mt-8">
          <button type="submit" disabled={pending !== null} className={buttonClass}>
            {t("profile.changePassword", { defaultValue: "Change password" })}
          </button>
        </div>
      </form>
    </section>
  );
}
