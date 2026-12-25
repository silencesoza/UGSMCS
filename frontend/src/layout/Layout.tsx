import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "@/auth/AuthContext";

export function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">UGSMCS</div>
        <nav>
          <NavLink to="/dashboard" className={({ isActive }) => isActive ? "active" : ""}>
            Dashboard
          </NavLink>
          <div style={{ padding: "12px 20px", fontSize: 11, color: "#64748b", textTransform: "uppercase", letterSpacing: 0.5 }}>
            Gate Operations
          </div>
          <NavLink to="/persons" className={({ isActive }) => isActive ? "active" : ""}>Persons</NavLink>
          <NavLink to="/materials" className={({ isActive }) => isActive ? "active" : ""}>Materials</NavLink>
          <NavLink to="/gate" className={({ isActive }) => isActive ? "active" : ""}>Gate entry / exit</NavLink>
          <NavLink to="/history" className={({ isActive }) => isActive ? "active" : ""}>History</NavLink>
          {user?.role === "ADMINISTRATOR" && (
            <>
              <div style={{ padding: "12px 20px", fontSize: 11, color: "#64748b", textTransform: "uppercase", letterSpacing: 0.5 }}>
                Administration
              </div>
              <NavLink to="/admin/users" className={({ isActive }) => isActive ? "active" : ""}>Security Officers</NavLink>
              <NavLink to="/admin/categories" className={({ isActive }) => isActive ? "active" : ""}>Categories</NavLink>
              <NavLink to="/admin/authorization" className={({ isActive }) => isActive ? "active" : ""}>Authorization Rules</NavLink>
              <NavLink to="/admin/pending" className={({ isActive }) => isActive ? "active" : ""}>Pending Approvals</NavLink>
              <NavLink to="/admin/audit" className={({ isActive }) => isActive ? "active" : ""}>Audit Log</NavLink>
            </>
          )}
        </nav>
      </aside>

      <div className="main">
        <header className="topbar">
          <span style={{ fontSize: 14, color: "#64748b" }}>
            {user?.role === "ADMINISTRATOR" ? "Administrator" : "Security Officer"}
          </span>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ fontSize: 14, fontWeight: 600 }}>{user?.username}</span>
            <button onClick={logout}>Log out</button>
          </div>
        </header>
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default Layout;
