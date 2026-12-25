import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { getMaterial, approveMaterial, rejectMaterial, deactivateMaterial } from "@/api/materials";
import { listTransactions } from "@/api/transactions";
import type { Material, Transaction } from "@/types/api";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useToast } from "@/components/Toast";
import { useAuth } from "@/auth/AuthContext";

export function MaterialDetailPage() {
  const { id } = useParams<{ id: string }>();
  const toast = useToast();
  const { user } = useAuth();
  const [material, setMaterial] = useState<Material | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmReject, setConfirmReject] = useState(false);
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);

  async function load() {
    if (!id) return;
    setLoading(true);
    try {
      const m = await getMaterial(Number(id));
      setMaterial(m);
      const tx = await listTransactions(Number(id), 0, 50);
      setTransactions(Array.isArray(tx) ? tx : tx.content ?? []);
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to load material");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [id]);

  if (loading) {
    return (
      <div className="card" style={{ textAlign: "center", padding: 40, color: "var(--text-muted)" }}>
        Loading…
      </div>
    );
  }
  if (!material) {
    return (
      <div className="card">
        <div className="alert danger">Material not found.</div>
        <Link to="/materials" className="btn">Back to materials</Link>
      </div>
    );
  }

  const isAdmin = user?.role === "ADMINISTRATOR";

  async function doApprove() {
    try { setMaterial(await approveMaterial(material!.id)); toast.success("Approved"); }
    catch (e: any) { toast.error(e?.message ?? "Approve failed"); }
  }
  async function doReject() {
    try { setMaterial(await rejectMaterial(material!.id)); toast.success("Rejected"); setConfirmReject(false); }
    catch (e: any) { toast.error(e?.message ?? "Reject failed"); }
  }
  async function doDeactivate() {
    try { setMaterial(await deactivateMaterial(material!.id)); toast.success("Deactivated"); setConfirmDeactivate(false); }
    catch (e: any) { toast.error(e?.message ?? "Deactivate failed"); }
  }

  const statusClass = (v: string) =>
    v === "INSIDE" || v === "APPROVED" || v === "ACTIVE"
      ? "success"
      : v === "PENDING"
      ? "warning"
      : v === "OUTSIDE"
      ? "warning"
      : "danger";

  return (
    <>
      {/* Page header */}
      <div className="page-header">
        <div>
          <div style={{ fontSize: 13, color: "var(--text-muted)", marginBottom: 4 }}>
            <Link to="/materials" style={{ color: "var(--text-muted)", textDecoration: "none" }}>
              Materials
            </Link>{" "}
            / {material.brand} {material.model}
          </div>
          <h1>
            {material.brand} {material.model}
          </h1>
          <div className="subtitle">
            {material.categoryName} · {material.ownershipType.replace("_", " ").toLowerCase()}
          </div>
        </div>
        <Link to="/materials" className="btn">Back to materials</Link>
      </div>

      {/* Status strip */}
      <div
        className="card"
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: 12,
          marginBottom: 16,
        }}
      >
        <span className="badge neutral">Type: {material.equipmentType.replace("_", " ")}</span>
        <span className={`badge ${statusClass(material.currentStatus)}`}>
          Current: {material.currentStatus}
        </span>
        <span className={`badge ${statusClass(material.lifecycleStatus)}`}>
          Lifecycle: {material.lifecycleStatus}
        </span>
        <span className={`badge ${statusClass(material.approvalStatus)}`}>
          Approval: {material.approvalStatus}
        </span>
        <span className={`badge ${material.active ? "success" : "neutral"}`}>
          {material.active ? "Active" : "Inactive"}
        </span>
        <span style={{ marginLeft: "auto", fontSize: 13, color: "var(--text-muted)" }}>
          Available quantity: <strong>{material.availableQuantity}</strong>
        </span>
      </div>

      {/* Details */}
      <div className="card">
        <h2 style={{ fontSize: 15, fontWeight: 700, margin: "0 0 16px" }}>Details</h2>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 16,
          }}
        >
          <div>
            <div className="form-label">Serial number</div>
            <div>{material.serialNumber ?? "—"}</div>
          </div>
          <div>
            <div className="form-label">Asset tag</div>
            <div>{material.assetTag ?? "—"}</div>
          </div>
          <div>
            <div className="form-label">Owner</div>
            <div>{material.personName ?? material.entityName ?? "—"}</div>
          </div>
          <div>
            <div className="form-label">Ownership</div>
            <div>{material.ownershipType.replace("_", " ").toLowerCase()}</div>
          </div>
          <div>
            <div className="form-label">Quantity</div>
            <div>{material.quantity}</div>
          </div>
          <div>
            <div className="form-label">Description</div>
            <div>{material.description ?? "—"}</div>
          </div>
        </div>

        {isAdmin && (material.approvalStatus === "PENDING" || material.active) && (
          <div style={{ display: "flex", gap: 8, marginTop: 20, flexWrap: "wrap" }}>
            {material.approvalStatus === "PENDING" && (
              <>
                <button className="primary" onClick={doApprove}>Approve</button>
                <button className="danger" onClick={() => setConfirmReject(true)}>Reject</button>
              </>
            )}
            {material.active && (
              <button className="danger" onClick={() => setConfirmDeactivate(true)}>
                Deactivate
              </button>
            )}
          </div>
        )}
      </div>

      {/* Transaction history */}
      <div className="card">
        <h2 style={{ fontSize: 15, fontWeight: 700, margin: "0 0 16px" }}>Transaction history</h2>
        {transactions.length === 0 ? (
          <p style={{ color: "var(--text-muted)", margin: 0 }}>
            No transactions for this material yet.
          </p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Block reason</th>
                  <th>By</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((t) => (
                  <tr key={t.id}>
                    <td style={{ whiteSpace: "nowrap" }}>
                      {new Date(t.transactionTime).toLocaleString()}
                    </td>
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
                    <td>{t.performedBy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmReject}
        onClose={() => setConfirmReject(false)}
        onConfirm={doReject}
        title="Reject material"
        message="The material record will be marked REJECTED and cannot be used."
        confirmLabel="Reject"
        danger
      />
      <ConfirmDialog
        open={confirmDeactivate}
        onClose={() => setConfirmDeactivate(false)}
        onConfirm={doDeactivate}
        title="Deactivate material"
        message="The material record will be deactivated and blocked from movement."
        confirmLabel="Deactivate"
        danger
      />
    </>
  );
}

export default MaterialDetailPage;