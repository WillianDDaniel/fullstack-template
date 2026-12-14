import { useTranslation } from "react-i18next";

export default function dash() {
  const { t } = useTranslation();

  return (
    <section className="grid min-h-full place-items-center px-6 py-12">
      <div className="w-full max-w-md rounded-2xl border border-dashed border-neutral-800 bg-neutral-950 px-6 py-8 text-center sm:px-8 sm:py-10">
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
          {t("dash.placeholderTitle", { defaultValue: "Dashboard page placeholder" })}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-neutral-400">
          {t("dash.placeholderDescription", { defaultValue: "Edit this page to make it your own." })}
        </p>
      </div>
    </section>
  );
}
