import { Outlet } from "react-router-dom";

export default function Layout() {
  return (
    <div className="min-h-screen bg-neutral-50">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <main id="main-content" className="min-h-[calc(100vh-var(--header-height))]">
        <Outlet />
      </main>
    </div>
  );
}