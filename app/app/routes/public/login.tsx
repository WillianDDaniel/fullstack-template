import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigate } from "react-router";
import { AuthField } from "../../components/AuthField";
import i18n from "../../i18n";
import { authService } from "../../services/authService";

export function meta() {
  return [
    { title: i18n.t("login.title", { defaultValue: "Log in" }) },
    { name: "description", content: i18n.t("login.description", { defaultValue: "Log in to your account." }) },
  ];
}

export default function Login() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { state } = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const title = t("login.title", { defaultValue: "Log in" });
  let submitLabel = title;
  if (loading) submitLabel = t("login.submitting", { defaultValue: "Logging in…" });

  async function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const data = await authService.login(email, password, rememberMe);
      if (data.user) {
        navigate("/", { replace: true });
      }
    } catch (error) {
      const response = (error as Error | null)?.cause;
      if (!(response instanceof Response)) return;

      const { key, message } = await response.json();
      setError(t(key, { defaultValue: message }));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-dvh grid-rows-[auto_1fr] bg-black font-sans text-neutral-100 md:grid-cols-2 md:grid-rows-1">

      <div className="relative flex flex-col items-center justify-center gap-4 border-b border-neutral-800 bg-neutral-950 px-6 py-6 md:border-r md:border-b-0 md:p-12">
        <div className="flex items-center gap-3 md:flex-col md:gap-6 md:text-center">
          <img src="/logo.png" alt="" width={96} height={96} className="size-9 shrink-0 object-contain md:size-20 lg:size-24" />
          <p className="text-base font-semibold tracking-tight md:text-3xl lg:text-4xl">
            {t("app.name", { defaultValue: "Full Stack Template" })}
          </p>
        </div>

        <p className="self-start text-xs text-neutral-400 md:absolute md:bottom-6 md:left-6">
          {t("auth.credit", { defaultValue: "Developed by William Daniel · {{year}}", year: new Date().getFullYear() })}
        </p>
      </div>

      <section aria-labelledby="auth-heading" className="grid min-w-0 place-items-center px-6 py-10 sm:px-10">
        <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-5">
          <h1 id="auth-heading" className="mb-8 text-3xl font-semibold tracking-tight">{title}</h1>
          {error && (
            <div role="alert" className="rounded-lg border border-red-900/70 bg-red-950/40 px-3.5 py-2.5 text-sm text-red-200">
              {error}
            </div>
          )}
          {!error && state?.accountCreated && (
            <p role="status" className="text-sm text-neutral-300">
              {t("register.success", { defaultValue: "Account created. You can now log in." })}
            </p>
          )}
          <AuthField
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.currentTarget.value)}
            label={t("login.email", { defaultValue: "Email" })}
            placeholder={t("login.emailPlaceholder", { defaultValue: "you@example.com" })}
          />
          <AuthField
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.currentTarget.value)}
            label={t("login.password", { defaultValue: "Password" })}
            placeholder={t("login.passwordPlaceholder", { defaultValue: "••••••••" })}
          />
          <label className="flex w-fit cursor-pointer items-center gap-2 text-sm text-neutral-300">
            <input
              name="rememberMe"
              type="checkbox"
              checked={rememberMe}
              onChange={(event) => setRememberMe(event.currentTarget.checked)}
              className="size-4 accent-sky-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
            />
            {t("login.rememberMe", { defaultValue: "Keep me signed in" })}
          </label>
          <button
            type="submit"
            disabled={loading}
            className="mt-1 w-full cursor-pointer rounded-lg bg-neutral-100 px-4 py-3 text-sm font-semibold text-neutral-950 transition-colors hover:bg-neutral-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 disabled:cursor-wait disabled:opacity-50"
          >
            {submitLabel}
          </button>
          <Link to="/register" className="mx-auto block w-fit rounded-sm text-sm text-sky-200 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400">
            {t("register.title", { defaultValue: "Create account" })}
          </Link>
        </form>
      </section>
    </main>
  );
}
