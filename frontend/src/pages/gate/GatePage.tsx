import { useState } from "react";
import { recordEntry, recordExit } from "@/api/gate";
import { searchPersons, personPhotoUrl } from "@/api/persons";
import { listByPerson as listMaterialsByPerson } from "@/api/materials";
import { listByPerson as listHistoryByPerson } from "@/api/transactions";
import type { Person, Material, Transaction, GateRequest, GateResult } from "@/types/api";
import { ApiError, isAuthorizationRequired } from "@/api/errors";
import { useToast } from "@/components/Toast";
import { t } from "@/i18n";

type Mode = "choose" | "entry" | "exit";

export function GatePage() {
  const [mode, setMode] = useState<Mode>("choose");

  if (mode === "choose") {
    return (
      <>
        <div className="page-header">
          <div>
            <h1>Gate operations</h1>
            <div className="subtitle">
              Choose the movement. You will identify the person first; the system shows their materials.
            </div>
          </div>
        </div>
        <div className="card">
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <button
              className="primary"
              onClick={() => setMode("entry")}
              style={{ minWidth: 180, padding: "12px 20px", fontSize: 15 }}
            >
              Record entry
            </button>
            <button
              onClick={() => setMode("exit")}
              style={{ minWidth: 180, padding: "12px 20px", fontSize: 15 }}
            >
              Record exit
            </button>
          </div>
          <p style={{ marginTop: 16, marginBottom: 0, fontSize: 13, color: "var(--text-muted)" }}>
            Entry records a material coming into the university. Exit verifies the owner, physical identifier,
            and (when required by the category) the paper authorization before letting the material leave.
          </p>
        </div>
      </>
    );
  }

  return <GateFlow type={mode === "entry" ? "ENTRY" : "EXIT"} onDone={() => setMode("choose")} />;
}

