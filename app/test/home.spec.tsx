import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import Home from "../app/routes/private/home";
import "../app/i18n";

it("renders the home placeholder", () => {
  const markup = renderToStaticMarkup(<Home />);

  expect(markup).toMatch(/<h1[^>]*>Home page placeholder<\/h1>/);
  expect(markup).toContain("Edit this page to make it your own.");
});
