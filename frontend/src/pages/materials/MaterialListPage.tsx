import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { searchMaterials } from "@/api/materials";
import type { Material, ApprovalStatus } from "@/types/api";

export function MaterialListPage() {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [q, setQ] = useState("");
  const [approvalStatus, setApprovalStatus] = useState<ApprovalStatus | "">("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const data = await searchMaterials(q || undefined, approvalStatus || undefined);
      setMaterials(data);
    } catch (err: any) {
      setError(err?.message ?? "Failed to load materials");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    load();
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Materials</h1>
          <div className="subtitle">Registered materials and their current status</div>
        </div>
        <Link to="/materials/new" className="btn primary">+ Register material</Link>
      </div>

      <div className="card">
        <form onSubmit={onSearch} style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
          <input
            className="form-input"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by brand, model, serial, asset tag"
            style={{ maxWidth: 360, flex: 1, minWidth: 220 }}
          />
          <select
            className="form-select"
            value={approvalStatus}
            onChange={(e) => setApprovalStatus(e.target.value as ApprovalStatus | "")}
            style={{ maxWidth: 180 }}
          >
            <option value="">All approvals</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
          </select>
          <button type="submit" className="primary">Search</button>
        </form>

        {error && <div className="alert danger">{error}</div>}

        {loading ? (
          <p style={{ color: "var(--text-muted)" }}>Loading…</p>
        ) : materials.length === 0 ? (
          <div style={{ textAlign: "center", padding: "32px 0", color: "var(--text-muted)" }}>
            <p style={{ margin: 0 }}>No materials found.</p>
            <p style={{ margin: "8px 0 0", fontSize: 13 }}>
              Use <strong>+ Register material</strong> to add a laptop, desktop, or projector.
            </p>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Brand / model</th>
                  <th>Identifier</th>
                  <th>Category</th>
                  <th>Owner</th>
                  <th>Status</th>
                  <th>Approval</th>
                </tr>
              </thead>
              <tbody>
                {materials.map((m) => (
                  <tr key={m.id}>
                    <td>
                      <Link to={`/materials/${m.id}`} style={{ fontWeight: 600, color: "var(--primary)" }}>
                        {m.brand} {m.model}
                      </Link>
                    </td>
                    <td>{m.serialNumber ?? m.assetTag ?? "—"}</td>
                    <td>{m.categoryName}</td>
                    <td>
                      {m.personName ?? m.entityName ?? "—"}
                      <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                        {m.ownershipType.replace("_", " ").toLowerCase()}
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${m.currentStatus === "INSIDE" ? "success" : "warning"}`}>
                        {m.currentStatus}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          m.approvalStatus === "APPROVED"
                            ? "success"
                            : m.approvalStatus === "PENDING"
                            ? "warning"
                            : "danger"
                        }`}
                      >
                        {m.approvalStatus}
                      </span>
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

export default MaterialListPage;