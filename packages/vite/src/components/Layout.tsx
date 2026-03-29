import { Link, Outlet, useMatchRoute } from "@tanstack/react-router";
import { clsx } from "clsx";
import { GenjikoLogo } from "./GenjikoLogo";

const activeClassName = "active font-bold bg-base-300";

export const Layout = () => {
  const matchRoute = useMatchRoute();
  const isDesign = matchRoute({ to: "/design/$id", fuzzy: true });

  return (
    <div className="min-h-screen">
      <nav className="navbar bg-base-200">
        <div className="flex-1">
          <Link to="/" className="btn btn-ghost">
            <GenjikoLogo className="h-8" />
          </Link>
        </div>
        <div className="flex-none">
          <ul className="menu menu-horizontal px-1">
            <li>
              <Link
                to="/"
                className="data-[status=active]:active data-[status=active]:font-bold data-[status=active]:bg-base-300"
                activeOptions={{ exact: true }}
              >
                一覧
              </Link>
            </li>
            <li>
              <Link
                to="/compare"
                className="data-[status=active]:active data-[status=active]:font-bold data-[status=active]:bg-base-300"
              >
                比較ゲーム
              </Link>
            </li>
            <li>
              <Link
                to="/design/$id"
                params={{ id: "hahakigi" }}
                className={clsx(isDesign && activeClassName)}
              >
                デザイン
              </Link>
            </li>
          </ul>
        </div>
      </nav>
      <main>
        <Outlet />
      </main>
    </div>
  );
};
