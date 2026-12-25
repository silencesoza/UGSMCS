import { useEffect, useState } from "react";
import { listEntities, createEntity } from "@/api/entities";
import type { ResponsibleEntity } from "@/types/api";
import { useToast } from "@/components/Toast";

export function EntitiesAdminPage() {
  const [rows, setRows] = useState<ResponsibleEntity[]>([]);
  const [loading, setLoading] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  async function load() {
    setLoading(true);
    try {
      setRows(await listEntities());
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to load entities");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);

  async function submit() {
    setBusy(true);
    try {
      await createEntity({ name: name.trim(), description: description.trim() || null });
      toast.success("Entity created");
      setCreateOpen(false);
      setName("");
      setDescription("");
      await load();
    } catch (e: any) {
      toast.error(e?.message ?? "Create failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Responsible Entities</h1>
          <div className="subtitle">
            Departments, offices, and other organizations that own university materials
          </div>
        </div>
        <button className="primary" onClick={() => setCreateOpen(true)}>
          + New entity
        </button>
      </div>

      <div className="card">
        {loading ? (
          <p style={{ color: "var(--text-muted)" }}>Loading…</p>
        ) : rows.length === 0 ? (
          <div style={{ textAlign: "center", padding: "32px 0", color: "var(--text-muted)" }}>
            <p style={{ margin: 0 }}>No entities</p>
            <p style={{ margin: "8px 0 0", fontSize: 13 }}>
              Add departments or other entities that own university material.
            </p>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Description</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((e) => (
                  <tr key={e.id}>
                    <td style={{ fontWeight: 600 }}>{e.name}</td>
                    <td>{e.description ?? "—"}</td>
                    <td>
                      <span className={`badge ${e.active ? "success" : "neutral"}`}>
                        {e.active ? "Active" : "Inactive"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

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
          onClick={(e) => {
            if (e.target === e.currentTarget) setCreateOpen(false);
          }}
        >
          <div
            className="card"
            style={{ maxWidth: 520, width: "100%", boxShadow: "var(--shadow-lg)" }}
          >
            <h2 style={{ fontSize: 17, fontWeight: 700, marginTop: 0 }}>
              New responsible entity
            </h2>

            <div className="form-field">
              <label className="form-label" htmlFor="entName">Name *</label>
              <input
                id="entName"
                className="form-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
                placeholder="e.g. Department of Software Engineering"
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="entDesc">Description</label>
              <input
                id="entDesc"
                className="form-input"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional description"
              />
            </div>

            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 20 }}>
              <button onClick={() => setCreateOpen(false)}>Cancel</button>
              <button
                className="primary"
                disabled={!name.trim() || busy}
                onClick={submit}
              >
                {busy ? "Creating…" : "Create"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default EntitiesAdminPage;