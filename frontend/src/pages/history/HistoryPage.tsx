import { useEffect, useState } from "react";
import { listTransactions } from "@/api/transactions";
import type { Transaction } from "@/types/api";

export function HistoryPage() {
  const [rows, setRows] = useState<Transaction[]>([]);
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const data = await listTransactions();
      setRows(Array.isArray(data) ? data : data.content);
    } catch (err: any) {
      setError(err?.message ?? "Failed to load transactions");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  const filtered = rows.filter((t) => {
    if (!filter.trim()) return true;
    const hay = [
      t.material,
      t.person,
      t.entity,
      t.performedBy,
      t.blockReason,
      t.type,
      t.status,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return hay.includes(filter.trim().toLowerCase());
  });

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Transaction history</h1>
          <div className="subtitle">All entry and exit transactions, including blocked attempts</div>
        </div>
        <button onClick={load} disabled={loading}>
          {loading ? "Refreshing…" : "Refresh"}
        </button>
      </div>

      <div className="card">
        <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
          <input
            className="form-input"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter by material, person, entity, officer, reason…"
            style={{ flex: 1, minWidth: 260 }}
          />
        </div>

        {error && <div className="alert danger">{error}</div>}

        {loading ? (
          <p style={{ color: "var(--text-muted)" }}>Loading…</p>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: "center", padding: "32px 0", color: "var(--text-muted)" }}>
            <p style={{ margin: 0 }}>No transactions found.</p>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Material</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Reason</th>
                  <th>Person / entity</th>
                  <th>By</th>
                  <th>Source</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((t) => (
                  <tr key={t.id}>
                    <td style={{ whiteSpace: "nowrap" }}>
                      {new Date(t.transactionTime).toLocaleString()}
                    </td>
                    <td>{t.material ?? `#${t.materialId ?? "?"}`}</td>
                    <td>
                      <span className={`badge ${t.type === "ENTRY" ? "success" : "warning"}`}>
                        {t.type}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          t.status === "SUCCESS"
                            ? "success"
                            : t.status === "BLOCKED"
                            ? "danger"
                            : "neutral"
                        }`}
                      >
                        {t.status}
                      </span>
                    </td>
                    <td>
                      {t.blockReason ? (
                        <span className="badge danger">{t.blockReason}</span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td>{t.person ?? t.entity ?? "—"}</td>
                    <td>{t.performedBy}</td>
                    <td>
                      <span className="badge neutral">{t.source}</span>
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

export default HistoryPage;