function GateFlow({ type, onDone }: { type: "ENTRY" | "EXIT"; onDone: () => void }) {
  const toast = useToast();
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [person, setPerson] = useState<Person | null>(null);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [history, setHistory] = useState<Transaction[]>([]);
  const [material, setMaterial] = useState<Material | null>(null);
  const [identityVerified, setIdentityVerified] = useState(false);
  const [identifierConfirmed, setIdentifierConfirmed] = useState(false);
  const [authorizationVerified, setAuthorizationVerified] = useState(false);
  const [authorizationDocumentNumber, setAuthorizationDocumentNumber] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<GateResult | null>(null);
  const [needsAuthorization, setNeedsAuthorization] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  function resetFlow() {
    setStep(1);
    setPerson(null);
    setMaterials([]);
    setHistory([]);
    setMaterial(null);
    setIdentityVerified(false);
    setIdentifierConfirmed(false);
    setAuthorizationVerified(false);
    setAuthorizationDocumentNumber("");
    setNotes("");
    setResult(null);
    setNeedsAuthorization(false);
    setAuthError(null);
  }

  async function submit() {
    if (!material || !person) return;
    const request: GateRequest = {
      materialId: material.id,
      personId: person.id,
      entityId: null,
      carrierPersonId: null,
      identityVerified,
      identifierConfirmed,
      authorizationVerified: needsAuthorization ? authorizationVerified : null,
      authorizationDocumentNumber: needsAuthorization ? authorizationDocumentNumber.trim() || null : null,
      notes: notes.trim() || null,
    };
    setBusy(true);
    setAuthError(null);
    try {
      const r = type === "ENTRY" ? await recordEntry(request) : await recordExit(request);
      setResult(r);
      setStep(5);
    } catch (e) {
      if (e instanceof ApiError) {
        if (isAuthorizationRequired(e)) {
          setNeedsAuthorization(true);
          setAuthError(
            "This exit requires a verified paper authorization. Inspect the paper document, tick the box and enter the document number, then resubmit."
          );
          setStep(4);
        } else if (e.status === 409 && e.body) {
          setResult(e.body as unknown as GateResult);
          setStep(5);
        } else {
          toast.error(e.message);
        }
      } else {
        toast.error("Request failed");
      }
    } finally {
      setBusy(false);
    }
  }

  const steps = type === "EXIT" ? [1, 2, 3, 4, 5] : [1, 2, 3, 5];

  return (
    <>
      <div className="page-header">
        <div>
          <div style={{ fontSize: 13, color: "var(--text-muted)", marginBottom: 4 }}>
            Gate entry / exit
          </div>
          <h1>{type === "ENTRY" ? "Record entry" : "Record exit"}</h1>
        </div>
        <button type="button" onClick={onDone}>Back</button>
      </div>

      <div
        className="card"
        style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 16, fontSize: 13 }}
      >
        {steps.map((n, idx) => (
          <span key={n} style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span
              className={`badge ${step === n ? "success" : step > n ? "neutral" : "neutral"}`}
              style={{ opacity: step >= n ? 1 : 0.5 }}
            >
              Step {idx + 1}
            </span>
            {idx < steps.length - 1 && (
              <span style={{ color: "var(--text-muted)", fontSize: 12 }}>→</span>
            )}
          </span>
        ))}
      </div>

      {step === 1 && (
        <PersonFirstStep
          onIdentified={async (p) => {
            setPerson(p);
            setIdentityVerified(false);
            setMaterial(null);
            try {
              const [mats, hist] = await Promise.all([
                listMaterialsByPerson(p.id).catch(() => []),
                listHistoryByPerson(p.id, 0, 5).catch(() => []),
              ]);
              setMaterials(Array.isArray(mats) ? mats : []);
              setHistory(Array.isArray(hist) ? hist : hist?.content ?? []);
            } catch { /* ignore */ }
            setStep(2);
          }}
        />
      )}

      {step === 2 && person && (
        <div className="card">
          <h2 style={{ fontSize: 16, fontWeight: 700, margin: "0 0 16px" }}>
            Presenting: {person.fullName}
          </h2>

          <div style={{ display: "flex", gap: 16, alignItems: "flex-start", flexWrap: "wrap" }}>
            {person.hasPhoto && (
              <img
                src={personPhotoUrl(person.id)}
                alt="Person"
                style={{ width: 120, height: 120, objectFit: "cover", borderRadius: 8, border: "1px solid var(--border)" }}
              />
            )}
            <div style={{ flex: 1, minWidth: 200 }}>
              <div style={{ fontWeight: 600, fontSize: 15 }}>{person.fullName}</div>
              <div style={{ color: "var(--text-muted)", fontSize: 13 }}>
                {person.personType} · {person.identificationNumber ?? person.guestId}
                {person.phone && <> · {person.phone}</>}
              </div>
            </div>
          </div>

          <h3 style={{ fontSize: 14, fontWeight: 700, margin: "24px 0 12px" }}>Materials owned by this person</h3>
          {materials.length === 0 ? (
            <p style={{ color: "var(--text-muted)", margin: 0 }}>No materials registered under this person.</p>
          ) : (
            <div style={{ display: "grid", gap: 8 }}>
              {materials.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMaterial(m)}
                  style={{
                    textAlign: "left",
                    padding: 12,
                    background: material?.id === m.id ? "#eff6ff" : "var(--surface)",
                    borderColor: material?.id === m.id ? "var(--primary)" : "var(--border)",
                    borderWidth: 1,
                    borderStyle: "solid",
                    borderRadius: 8,
                    cursor: "pointer",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "flex-start",
                    gap: 4,
                  }}
                >
                  <div style={{ fontWeight: 600, fontSize: 14 }}>
                    {m.brand} {m.model}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                    {m.serialNumber && `SN: ${m.serialNumber}`}
                    {m.serialNumber && m.assetTag && " · "}
                    {m.assetTag && `Asset: ${m.assetTag}`}
                  </div>
                  <div style={{ marginTop: 4, display: "flex", gap: 4, flexWrap: "wrap" }}>
                    <span className={`badge ${m.currentStatus === "INSIDE" ? "success" : "warning"}`}>
                      {m.currentStatus}
                    </span>
                    <span className={`badge ${m.approvalStatus === "APPROVED" ? "success" : "warning"}`}>
                      {m.approvalStatus}
                    </span>
                    {m.lifecycleStatus !== "ACTIVE" && (
                      <span className="badge danger">{m.lifecycleStatus}</span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}

          {history.length > 0 && (
            <>
              <h3 style={{ fontSize: 14, fontWeight: 700, margin: "24px 0 8px" }}>Recent movements</h3>
              <ul style={{ fontSize: 13, color: "var(--text-muted)", margin: 0, paddingLeft: 20 }}>
                {history.map((tx) => (
                  <li key={tx.id}>
                    {new Date(tx.transactionTime).toLocaleString()} · {tx.type} {tx.status}
                    {tx.blockReason && ` (${tx.blockReason})`}
                    {tx.material && ` · ${tx.material}`}
                  </li>
                ))}
              </ul>
            </>
          )}

          <div style={{ marginTop: 20 }}>
            <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <input
                type="checkbox"
                checked={identityVerified}
                onChange={(e) => setIdentityVerified(e.target.checked)}
              />
              <span>{t.gate.identityVerified}</span>
            </label>
          </div>

          <div style={{ display: "flex", gap: 8, marginTop: 20 }}>
            <button type="button" onClick={resetFlow}>Cancel</button>
            <button
              type="button"
              className="primary"
              disabled={!identityVerified || !material}
              onClick={() => setStep(3)}
            >
              Next
            </button>
          </div>
        </div>
      )}

      {step === 3 && material && (
        <div className="card">
          <h2 style={{ fontSize: 16, fontWeight: 700, margin: "0 0 8px" }}>Confirm the physical identifier</h2>
          <p style={{ color: "var(--text-muted)", fontSize: 13, marginTop: 0 }}>
            Confirm the serial number or asset tag matches the record.
          </p>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12, marginBottom: 16 }}>
            <div>
              <div className="form-label">Serial number</div>
              <strong style={{ fontSize: 20 }}>{material.serialNumber ?? "—"}</strong>
            </div>
            <div>
              <div className="form-label">Asset tag</div>
              <strong style={{ fontSize: 20 }}>{material.assetTag ?? "—"}</strong>
            </div>
            <div>
              <div className="form-label">Alternative description</div>
              <strong>{material.alternativeDescription ?? "—"}</strong>
            </div>
          </div>

          <label style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
            <input
              type="checkbox"
              checked={identifierConfirmed}
              onChange={(e) => setIdentifierConfirmed(e.target.checked)}
            />
            <span>{t.gate.identifierConfirmed}</span>
          </label>

          <div className="form-field">
            <label className="form-label" htmlFor="notes">Notes (optional)</label>
            <input
              id="notes"
              className="form-input"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any relevant note for this movement"
            />
          </div>

          <div style={{ display: "flex", gap: 8, marginTop: 20 }}>
            <button type="button" onClick={() => setStep(2)}>Back</button>
            <button
              type="button"
              className="primary"
              disabled={!identifierConfirmed || busy}
              onClick={submit}
            >
              {busy ? "Recording…" : type === "ENTRY" ? "Record entry" : "Record exit"}
            </button>
          </div>
        </div>
      )}

      {step === 4 && material && (
        <div className="card">
          <h2 style={{ fontSize: 16, fontWeight: 700, margin: "0 0 12px" }}>Paper authorization required</h2>
          <div className="alert warning">{authError}</div>

          <label style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
            <input
              type="checkbox"
              checked={authorizationVerified}
              onChange={(e) => setAuthorizationVerified(e.target.checked)}
            />
            <span>{t.gate.authorizationVerified}</span>
          </label>

          <div className="form-field">
            <label className="form-label" htmlFor="authDoc">Authorization document number *</label>
            <input
              id="authDoc"
              className="form-input"
              value={authorizationDocumentNumber}
              onChange={(e) => setAuthorizationDocumentNumber(e.target.value)}
              placeholder="e.g. AUTH-2026-001"
            />
          </div>

          <div style={{ display: "flex", gap: 8, marginTop: 20 }}>
            <button
              type="button"
              onClick={() => {
                setStep(3);
                setNeedsAuthorization(false);
                setAuthError(null);
              }}
            >
              Back
            </button>
            <button
              type="button"
              className="primary"
              disabled={!authorizationVerified || !authorizationDocumentNumber.trim() || busy}
              onClick={submit}
            >
              {busy ? "Recording…" : "Confirm exit with authorization"}
            </button>
          </div>
        </div>
      )}

      {step === 5 && result && material && (
        <GateResultView result={result} onNext={resetFlow} />
      )}
    </>
  );
}

