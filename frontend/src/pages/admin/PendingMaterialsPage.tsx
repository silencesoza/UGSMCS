import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { searchMaterials, approveMaterial, rejectMaterial } from "@/api/materials";
import type { Material } from "@/types/api";
import { useToast } from "@/components/Toast";

export function PendingMaterialsPage() {
  const [rows, setRows] = useState<Material[]>([]);
  const [loading, setLoading] = useState(false);
  const [confirmReject, setConfirmReject] = useState<Material | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const toast = useToast();

  async function load() {
    setLoading(true);
    try {
      setRows(await searchMaterials(undefined, "PENDING"));
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to load pending materials");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);

  async function doApprove(m: Material) {
    setBusyId(m.id);
    try {
      await approveMaterial(m.id);
      toast.success(`Approved ${m.brand} ${m.model}`);
      await load();
    } catch (e: any) {
      toast.error(e?.message ?? "Approve failed");
    } finally {
      setBusyId(null);
    }
  }

  async function doReject(m: Material) {
    setBusyId(m.id);
    try {
      await rejectMaterial(m.id);
      toast.success(`Rejected ${m.brand} ${m.model}`);
      setConfirmReject(null);
      await load();
    } catch (e: any) {
      toast.error(e?.message ?? "Reject failed");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Pending Material Approvals</h1>
          <div className="subtitle">
            University-owned records and records without serial/asset tag require approval
          </div>
        </div>
        <button onClick={load} disabled={loading}>
          {loading ? "Refreshing…" : "Refresh"}
        </button>
      </div>

      <div className="card">
        <div className="alert warning" style={{ marginBottom: 16 }}>
          Records in this queue cannot be used at the gate until approved by an Administrator
          (FR-3.4.23).
        </div>

        {loading ? (
          <p style={{ color: "var(--text-muted)" }}>Loading…</p>
        ) : rows.length === 0 ? (
          <div style={{ textAlign: "center", padding: "32px 0", color: "var(--text-muted)" }}>
            <p style={{ margin: 0 }}>Nothing pending</p>
            <p style={{ margin: "8px 0 0", fontSize: 13 }}>
              No material records are waiting for approval.
            </p>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Material</th>
                  <th>Serial / asset</th>
                  <th>Owner</th>
                  <th>Ownership</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((m) => (
                  <tr key={m.id}>
                    <td>
                      <Link
                        to={`/materials/${m.id}`}
                        style={{ fontWeight: 600, color: "var(--primary)" }}
                      >
                        {m.brand} {m.model}
                      </Link>
                    </td>
                    <td>
                      {m.serialNumber ?? m.assetTag ?? m.alternativeDescription ?? "—"}
                    </td>
                    <td>{m.personName ?? m.entityName ?? "—"}</td>
                    <td>{m.ownershipType.replace("_", " ").toLowerCase()}</td>
                    <td>
                      <span className="badge warning">{m.approvalStatus}</span>
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button
                          className="primary"
                          disabled={busyId === m.id}
                          onClick={() => doApprove(m)}
                        >
                          {busyId === m.id ? "…" : "Approve"}
                        </button>
                        <button
                          className="danger"
                          disabled={busyId === m.id}
                          onClick={() => setConfirmReject(m)}
                        >
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Simple confirm modal */}
      {confirmReject && (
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
          <div
            className="card"
            style={{ maxWidth: 420, width: "100%", boxShadow: "var(--shadow-lg)" }}
          >
            <h2 style={{ fontSize: 17, fontWeight: 700, marginTop: 0 }}>
              Reject material?
            </h2>
            <p style={{ color: "var(--text-muted)" }}>
              Reject <strong>{confirmReject.brand} {confirmReject.model}</strong>? The record
              will be marked REJECTED and cannot be used at the gate.
            </p>
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 20 }}>
              <button onClick={() => setConfirmReject(null)}>Cancel</button>
              <button
                className="danger"
                disabled={busyId === confirmReject.id}
                onClick={() => doReject(confirmReject)}
              >
                {busyId === confirmReject.id ? "Rejecting…" : "Reject"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default PendingMaterialsPage;