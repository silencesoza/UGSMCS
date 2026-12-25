import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/auth/AuthContext";
import { searchPersons } from "@/api/persons";
import { searchMaterials } from "@/api/materials";
import { listTransactions } from "@/api/transactions";
import type { Person, Material, Transaction } from "@/types/api";

export function Dashboard() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMINISTRATOR";

  const [personsCount, setPersonsCount] = useState<number | null>(null);
  const [materialsCount, setMaterialsCount] = useState<number | null>(null);
  const [txCount, setTxCount] = useState<number | null>(null);
  const [recentTx, setRecentTx] = useState<Transaction[]>([]);
  const [recentPersons, setRecentPersons] = useState<Person[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const [persons, materials, tx] = await Promise.all([
          searchPersons().catch(() => [] as Person[]),
          searchMaterials().catch(() => [] as Material[]),
          listTransactions().catch(() => [] as Transaction[]),
        ]);
        if (cancelled) return;
        const transactions = Array.isArray(tx) ? tx : tx.content;
        setPersonsCount(persons.length);
        setMaterialsCount(materials.length);
        setTxCount(Array.isArray(tx) ? tx.length : tx.totalElements);
        setRecentTx(transactions.slice(0, 5));
        setRecentPersons(persons.slice(-5).reverse());
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  if (!user) return null;

  const quickLinks = [
    { to: "/gate", title: "Gate entry / exit", desc: "Record a material moving in or out", primary: true },
    { to: "/persons", title: "Persons", desc: "Register, search and verify people" },
    { to: "/materials", title: "Materials", desc: "Register materials and manage lifecycle" },
    { to: "/history", title: "Transaction history", desc: "Review entry / exit records" },
  ];

  const adminLinks = [
    { to: "/admin/users", title: "Security Officers", desc: "Create and manage officer accounts" },
    { to: "/admin/authorization", title: "Authorization Rules", desc: "Per-category exit authorization" },
    { to: "/admin/pending-materials", title: "Pending Approvals", desc: "Review newly registered materials" },
    { to: "/admin/audit-logs", title: "Audit Log", desc: "System activity and changes" },
  ];

  const stat = (label: string, value: number | null) => (
    <div
      className="card"
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 4,
        padding: 18,
        minWidth: 140,
      }}
    >
      <div style={{ fontSize: 12, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: 0.5 }}>
        {label}
      </div>
      <div style={{ fontSize: 28, fontWeight: 700 }}>
        {loading ? "…" : value ?? 0}
      </div>
    </div>
  );

  return (
    <div>
      {/* Hero */}
      <div
        className="card"
        style={{
          background: "linear-gradient(135deg, #1d4ed8 0%, #1e3a8a 100%)",
          color: "#fff",
          border: "none",
          marginBottom: 20,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 16,
        }}
      >
        <div>
          <div style={{ fontSize: 13, opacity: 0.85, letterSpacing: 0.4, textTransform: "uppercase" }}>
            Debre Berhan University · Gate Control
          </div>
          <h1 style={{ margin: "6px 0 0", fontSize: 26, fontWeight: 700 }}>
            Welcome back, {user.username}
          </h1>
          <p style={{ margin: "6px 0 0", opacity: 0.85, fontSize: 14 }}>
            Signed in as <strong>{user.role.replace("_", " ")}</strong>
          </p>
        </div>
        <div
          style={{
            background: "rgba(255,255,255,0.15)",
            borderRadius: 10,
            padding: "12px 18px",
            textAlign: "right",
            minWidth: 160,
          }}
        >
          <div style={{ fontSize: 11, opacity: 0.8, textTransform: "uppercase", letterSpacing: 0.5 }}>
            Role
          </div>
          <div style={{ fontSize: 18, fontWeight: 700 }}>
            {isAdmin ? "Administrator" : "Security Officer"}
          </div>
        </div>
      </div>

      {/* Stats */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))",
          gap: 14,
          marginBottom: 24,
        }}
      >
        {stat("Persons", personsCount)}
        {stat("Materials", materialsCount)}
        {stat("Transactions", txCount)}
        {stat("Role", isAdmin ? 1 : 0)}
      </div>

      {/* Quick actions */}
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700, margin: "0 0 12px" }}>Quick actions</h2>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
            gap: 14,
          }}
        >
          {quickLinks.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="card"
              style={{
                textDecoration: "none",
                color: "var(--text)",
                display: "flex",
                flexDirection: "column",
                gap: 4,
                padding: 18,
                borderLeft: l.primary ? "4px solid var(--primary)" : "4px solid transparent",
                transition: "transform 0.15s ease, box-shadow 0.15s ease",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.transform = "translateY(-2px)")}
              onMouseLeave={(e) => (e.currentTarget.style.transform = "translateY(0)")}
            >
              <div style={{ fontSize: 15, fontWeight: 600 }}>{l.title}</div>
              <div style={{ fontSize: 13, color: "var(--text-muted)" }}>{l.desc}</div>
            </Link>
          ))}
        </div>
      </div>

      {/* Admin section */}
      {isAdmin && (
        <div style={{ marginBottom: 24 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, margin: "0 0 12px" }}>Administration</h2>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
              gap: 14,
            }}
          >
            {adminLinks.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                className="card"
                style={{
                  textDecoration: "none",
                  color: "var(--text)",
                  display: "flex",
                  flexDirection: "column",
                  gap: 4,
                  padding: 18,
                  borderLeft: "4px solid transparent",
                  transition: "transform 0.15s ease, box-shadow 0.15s ease",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.transform = "translateY(-2px)")}
                onMouseLeave={(e) => (e.currentTarget.style.transform = "translateY(0)")}
              >
                <div style={{ fontSize: 15, fontWeight: 600 }}>{l.title}</div>
                <div style={{ fontSize: 13, color: "var(--text-muted)" }}>{l.desc}</div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Recent activity */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
          gap: 16,
          marginBottom: 24,
        }}
      >
        <div className="card">
          <h2 style={{ fontSize: 15, fontWeight: 700, margin: "0 0 12px" }}>Recent transactions</h2>
          {loading ? (
            <p style={{ color: "var(--text-muted)" }}>Loading…</p>
          ) : recentTx.length === 0 ? (
            <p style={{ color: "var(--text-muted)" }}>No transactions yet.</p>
          ) : (
            <table className="table">
              <thead>
                <tr><th>Date</th><th>Type</th><th>Status</th></tr>
              </thead>
              <tbody>
                {recentTx.map((t) => (
                  <tr key={t.id}>
                    <td>{new Date(t.transactionTime).toLocaleString()}</td>
                    <td>{t.type}</td>
                    <td>
                      <span className={`badge ${t.status === "SUCCESS" ? "success" : "danger"}`}>
                        {t.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="card">
          <h2 style={{ fontSize: 15, fontWeight: 700, margin: "0 0 12px" }}>Recent persons</h2>
          {loading ? (
            <p style={{ color: "var(--text-muted)" }}>Loading…</p>
          ) : recentPersons.length === 0 ? (
            <p style={{ color: "var(--text-muted)" }}>No persons registered yet.</p>
          ) : (
            <table className="table">
              <thead>
                <tr><th>Name</th><th>Type</th><th>ID</th></tr>
              </thead>
              <tbody>
                {recentPersons.map((p) => (
                  <tr key={p.id}>
                    <td>{p.fullName}</td>
                    <td>{p.personType}</td>
                    <td>{p.identificationNumber ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Info strip */}
      <div
        className="card"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 12,
          fontSize: 13,
          color: "var(--text-muted)",
        }}
      >
        <span>UGSMCS · University Gate Specific Material Control System</span>
        <span>Department of Software Engineering · College of Computing</span>
      </div>
    </div>
  );
}

export default Dashboard;