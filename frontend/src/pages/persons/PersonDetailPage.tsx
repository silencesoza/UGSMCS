import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { getPerson, updatePerson, deactivatePerson } from "@/api/persons";
import { listByPerson } from "@/api/transactions";
import type { Person, Transaction } from "@/types/api";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useToast } from "@/components/Toast";
import { useAuth } from "@/auth/AuthContext";

export function PersonDetailPage() {
  const { id } = useParams<{ id: string }>();
  const toast = useToast();
  const { user } = useAuth();
  const [person, setPerson] = useState<Person | null>(null);
  const [history, setHistory] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    getPerson(Number(id))
      .then((p) => {
        setPerson(p);
        setFullName(p.fullName);
        setPhone(p.phone ?? "");
        return listByPerson(p.id, 0, 20);
      })
      .then((h) => { if (h) setHistory(h); })
      .catch((e) => toast.error(e?.message ?? "Failed to load person"))
      .finally(() => setLoading(false));
  }, [id, toast]);

  if (loading) {
    return (
      <div className="card" style={{ textAlign: "center", padding: 40, color: "var(--text-muted)" }}>
        Loading…
      </div>
    );
  }
  if (!person) {
    return (
      <div className="card">
        <div className="alert danger">Person not found.</div>
        <Link to="/persons" className="btn">Back to persons</Link>
      </div>
    );
  }

  const isAdmin = user?.role === "ADMINISTRATOR";

  async function saveEdit() {
    try {
      const updated = await updatePerson(person!.id, { fullName: fullName.trim(), phone: phone.trim() || null });
      setPerson(updated);
      setEditing(false);
      toast.success("Saved");
    } catch (e: any) {
      toast.error(e?.message ?? "Save failed");
    }
  }

  async function confirmDeactivateAction() {
    try {
      const updated = await deactivatePerson(person!.id);
      setPerson(updated);
      toast.success("Person deactivated");
    } catch (e: any) {
      toast.error(e?.message ?? "Deactivate failed");
    }
    setConfirmDeactivate(false);
  }

  return (
    <>
      <div className="page-header">
        <div>
          <div style={{ fontSize: 13, color: "var(--text-muted)", marginBottom: 4 }}>
            <Link to="/persons" style={{ color: "var(--text-muted)", textDecoration: "none" }}>
              Persons
            </Link>{" "}
            / {person.fullName}
          </div>
          <h1>{person.fullName}</h1>
          <div className="subtitle">
            {person.personType} · {person.identificationNumber ?? person.guestId ?? "—"}
          </div>
        </div>
        <Link to="/persons" className="btn">Back to persons</Link>
      </div>

      {/* Status strip */}
      <div className="card" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12, marginBottom: 16 }}>
        <span className="badge neutral">{person.personType}</span>
        <span className={`badge ${person.active ? "success" : "neutral"}`}>
          {person.active ? "Active" : "Inactive"}
        </span>
        {person.hasPhoto && <span className="badge success">Photo on file</span>}
      </div>

      {/* Details + edit */}
      <div className="card">
        <h2 style={{ fontSize: 15, fontWeight: 700, margin: "0 0 16px" }}>Details</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
          <div>
            <div className="form-label">Full name</div>
            <div>{person.fullName}</div>
          </div>
          <div>
            <div className="form-label">Identification</div>
            <div>{person.identificationNumber ?? person.guestId ?? "—"}</div>
          </div>
          <div>
            <div className="form-label">Phone</div>
            <div>{person.phone ?? "—"}</div>
          </div>
          <div>
            <div className="form-label">Status</div>
            <div>
              <span className={`badge ${person.active ? "success" : "neutral"}`}>
                {person.active ? "Active" : "Inactive"}
              </span>
            </div>
          </div>
        </div>

        {editing ? (
          <div style={{ marginTop: 20, maxWidth: 520 }}>
            <div className="form-field">
              <label className="form-label" htmlFor="editName">Full name *</label>
              <input
                id="editName"
                className="form-input"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
            <div className="form-field">
              <label className="form-label" htmlFor="editPhone">Phone</label>
              <input
                id="editPhone"
                className="form-input"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  setFullName(person.fullName);
                  setPhone(person.phone ?? "");
                }}
              >
                Cancel
              </button>
              <button type="button" className="primary" onClick={saveEdit}>Save</button>
            </div>
          </div>
        ) : (
          <div style={{ marginTop: 20, display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button type="button" onClick={() => setEditing(true)}>Edit name & phone</button>
            {isAdmin && person.active && (
              <button type="button" className="danger" onClick={() => setConfirmDeactivate(true)}>
                Deactivate
              </button>
            )}
          </div>
        )}
      </div>

      {/* Gate movements */}
      <div className="card">
        <h2 style={{ fontSize: 15, fontWeight: 700, margin: "0 0 16px" }}>Gate movements</h2>
        {history.length === 0 ? (
          <p style={{ color: "var(--text-muted)", margin: 0 }}>
            No gate movements for this person yet.
          </p>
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
                  <th>By</th>
                </tr>
              </thead>
              <tbody>
                {history.map((t) => (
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
                    <td>{t.blockReason ?? "—"}</td>
                    <td>{t.performedBy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmDeactivate}
        onClose={() => setConfirmDeactivate(false)}
        onConfirm={confirmDeactivateAction}
        title="Deactivate person"
        message="This person will remain in the system but will no longer be usable for gate transactions."
        confirmLabel="Deactivate"
        danger
      />
    </>
  );
}

export default PersonDetailPage;