import { useEffect, useState } from "react";
import { listRules, setRule } from "@/api/rules";
import type { AuthorizationRule } from "@/types/api";
import { useToast } from "@/components/Toast";

export function AuthorizationAdminPage() {
  const [rows, setRows] = useState<AuthorizationRule[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const toast = useToast();

  async function load() {
    setLoading(true);
    try {
      setRows(await listRules());
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to load rules");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);

  async function toggle(rule: AuthorizationRule) {
    setBusyId(rule.categoryId);
    try {
      const updated = await setRule(rule.categoryId, {
        authorizationRequired: !rule.authorizationRequired,
      });
      setRows((prev) =>
        prev.map((r) => (r.categoryId === updated.categoryId ? updated : r))
      );
      toast.success(
        `Authorization ${updated.authorizationRequired ? "required" : "not required"} for ${rule.categoryName}`
      );
    } catch (e: any) {
      toast.error(e?.message ?? "Update failed");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Authorization Rules</h1>
          <div className="subtitle">
            Per-category requirement for a verified paper authorization before exit
          </div>
        </div>
      </div>

      <div className="card">
        <div className="alert warning" style={{ marginBottom: 16 }}>
          Toggle whether a material category requires a verified paper authorization before it can
          be taken out of the university (FR-3.9.*).
        </div>

        {loading ? (
          <p style={{ color: "var(--text-muted)" }}>Loading…</p>
        ) : rows.length === 0 ? (
          <div style={{ textAlign: "center", padding: "32px 0", color: "var(--text-muted)" }}>
            <p style={{ margin: 0 }}>No categories</p>
            <p style={{ margin: "8px 0 0", fontSize: 13 }}>
              Create a material category first to configure authorization rules.
            </p>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Authorization required?</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.categoryId}>
                    <td style={{ fontWeight: 600 }}>{r.categoryName}</td>
                    <td>
                      <span
                        className={`badge ${r.authorizationRequired ? "success" : "neutral"}`}
                      >
                        {r.authorizationRequired ? "REQUIRED" : "NOT REQUIRED"}
                      </span>
                    </td>
                    <td>
                      <button
                        className={r.authorizationRequired ? "danger" : "primary"}
                        disabled={busyId === r.categoryId}
                        onClick={() => toggle(r)}
                      >
                        {busyId === r.categoryId
                          ? "Updating…"
                          : r.authorizationRequired
                          ? "Remove requirement"
                          : "Require authorization"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}

export default AuthorizationAdminPage;