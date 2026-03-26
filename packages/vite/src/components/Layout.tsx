import { Link, Outlet } from "@tanstack/react-router";
import { GenjikoLogo } from "./GenjikoLogo";

export const Layout = () => (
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
            <Link to="/">一覧</Link>
          </li>
          <li>
            <Link to="/compare">比較ゲーム</Link>
          </li>
          <li>
            <Link to="/design">デザイン</Link>
          </li>
        </ul>
      </div>
    </nav>
    <main>
      <Outlet />
    </main>
  </div>
);
