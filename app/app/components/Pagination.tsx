import { useId } from "react";
import { useTranslation } from "react-i18next";
import { Form, Link, type To } from "react-router";

type PaginationProps = {
  page: number;
  totalPages: number;
  label: string;
  pageHref: (page: number) => To;
  formValues?: Record<string, string>;
};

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

export function Pagination({ page, totalPages, label, pageHref, formValues = {} }: PaginationProps) {
  const { t } = useTranslation();
  const pageInputId = useId();

  if (totalPages <= 1) return null;

  const pageItemClass = "inline-flex h-9 min-w-9 items-center justify-center rounded-lg border border-neutral-800 px-3 text-sm";
  const pageLinkClass = `${pageItemClass} hover:bg-neutral-900 focus-visible:outline-2 focus-visible:outline-sky-400`;
  const pageCurrentClass = `${pageItemClass} border-neutral-100 bg-neutral-100 font-semibold text-neutral-950`;
  const pageDisabledClass = `${pageItemClass} opacity-40`;

  return (
    <div className="flex flex-wrap items-center gap-4">
      <nav
        aria-label={label}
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
        {Object.entries(formValues).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
        <label htmlFor={pageInputId}>{t("users.goTo", { defaultValue: "Go to page" })}</label>
        <input
          id={pageInputId}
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
  );
}
