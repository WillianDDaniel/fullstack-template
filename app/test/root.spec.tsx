import { renderToStaticMarkup } from "react-dom/server";
import { Route, Routes, StaticRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import App, { ErrorBoundary, Layout, links } from "../app/root";

let mockResolvedLanguage: string | undefined = "en";

vi.mock("react-i18next", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-i18next")>();
  return {
    ...actual,
    useTranslation: (...args: any[]) => {
      const result = (actual.useTranslation as any)(...args);
      return {
        ...result,
        i18n: {
          ...result.i18n,
          get resolvedLanguage() {
            return mockResolvedLanguage;
          },
        },
      };
    },
  };
});

vi.mock("react-router", async (importOriginal) => ({
  ...await importOriginal<typeof import("react-router")>(),
  Links: () => null,
  Meta: () => null,
  Scripts: () => null,
  ScrollRestoration: () => null,
}));

describe("Root route", () => {
  it("renders the document language and layout content", () => {
    const markup = renderToStaticMarkup(<Layout><main>Page content</main></Layout>);

    expect(markup).toContain('<html lang="en">');
    expect(markup).toContain("<main>Page content</main>");
  });

  it("falls back to 'en' when resolvedLanguage is undefined", () => {
    mockResolvedLanguage = undefined;
    const markup = renderToStaticMarkup(<Layout><main>Default</main></Layout>);
    expect(markup).toContain('<html lang="en">');
    mockResolvedLanguage = "en";
  });

  it("renders a nested route in the outlet", () => {
    const markup = renderToStaticMarkup(
      <StaticRouter location="/">
        <Routes>
          <Route element={<App />}>
            <Route index element={<h1>Nested route</h1>} />
          </Route>
        </Routes>
      </StaticRouter>,
    );

    expect(markup).toContain("<h1>Nested route</h1>");
  });

  it("shows the not-found message for a 404 route error", () => {
    const error = { status: 404, statusText: "Not Found", internal: false, data: null };
    const markup = renderToStaticMarkup(<ErrorBoundary params={{}} error={error} />);

    expect(markup).toMatch(/<h1[^>]*>404<\/h1>/);
    expect(markup).toContain("The requested page could not be found.");
  });

  it("shows the route error message for non-404 route errors", () => {
    const error = { status: 500, statusText: "Internal Server Error", internal: false, data: null };
    const markup = renderToStaticMarkup(<ErrorBoundary params={{}} error={error} />);

    expect(markup).toMatch(/<h1[^>]*>Error<\/h1>/);
    expect(markup).toContain("An unexpected error occurred.");
  });

  it("shows error stack in DEV mode for generic Error instances", () => {
    const error = new Error("Test failure message");
    const markup = renderToStaticMarkup(<ErrorBoundary params={{}} error={error} />);

    expect(markup).toMatch(/<h1[^>]*>Oops!<\/h1>/);
    expect(markup).toContain("An unexpected error occurred.");
    expect(markup).toContain("Test failure message");
    expect(markup).toContain("<pre");
  });

  it("handles non-Error unknown error objects without stack trace", () => {
    const markup = renderToStaticMarkup(<ErrorBoundary params={{}} error="simple error string" />);

    expect(markup).toMatch(/<h1[^>]*>Oops!<\/h1>/);
    expect(markup).not.toContain("<pre");
  });

  it("returns font links from links function", () => {
    const result = links({} as any);
    expect(result).toHaveLength(3);
    expect(result[0]).toEqual({ rel: "preconnect", href: "https://fonts.googleapis.com" });
  });
});
