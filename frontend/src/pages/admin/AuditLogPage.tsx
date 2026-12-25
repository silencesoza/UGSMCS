import { useEffect, useState } from "react";
import { listAuditLogs } from "@/api/audit";
import type { AuditLogEntry } from "@/types/api";
import { useToast } from "@/components/Toast";

export function AuditLogPage() {
  const [rows, setRows] = useState<AuditLogEntry[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  async function load(p = 0) {
    setLoading(true);
    try {
      const res = await listAuditLogs(p, 50);
      setRows(res.content);
      setPage(res.number);
      setTotalPages(res.totalPages);
      setTotalElements(res.totalElements);
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to load audit log");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(0); /* eslint-disable-next-line */ }, []);

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Audit Log</h1>
          <div className="subtitle">Important changes and administrative actions</div>
        </div>
        <button onClick={() => load(page)} disabled={loading}>
          {loading ? "Refreshing…" : "Refresh"}
        </button>
      </div>

      <div className="card">
        {loading ? (
          <p style={{ color: "var(--text-muted)" }}>Loading…</p>
        ) : rows.length === 0 ? (
          <div style={{ textAlign: "center", padding: "32px 0", color: "var(--text-muted)" }}>
            <p style={{ margin: 0 }}>No audit entries</p>
            <p style={{ margin: "8px 0 0", fontSize: 13 }}>
              Important changes to users, persons, materials, and rules are recorded here.
            </p>
          </div>
        ) : (
          <>
            <div style={{ overflowX: "auto" }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>When</th>
                    <th>User</th>
                    <th>Action</th>
                    <th>Record</th>
                    <th>Change</th>
                    <th>Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((a) => (
                    <tr key={a.id}>
                      <td style={{ whiteSpace: "nowrap" }}>
                        {new Date(a.actionDate).toLocaleString()}
                      </td>
                      <td>
                        <strong>{a.username}</strong>
                      </td>
                      <td>
                        <span className="badge neutral">{a.actionType}</span>
                      </td>
                      <td>
                        {a.affectedRecord} #{a.recordId ?? "—"}
                      </td>
                      <td>
                        {a.oldValue || a.newValue
                          ? `${a.oldValue ?? "—"} → ${a.newValue ?? "—"}`
                          : "—"}
                      </td>
                      <td>{a.description ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 16, flexWrap: "wrap", gap: 8 }}>
                <span style={{ fontSize: 13, color: "var(--text-muted)" }}>
                  Page {page + 1} of {totalPages} · {totalElements} entries
                </span>
                <div style={{ display: "flex", gap: 8 }}>
                  <button disabled={page === 0 || loading} onClick={() => load(page - 1)}>
                    Previous
                  </button>
                  <button disabled={page >= totalPages - 1 || loading} onClick={() => load(page + 1)}>
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}

export default AuditLogPage;