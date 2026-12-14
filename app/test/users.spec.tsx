import { renderToStaticMarkup } from "react-dom/server";
import { RouterContextProvider } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import Users, { clientLoader } from "../app/routes/admin/users";
import "../app/i18n";

const users = [{ name: "Test User", email: "user@example.test" }];
const url = new URL("http://localhost/admin/users");
const pathname = url.pathname;
const loader = {
  request: new Request(url), url, params: {}, pattern: pathname,
  context: new RouterContextProvider(), serverLoader: async () => { throw new Error("No server loader"); },
} satisfies Parameters<typeof clientLoader>[0];

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Users page", () => {
  it("renders the user name and email returned by the loader", () => {
    const markup = renderToStaticMarkup(
      <Users
        params={{}}
        loaderData={users}
        matches={[
          { id: "root", params: {}, pathname, loaderData: undefined, handle: undefined },
          { id: "layout/index", params: {}, pathname, loaderData: undefined, handle: undefined },
          { id: "routes/admin/users", params: {}, pathname, loaderData: users, handle: undefined },
        ]}
      />,
    );

    expect(markup).toMatch(/<h1[^>]*>Users<\/h1>/);
    expect(markup).toMatch(/<td[^>]*>Test User<\/td>/);
    expect(markup).toMatch(/<td[^>]*>user@example\.test<\/td>/);
  });
});

describe("Users clientLoader", () => {
  it("returns the users from an authenticated API request", async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ users }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(clientLoader(loader)).resolves.toEqual(users);
    expect(fetchMock).toHaveBeenCalledWith("/api/users", { credentials: "include", signal: loader.request.signal });
  });

  it.each([
    { status: 401, destination: "/login" },
    { status: 403, destination: "/" },
  ])("redirects to $destination on status $status", async ({ status, destination }) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status })));

    await expect(clientLoader(loader)).rejects.toSatisfy(
      (response: Response) => response.status === 302 && response.headers.get("Location") === destination,
    );
  });

  it("preserves an unexpected server error status", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 500 })));

    await expect(clientLoader(loader)).rejects.toMatchObject({ status: 500 });
  });
});
