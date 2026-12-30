import { useState } from "react";
import {
  Routes,
  Route,
  Navigate,
  NavLink,
  Outlet,
  useNavigate,
  Link,
} from "react-router-dom";
import {
  CalendarDays,
  LayoutDashboard,
  FolderTree,
  Plus,
  LogOut,
  Menu,
  Globe2,
  CalendarCheck,
} from "lucide-react";
import { useAuth, useToast, TimezoneContext } from "./state";
import { Loading } from "./components";
import { browserTimezone, timezones, errorMessage } from "./api";
import Login from "./pages/Login";
import Events from "./pages/Events";
import CreateEvent from "./pages/CreateEvent";
import EventDetail from "./pages/EventDetail";
import Dashboard from "./pages/Dashboard";
import Categories from "./pages/Categories";
function Protected({ admin = false }) {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" replace />;
  if (admin && user.role !== "ADMIN") return <Navigate to="/events" replace />;
  return <Outlet />;
}
function Brand({ onClick }) {
  return (
    <Link
      to="/events"
      className="brand"
      aria-label="Gather home"
      onClick={onClick}
    >
      <span className="brand-icon">
        <CalendarDays size={22} />
      </span>
      <span className="hidden sm:inline">
        gather<span className="text-indigo-500">.</span>
      </span>
    </Link>
  );
}
function Layout() {
  const { user, logout } = useAuth(),
    navigate = useNavigate(),
    toast = useToast(),
    [timezone, setTimezone] = useState(browserTimezone),
    [open, setOpen] = useState(false);
  const nav = [
    ["/events", CalendarDays, "Discover events"],
    ["/events/my-events", CalendarCheck, "My events"],
    ["/events/create", Plus, "Create event"],
    ...(user?.role === "ADMIN"
      ? [
          ["/admin/dashboard", LayoutDashboard, "Overview"],
          ["/admin/events", CalendarDays, "Manage events"],
          ["/admin/categories", FolderTree, "Categories"],
        ]
      : []),
  ];
  return (
    <div className={user ? "min-h-screen" : "min-h-screen guest"}>
      {user && (
        <aside className={`sidebar ${open ? "visible" : ""}`}>
          <Brand onClick={() => setOpen(false)} />
          <p className="eyebrow px-4 mt-10 mb-3">WORKSPACE</p>
          <nav className="space-y-1">
            {nav.map(([path, Icon, label]) => (
              <NavLink
                key={path}
                to={path}
                end
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `nav-link ${isActive ? "active" : ""}`
                }
              >
                <Icon size={19} />
                {label}
              </NavLink>
            ))}
          </nav>
        </aside>
      )}
      {user && open && (
        <button
          className="sidebar-backdrop"
          aria-label="Close navigation"
          onClick={() => setOpen(false)}
        />
      )}
      <div className={user ? "main-shell" : ""}>
        <header className="topbar">
          {user ? (
            <div className="flex items-center gap-3">
              <button
                className="icon-button lg:hidden"
                aria-label="Open navigation"
                onClick={() => setOpen(!open)}
              >
                <Menu />
              </button>
              <span className="muted text-sm hidden lg:inline">
                Event management portal
              </span>
            </div>
          ) : (
            <Brand />
          )}
          <div className="flex items-center gap-2 sm:gap-4 min-w-0">
            <label className="relative min-w-0">
              <Globe2
                className="absolute top-3 left-3 pointer-events-none text-indigo-500"
                size={16}
              />
              <select
                aria-label="Display timezone"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="pl-9 text-xs h-10 max-w-40 sm:max-w-56 text-slate-600 truncate"
              >
                {timezones.map((zone) => (
                  <option key={zone}>{zone}</option>
                ))}
              </select>
            </label>
            {user ? (
              <>
                <div className="avatar">{user.name.slice(0, 1)}</div>
                <div className="hidden sm:block">
                  <p className="text-sm font-semibold">{user.name}</p>
                  <p className="muted text-xs capitalize">
                    {user.role.toLowerCase()}
                  </p>
                </div>
                <button
                  aria-label="Sign out"
                  className="icon-button"
                  onClick={async () => {
                    try {
                      await logout();
                      navigate("/login", { replace: true });
                    } catch (error) {
                      if (error.response?.status !== 401)
                        toast(errorMessage(error));
                    }
                  }}
                >
                  <LogOut size={18} />
                </button>
              </>
            ) : (
              <Link to="/login" className="btn primary whitespace-nowrap">
                Sign in
              </Link>
            )}
          </div>
        </header>
        <main className="content">
          <TimezoneContext.Provider value={timezone}>
            <Outlet />
          </TimezoneContext.Provider>
        </main>
        <footer className="text-center pb-6 text-xs text-slate-500">
          Gather · Display timezone: {timezone}
        </footer>
      </div>
    </div>
  );
}
export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Layout />}>
        <Route path="/events" element={<Events />} />
        <Route element={<Protected />}>
          <Route path="/events/create" element={<CreateEvent />} />
          <Route path="/events/my-events" element={<Events mine />} />
        </Route>
        <Route path="/events/:eventId" element={<EventDetail />} />
        <Route element={<Protected admin />}>
          <Route path="/admin/dashboard" element={<Dashboard />} />
          <Route path="/admin/events" element={<Events admin />} />
          <Route
            path="/admin/events/:eventId"
            element={<EventDetail admin />}
          />
          <Route path="/admin/categories" element={<Categories />} />
        </Route>
        <Route path="*" element={<Navigate to="/events" replace />} />
      </Route>
    </Routes>
  );
}
