import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { registerPerson, uploadPersonPhoto } from "@/api/persons";
import type { PersonType } from "@/types/api";

export function PersonRegisterPage() {
  const navigate = useNavigate();
  const [personType, setPersonType] = useState<PersonType>("GUEST");
  const [fullName, setFullName] = useState("");
  const [identificationNumber, setIdentificationNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [identityVerified, setIdentityVerified] = useState(false);
  const [photoBlob, setPhotoBlob] = useState<Blob | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function handlePhotoFile(file: File) {
    setPhotoBlob(file);
    setPhotoPreview(URL.createObjectURL(file));
  }

  function validate() {
    const e: Record<string, string> = {};
    if (!fullName.trim()) e.fullName = "Full name is required";
    else if (fullName.trim().length < 2) e.fullName = "Name too short";
    if (personType !== "GUEST" && !identificationNumber.trim())
      e.identificationNumber = "ID number is required for students and staff";
    if (phone && !/^[0-9+\-\s]{7,15}$/.test(phone.trim()))
      e.phone = "Enter a valid phone number";
    if (!identityVerified) e.identityVerified = "Please confirm you checked the ID";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    setSaving(true);
    try {
      const created = await registerPerson({
        personType,
        fullName: fullName.trim(),
        identificationNumber: identificationNumber.trim() || null,
        identityDocumentType: null,
        identityDocumentNumber: null,
        phone: phone.trim() || null,
        identityVerified,
      });
      if (photoBlob) await uploadPersonPhoto(created.id, photoBlob);
      navigate(`/persons/${created.id}`);
    } catch (err: any) {
      setSubmitError(err?.message ?? "Failed to save person");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Register person</h1>
          <div className="subtitle">Add a student, staff member, or guest</div>
        </div>
        <button type="button" onClick={() => navigate("/persons")}>Back to persons</button>
      </div>

      <div className="card" style={{ maxWidth: 760 }}>
        {submitError && <div className="alert danger">{submitError}</div>}

        <form onSubmit={onSubmit} noValidate>
          <div className="form-field">
            <label className="form-label" htmlFor="type">Person type *</label>
            <select
              id="type"
              className="form-select"
              value={personType}
              onChange={(e) => setPersonType(e.target.value as PersonType)}
            >
              <option value="STUDENT">Student</option>
              <option value="STAFF">Staff</option>
              <option value="GUEST">Guest</option>
            </select>
            <span className="form-hint">
              Students and staff require an identification number; guests may be registered without one.
            </span>
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="name">Full name *</label>
            <input
              id="name"
              className={`form-input ${errors.fullName ? "error" : ""}`}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Abebe Kebede"
            />
            {errors.fullName && <span className="form-error">{errors.fullName}</span>}
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="idnum">
              Identification number {personType !== "GUEST" && "*"}
            </label>
            <input
              id="idnum"
              className={`form-input ${errors.identificationNumber ? "error" : ""}`}
              value={identificationNumber}
              onChange={(e) => setIdentificationNumber(e.target.value)}
              placeholder={personType === "STUDENT" ? "e.g. DBU1701171" : "e.g. STAFF-001"}
            />
            {errors.identificationNumber && (
              <span className="form-error">{errors.identificationNumber}</span>
            )}
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="phone">Phone (optional)</label>
            <input
              id="phone"
              className={`form-input ${errors.phone ? "error" : ""}`}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. 0904000846"
            />
            {errors.phone && <span className="form-error">{errors.phone}</span>}
          </div>

          <div className="form-field">
            <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <input
                type="checkbox"
                checked={identityVerified}
                onChange={(e) => setIdentityVerified(e.target.checked)}
              />
              <span>I checked the ID card / identity document</span>
            </label>
            {errors.identityVerified && (
              <span className="form-error">{errors.identityVerified}</span>
            )}
          </div>

          <div className="form-field">
            <label className="form-label">Photograph (optional, recommended)</label>
            <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
              <label
                style={{
                  display: "inline-block",
                  padding: "8px 16px",
                  border: "1px solid var(--border)",
                  borderRadius: 6,
                  cursor: "pointer",
                  background: "var(--surface)",
                }}
              >
                <input
                  type="file"
                  accept="image/*"
                  style={{ display: "none" }}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handlePhotoFile(f);
                  }}
                />
                Choose photo
              </label>
              {photoPreview && (
                <img
                  src={photoPreview}
                  alt="Preview"
                  style={{ width: 120, height: 120, objectFit: "cover", borderRadius: 8, border: "1px solid var(--border)" }}
                />
              )}
            </div>
            <span className="form-hint">
              A photo helps the officer verify the person at the gate.
            </span>
          </div>

          <div style={{ display: "flex", gap: 8, marginTop: 20 }}>
            <button type="button" onClick={() => navigate(-1)}>Cancel</button>
            <button type="submit" className="primary" disabled={saving}>
              {saving ? "Saving…" : "Save person"}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}

export default PersonRegisterPage;