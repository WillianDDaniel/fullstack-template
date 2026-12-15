import { describe, expect, it } from "vitest";
import routes from "../app/routes";

describe("routes configuration", () => {
  it("exports route configuration matching public, private, and admin sections", () => {
    expect(routes).toBeDefined();
    expect(Array.isArray(routes)).toBe(true);
    expect(routes).toHaveLength(3);

    const [authenticatedLayout, loginRoute, registerRoute] = routes as any;

    expect(authenticatedLayout.file).toBe("layout/index.tsx");
    expect(authenticatedLayout.children).toHaveLength(4);

    expect(authenticatedLayout.children[0].index).toBe(true);
    expect(authenticatedLayout.children[0].file).toBe("routes/private/home.tsx");

    expect(authenticatedLayout.children[1].path).toBe("profile");
    expect(authenticatedLayout.children[1].file).toBe("routes/private/profile.tsx");

    expect(authenticatedLayout.children[2].path).toBe("admin/dashboard");
    expect(authenticatedLayout.children[2].file).toBe("routes/admin/dash.tsx");

    expect(authenticatedLayout.children[3].path).toBe("admin/users");
    expect(authenticatedLayout.children[3].file).toBe("routes/admin/users.tsx");

    expect(loginRoute.path).toBe("login");
    expect(loginRoute.file).toBe("routes/public/login.tsx");

    expect(registerRoute.path).toBe("register");
    expect(registerRoute.file).toBe("routes/public/register.tsx");
  });
});
