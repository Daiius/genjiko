import { Link, Outlet } from "@tanstack/react-router";

export const Layout = () => (
  <div className="min-h-screen">
    <nav className="navbar bg-base-200">
      <div className="flex-1">
        <Link to="/" className="btn btn-ghost text-xl">源氏香図</Link>
      </div>
      <div className="flex-none">
        <ul className="menu menu-horizontal px-1">
          <li><Link to="/">一覧</Link></li>
          <li><Link to="/compare">比較ゲーム</Link></li>
        </ul>
      </div>
    </nav>
    <main>
      <Outlet />
    </main>
  </div>
);
