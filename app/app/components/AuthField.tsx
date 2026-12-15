import { useState, type ComponentPropsWithoutRef } from "react";
import { useTranslation } from "react-i18next";

type AuthFieldProps = Pick<ComponentPropsWithoutRef<"input">, "type" | "autoComplete" | "placeholder" | "defaultValue" | "value" | "onChange" | "aria-invalid" | "aria-describedby"> & {
  name: string;
  label: string;
};

export function AuthField({ name, label, type, onChange, ...inputProps }: AuthFieldProps) {
  const { t } = useTranslation();
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === "password";

  return (
    <div>
      <label htmlFor={name} className="mb-2 block text-sm font-medium text-neutral-200">{label}</label>
      <div className="relative">
        <input
          {...inputProps}
          id={name}
          name={name}
          type={isPassword && showPassword ? "text" : type}
          autoCapitalize={isPassword ? "none" : undefined}
          spellCheck={isPassword ? false : undefined}
          required
          onChange={(event) => {
            event.currentTarget.setCustomValidity("");
            onChange?.(event);
          }}
          className={`w-full rounded-lg border border-neutral-800 bg-neutral-950 px-3.5 py-3 text-base text-neutral-100 placeholder:text-neutral-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 md:text-sm ${isPassword ? "pr-12 [&::-ms-reveal]:hidden" : ""}`}
        />

        {isPassword && (
          <button
            type="button"
            aria-controls={name}
            aria-label={showPassword
              ? t("auth.hidePassword", { defaultValue: "Hide password" })
              : t("auth.showPassword", { defaultValue: "Show password" })}
            onClick={() => setShowPassword((shown) => !shown)}
            className="absolute inset-y-1 right-1 grid w-10 cursor-pointer place-items-center rounded-md text-neutral-400 hover:bg-neutral-900 hover:text-neutral-100 focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="size-5">
              {showPassword ? (
                <path d="m3 3 18 18M10.6 10.7a2 2 0 0 0 2.7 2.7M9.9 5.2c.7-.1 1.4-.2 2.1-.2 5 0 8.4 4.4 9.6 6.3a1.3 1.3 0 0 1 0 1.4 17 17 0 0 1-2.3 2.8M6.3 6.3a17 17 0 0 0-3.9 5 1.3 1.3 0 0 0 0 1.4C3.6 14.6 7 19 12 19c1.8 0 3.4-.6 4.7-1.4" />
              ) : (
                <>
                  <path d="M2.4 11.3C3.6 9.4 7 5 12 5s8.4 4.4 9.6 6.3a1.3 1.3 0 0 1 0 1.4C20.4 14.6 17 19 12 19s-8.4-4.4-9.6-6.3a1.3 1.3 0 0 1 0-1.4Z" />
                  <circle cx="12" cy="12" r="3" />
                </>
              )}
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}
