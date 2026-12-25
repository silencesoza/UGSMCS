import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { searchPersons } from "@/api/persons";
import type { Person } from "@/types/api";

export function PersonListPage() {
  const [persons, setPersons] = useState<Person[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load(search?: string) {
    setLoading(true);
    setError(null);
    try {
      const data = await searchPersons(search || undefined);
      setPersons(data);
    } catch (err: any) {
      setError(err?.message ?? "Failed to load persons");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    load(q);
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Persons</h1>
          <div className="subtitle">Students, staff, and guests registered at the gate</div>
        </div>
        <Link to="/persons/new" className="btn primary">+ Register person</Link>
      </div>

      <div className="card">
        <form onSubmit={onSearch} style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
          <input
            className="form-input"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name or ID number..."
            style={{ maxWidth: 360, flex: 1, minWidth: 220 }}
          />
          <button type="submit" className="primary">Search</button>
        </form>

        {error && <div className="alert danger">{error}</div>}

        {loading ? (
          <p style={{ color: "var(--text-muted)" }}>Loading…</p>
        ) : persons.length === 0 ? (
          <div style={{ textAlign: "center", padding: "32px 0", color: "var(--text-muted)" }}>
            <p style={{ margin: 0 }}>No persons found.</p>
            <p style={{ margin: "8px 0 0", fontSize: 13 }}>
              Use <strong>+ Register person</strong> to add a student, staff member, or guest.
            </p>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Type</th>
                  <th>ID number</th>
                  <th>Phone</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {persons.map((p) => (
                  <tr key={p.id}>
                    <td style={{ fontWeight: 500 }}>{p.fullName}</td>
                    <td>
                      <span className="badge neutral">{p.personType}</span>
                    </td>
                    <td>{p.identificationNumber ?? "—"}</td>
                    <td>{p.phone ?? "—"}</td>
                    <td>
                      <span className={`badge ${p.active ? "success" : "neutral"}`}>
                        {p.active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td>
                      <Link to={`/persons/${p.id}`} className="btn">View</Link>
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

export default PersonListPage;