function PersonFirstStep({ onIdentified }: { onIdentified: (p: Person) => void }) {
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<Person[]>([]);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);
  const toast = useToast();

  async function search() {
    if (!q.trim()) {
      toast.error("Enter a name or ID");
      return;
    }
    setSearching(true);
    setSearched(true);
    try {
      setRows(await searchPersons(q.trim()));
    } catch (e: any) {
      toast.error(e?.message ?? "Search failed");
    } finally {
      setSearching(false);
    }
  }

  return (
    <div className="card">
      <h2 style={{ fontSize: 16, fontWeight: 700, margin: "0 0 8px" }}>Step 1 · Identify the person</h2>
      <p style={{ color: "var(--text-muted)", fontSize: 13, marginTop: 0 }}>
        Type the Student ID, Staff ID, Guest ID, or name. Then select the person.
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          search();
        }}
        style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}
      >
        <input
          className="form-input"
          placeholder="Student ID / Staff ID / Guest ID / name"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          style={{ flex: 1, minWidth: 240 }}
          autoFocus
        />
        <button type="submit" className="primary" disabled={searching}>
          {searching ? "Searching…" : "Search"}
        </button>
      </form>

      {searching ? (
        <p style={{ color: "var(--text-muted)" }}>Searching…</p>
      ) : !searched ? (
        <p style={{ color: "var(--text-muted)" }}>Enter the ID and click Search.</p>
      ) : rows.length === 0 ? (
        <p style={{ color: "var(--text-muted)" }}>No person found.</p>
      ) : (
        <div style={{ display: "grid", gap: 8 }}>
          {rows.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onIdentified(p)}
              style={{
                textAlign: "left",
                padding: 12,
                border: "1px solid var(--border)",
                borderRadius: 8,
                background: "var(--surface)",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 12,
              }}
            >
              {p.hasPhoto && (
                <img
                  src={personPhotoUrl(p.id)}
                  alt=""
                  style={{ width: 48, height: 48, borderRadius: 24, objectFit: "cover" }}
                />
              )}
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{p.fullName}</div>
                <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                  {p.personType} · {p.identificationNumber ?? p.guestId}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function GateResultView({ result, onNext }: { result: GateResult; onNext: () => void }) {
  const success = result.status === "SUCCESS";

  return (
    <div className="card">
      <h2 style={{ fontSize: 16, fontWeight: 700, margin: "0 0 12px" }}>
        {success ? "Gate movement recorded" : "Gate movement blocked"}
      </h2>

      <div className={`alert ${success ? "success" : "warning"}`}>
        {result.message}
      </div>

      {result.blockReason && (
        <p style={{ marginTop: 12, marginBottom: 0, fontSize: 13 }}>
          <strong>Reason:</strong> {result.blockReason}
        </p>
      )}

      {result.currentStatus && (
        <p style={{ marginTop: 8, marginBottom: 0, fontSize: 13 }}>
          <strong>Current status:</strong> {result.currentStatus}
        </p>
      )}

      {result.transactionId !== null && result.transactionId !== undefined && (
        <p style={{ marginTop: 8, marginBottom: 0, fontSize: 13 }}>
          <strong>Transaction ID:</strong> {result.transactionId}
        </p>
      )}

      <div style={{ display: "flex", gap: 8, marginTop: 20 }}>
        <button type="button" className="primary" onClick={onNext}>
          Next person
        </button>
      </div>
    </div>
  );
}

export default GatePage;