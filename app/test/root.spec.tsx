import { renderToStaticMarkup } from "react-dom/server";
import { Route, Routes, StaticRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import App, { ErrorBoundary, Layout } from "../app/root";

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
});
