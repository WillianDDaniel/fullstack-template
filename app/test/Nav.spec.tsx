import { renderToStaticMarkup } from "react-dom/server";
import { StaticRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { Nav } from "../app/components/Nav";
import "../app/i18n";

describe("Nav", () => {
  it("shows Home for regular users", () => {
    const markup = renderToStaticMarkup(
      <StaticRouter location="/">
        <Nav role="REGULAR" expanded />
      </StaticRouter>,
    );

    expect(markup).toContain('href="/"');
    expect(markup).toContain('aria-label="Home"');
    expect(markup).not.toContain('href="/admin/');
  });

  it("shows the admin links and their labels when expanded", () => {
    const markup = renderToStaticMarkup(
      <StaticRouter location="/admin/users">
        <Nav role="MASTER_ADMIN" expanded />
      </StaticRouter>,
    );

    expect(markup).toContain('href="/admin/dashboard"');
    expect(markup).toContain('href="/admin/users"');
    expect(markup).toMatch(/>Dashboard</);
    expect(markup).toMatch(/>Users</);
  });

  it("keeps the admin links accessible with the sidebar collapsed", () => {
    const markup = renderToStaticMarkup(
      <StaticRouter location="/admin/users">
        <Nav role="MASTER_ADMIN" expanded={false} />
      </StaticRouter>,
    );

    expect(markup).toContain('aria-label="Dashboard"');
    expect(markup).toContain('aria-label="Users"');
    expect(markup).not.toMatch(/>(Dashboard|Users)</);
  });
});
