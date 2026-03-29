import { createRouter, createRootRoute, createRoute } from "@tanstack/react-router";
import { Layout } from "./components/Layout";
import { IndexPage } from "./pages/IndexPage";
import { ComparePage } from "./pages/ComparePage";
import { DesignPage } from "./pages/DesignPage";

const rootRoute = createRootRoute({ component: Layout });

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: IndexPage,
});

const compareRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/compare",
  component: ComparePage,
});

const designRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/design/$id",
  component: DesignPage,
});

const routeTree = rootRoute.addChildren([indexRoute, compareRoute, designRoute]);

export const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
