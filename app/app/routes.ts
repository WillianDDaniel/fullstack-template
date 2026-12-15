import { type RouteConfig, index, layout, route } from "@react-router/dev/routes";

export default [
  layout("layout/index.tsx", [
    //Private routes
    index("routes/private/home.tsx"),
    route("profile", "routes/private/profile.tsx"),

    //Admin routes
    route("admin/dashboard", "routes/admin/dash.tsx"),
    route("admin/users", "routes/admin/users.tsx"),
  ]),

  //Public routes
  route("login", "routes/public/login.tsx"),
  route("register", "routes/public/register.tsx"),

] satisfies RouteConfig;
