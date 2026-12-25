import { useEffect, useState } from "react";
import { listUsers, createUser, setUserStatus, resetUserPassword } from "@/api/users";
import type { User, AccountStatus } from "@/types/api";
import { useToast } from "@/components/Toast";

export function UsersAdminPage() {
  const [rows, setRows] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmAction, setConfirmAction] = useState<{ user: User; next: AccountStatus } | null>(null);
  const [resetFor, setResetFor] = useState<User | null>(null);
  const [newPw, setNewPw] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const toast = useToast();

  async function load() {
    setLoading(true);
    try {
      setRows(await listUsers());
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to load users");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);

  function validateCreate() {
    const e: Record<string, string> = {};
    if (!username.trim()) e.username = "Username is required";
    if (!fullName.trim()) e.fullName = "Full name is required";
    if (password.length < 8) e.password = "Password must be at least 8 characters";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function onCreate() {
    if (!validateCreate()) return;
    setBusy(true);
    try {
      await createUser({
        username: username.trim(),
        fullName: fullName.trim(),
        password,
      });
      toast.success("Officer created");
      setCreateOpen(false);
      setUsername("");
      setFullName("");
      setPassword("");
      setErrors({});
      await load();
    } catch (e: any) {
      toast.error(e?.message ?? "Create failed");
    } finally {
      setBusy(false);
    }
  }

  async function confirmToggle() {
    if (!confirmAction) return;
    const { user, next } = confirmAction;
    try {
      await setUserStatus(user.id, { status: next });
      toast.success(`Account ${next === "ACTIVE" ? "enabled" : "disabled"}`);
      setConfirmAction(null);
      await load();
    } catch (e: any) {
      toast.error(e?.message ?? "Status change failed");
    }
  }

  async function doReset() {
    if (!resetFor) return;
    if (newPw.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }
    try {
      await resetUserPassword(resetFor.id, { newPassword: newPw });
      toast.success("Password reset · user must change at next login");
      setResetFor(null);
      setNewPw("");
    } catch (e: any) {
      toast.error(e?.message ?? "Reset failed");
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Security Officers</h1>
          <div className="subtitle">Manage accounts for gate officers</div>
        </div>
        <button className="primary" onClick={() => setCreateOpen(true)}>
          + New officer
        </button>
      </div>

      <div className="card">
        {loading ? (
          <p style={{ color: "var(--text-muted)" }}>Loading…</p>
        ) : rows.length === 0 ? (
          <div style={{ textAlign: "center", padding: "32px 0", color: "var(--text-muted)" }}>
            <p style={{ margin: 0 }}>No users</p>
            <p style={{ margin: "8px 0 0", fontSize: 13 }}>
              Create the first Security Officer account.
            </p>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Username</th>
                  <th>Full name</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Must change password</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((u) => (
                  <tr key={u.id}>
                    <td style={{ fontWeight: 600 }}>{u.username}</td>
                    <td>{u.fullName}</td>
                    <td>
                      <span className={`badge ${u.role === "ADMINISTRATOR" ? "success" : "neutral"}`}>
                        {u.role}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${u.accountStatus === "ACTIVE" ? "success" : "danger"}`}>
                        {u.accountStatus}
                      </span>
                    </td>
                    <td>{u.mustChangePassword ? "Yes" : "No"}</td>
                    <td>
                      {u.role !== "ADMINISTRATOR" && (
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                          {u.accountStatus === "ACTIVE" ? (
                            <button
                              className="danger"
                              onClick={() => setConfirmAction({ user: u, next: "DISABLED" })}
                            >
                              Disable
                            </button>
                          ) : (
                            <button
                              className="primary"
                              onClick={() => setConfirmAction({ user: u, next: "ACTIVE" })}
                            >
                              Enable
                            </button>
                          )}
                          <button onClick={() => { setResetFor(u); setNewPw(""); }}>
                            Reset password
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create modal */}
      {createOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
            zIndex: 1000,
          }}
          onClick={(e) => { if (e.target === e.currentTarget) setCreateOpen(false); }}
        >
          <div className="card" style={{ maxWidth: 520, width: "100%", boxShadow: "var(--shadow-lg)" }}>
            <h2 style={{ fontSize: 17, fontWeight: 700, marginTop: 0 }}>Create Security Officer</h2>

            <div className="form-field">
              <label className="form-label" htmlFor="uName">Username *</label>
              <input
                id="uName"
                className={`form-input ${errors.username ? "error" : ""}`}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoFocus
                placeholder="e.g. officer2"
              />
              {errors.username && <span className="form-error">{errors.username}</span>}
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="uFull">Full name *</label>
              <input
                id="uFull"
                className={`form-input ${errors.fullName ? "error" : ""}`}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Gate Officer Two"
              />
              {errors.fullName && <span className="form-error">{errors.fullName}</span>}
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="uPass">Initial password *</label>
              <input
                id="uPass"
                type="password"
                className={`form-input ${errors.password ? "error" : ""}`}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
              />
              {errors.password && <span className="form-error">{errors.password}</span>}
            </div>

            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 20 }}>
              <button onClick={() => { setCreateOpen(false); setErrors({}); }}>
                Cancel
              </button>
              <button
                className="primary"
                disabled={!username.trim() || !fullName.trim() || password.length < 8 || busy}
                onClick={onCreate}
              >
                {busy ? "Creating…" : "Create"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm disable/enable */}
      {confirmAction && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
            zIndex: 1000,
          }}
        >
          <div className="card" style={{ maxWidth: 420, width: "100%", boxShadow: "var(--shadow-lg)" }}>
            <h2 style={{ fontSize: 17, fontWeight: 700, marginTop: 0 }}>
              {confirmAction.next === "DISABLED" ? "Disable account?" : "Enable account?"}
            </h2>
            <p style={{ color: "var(--text-muted)" }}>
              {confirmAction.next === "DISABLED"
                ? `Disable ${confirmAction.user.username}? They will no longer be able to log in.`
                : `Re-enable ${confirmAction.user.username}? They will be able to log in again.`}
            </p>
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 20 }}>
              <button onClick={() => setConfirmAction(null)}>Cancel</button>
              <button
                className={confirmAction.next === "DISABLED" ? "danger" : "primary"}
                onClick={confirmToggle}
              >
                {confirmAction.next === "DISABLED" ? "Disable" : "Enable"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset password modal */}
      {resetFor && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
            zIndex: 1000,
          }}
        >
          <div className="card" style={{ maxWidth: 460, width: "100%", boxShadow: "var(--shadow-lg)" }}>
            <h2 style={{ fontSize: 17, fontWeight: 700, marginTop: 0 }}>
              Reset password · {resetFor.username}
            </h2>
            <div className="form-field">
              <label className="form-label" htmlFor="newPw">New password *</label>
              <input
                id="newPw"
                type="password"
                className="form-input"
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
                autoFocus
                placeholder="Minimum 8 characters"
              />
              <span className="form-hint">
                The user must change this password at next login.
              </span>
            </div>
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 20 }}>
              <button onClick={() => { setResetFor(null); setNewPw(""); }}>Cancel</button>
              <button
                className="primary"
                disabled={newPw.length < 8}
                onClick={doReset}
              >
                Reset password
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default UsersAdminPage;