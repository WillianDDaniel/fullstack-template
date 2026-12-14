import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import Dashboard from "../app/routes/admin/dash";
import "../app/i18n";

it("renders the dashboard placeholder", () => {
  const markup = renderToStaticMarkup(<Dashboard />);

  expect(markup).toMatch(/<h1[^>]*>Dashboard page placeholder<\/h1>/);
  expect(markup).toContain("Edit this page to make it your own.");
});
