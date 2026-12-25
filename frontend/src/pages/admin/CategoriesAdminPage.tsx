import { useEffect, useState } from "react";
import { listCategories, createCategory, updateCategory } from "@/api/categories";
import type { Category } from "@/types/api";
import { useToast } from "@/components/Toast";

export function CategoriesAdminPage() {
  const [rows, setRows] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [active, setActive] = useState(true);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  async function load() {
    setLoading(true);
    try {
      setRows(await listCategories());
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to load categories");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);

  function openCreate() {
    setEditing(null);
    setName("");
    setDescription("");
    setActive(true);
    setCreateOpen(true);
  }

  function openEdit(c: Category) {
    setEditing(c);
    setName(c.name);
    setDescription(c.description ?? "");
    setActive(c.active);
    setCreateOpen(true);
  }

  async function submit() {
    setBusy(true);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim() || null,
        active,
      };
      if (editing) await updateCategory(editing.id, payload);
      else await createCategory(payload);
      toast.success(editing ? "Updated" : "Created");
      setCreateOpen(false);
      await load();
    } catch (e: any) {
      toast.error(e?.message ?? "Save failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Material Categories</h1>
          <div className="subtitle">
            Used to classify materials and configure authorization rules
          </div>
        </div>
        <button className="primary" onClick={openCreate}>
          + New category
        </button>
      </div>

      <div className="card">
        {loading ? (
          <p style={{ color: "var(--text-muted)" }}>Loading…</p>
        ) : rows.length === 0 ? (
          <div style={{ textAlign: "center", padding: "32px 0", color: "var(--text-muted)" }}>
            <p style={{ margin: 0 }}>No categories</p>
            <p style={{ margin: "8px 0 0", fontSize: 13 }}>
              Create a category to classify materials (laptops, projectors, lab equipment).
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
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.id}>
                    <td style={{ fontWeight: 600 }}>{c.name}</td>
                    <td>{c.description ?? "—"}</td>
                    <td>
                      <span className={`badge ${c.active ? "success" : "neutral"}`}>
                        {c.active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td>
                      <button onClick={() => openEdit(c)}>Edit</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal */}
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
              {editing ? "Edit category" : "New category"}
            </h2>

            <div className="form-field">
              <label className="form-label" htmlFor="catName">Name *</label>
              <input
                id="catName"
                className="form-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
                placeholder="e.g. Laptops"
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="catDesc">Description</label>
              <input
                id="catDesc"
                className="form-input"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional description"
              />
            </div>

            <div className="form-field">
              <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                />
                <span>Active</span>
              </label>
            </div>

            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 20 }}>
              <button onClick={() => setCreateOpen(false)}>Cancel</button>
              <button
                className="primary"
                disabled={!name.trim() || busy}
                onClick={submit}
              >
                {busy ? "Saving…" : editing ? "Save" : "Create"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default CategoriesAdminPage;