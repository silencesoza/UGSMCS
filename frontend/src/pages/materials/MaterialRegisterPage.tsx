import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useNavigate } from "react-router-dom";
import { registerMaterial } from "@/api/materials";
import { listCategories } from "@/api/categories";
import { searchPersons } from "@/api/persons";
import { listEntities } from "@/api/entities";
import type { Category, Person, ResponsibleEntity } from "@/types/api";
import { useToast } from "@/components/Toast";

const schema = z.object({
  equipmentType: z.enum(["DESKTOP_COMPUTER", "LAPTOP_COMPUTER", "PROJECTOR"]),
  brand: z.string().min(1, "Brand is required").max(100),
  model: z.string().min(1, "Model is required").max(100),
  serialNumber: z.string().max(100).optional().or(z.literal("")),
  assetTag: z.string().max(100).optional().or(z.literal("")),
  categoryId: z.number({ error: "Category is required" }).int().positive("Category is required"),
  ownershipType: z.enum(["UNIVERSITY_OWNED", "PERSONALLY_OWNED"]),
  personId: z.number({ invalid_type_error: "Person is required" }).optional().nullable(),
  entityId: z.number({ invalid_type_error: "Responsible entity is required" }).optional().nullable(),
  description: z.string().max(500).optional().or(z.literal("")),
  alternativeDescription: z.string().max(500).optional().or(z.literal("")),
  initialStatus: z.enum(["INSIDE", "OUTSIDE", ""]).optional(),
}).superRefine((data, ctx) => {
  const hasPerson = !!data.personId;
  const hasEntity = !!data.entityId;

  if (hasPerson && hasEntity) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Exactly one of person or entity must be set", path: ["personId"] });
  }
  if (!hasPerson && !hasEntity) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "One owner is required", path: ["personId"] });
  }
  if (data.ownershipType === "PERSONALLY_OWNED" && !hasPerson) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Personally owned materials require a person owner", path: ["personId"] });
  }
  const noIdentifier = !data.serialNumber?.trim() && !data.assetTag?.trim();
  if (noIdentifier && !data.alternativeDescription?.trim()) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Provide an alternative description when there is no serial number or asset tag", path: ["alternativeDescription"] });
  }
});

type FormValues = z.infer<typeof schema>;

export function MaterialRegisterPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [persons, setPersons] = useState<Person[]>([]);
  const [entities, setEntities] = useState<ResponsibleEntity[]>([]);

  useEffect(() => {
    listCategories().then(setCategories).catch(() => {});
    searchPersons().then(setPersons).catch(() => {});
    listEntities().then(setEntities).catch(() => {});
  }, []);

  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      equipmentType: "LAPTOP_COMPUTER", brand: "", model: "",
      serialNumber: "", assetTag: "", categoryId: 0,
      ownershipType: "PERSONALLY_OWNED",
      personId: null, entityId: null,
      description: "", alternativeDescription: "",
      initialStatus: "",
    },
  });

  const ownershipType = watch("ownershipType");
  const personId = watch("personId");
  const entityId = watch("entityId");
  const noIdentifier = !watch("serialNumber") && !watch("assetTag");

  // When ownership changes, clear the other owner so only one is set.
  useEffect(() => {
    if (ownershipType === "PERSONALLY_OWNED") {
      setValue("entityId", null);
    } else {
      setValue("personId", null);
    }
  }, [ownershipType, setValue]);

  async function onSubmit(values: FormValues) {
    setBusy(true);
    try {
      await registerMaterial({
        equipmentType: values.equipmentType,
        brand: values.brand.trim(),
        model: values.model.trim(),
        serialNumber: values.serialNumber?.trim() || null,
        assetTag: values.assetTag?.trim() || null,
        categoryId: values.categoryId,
        ownershipType: values.ownershipType,
        personId: values.personId || null,
        entityId: values.entityId || null,
        description: values.description?.trim() || null,
        alternativeDescription: values.alternativeDescription?.trim() || null,
        initialStatus: values.initialStatus || null,
      });
      toast.success("Material registered");
      navigate("/materials");
    } catch (e: any) {
      toast.error(e?.message ?? "Registration failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Register material</h1>
          <div className="subtitle">Add a laptop, desktop, or projector to the system</div>
        </div>
        <button type="button" onClick={() => navigate("/materials")}>Back to materials</button>
      </div>

      <div className="card" style={{ maxWidth: 820 }}>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="form-field">
            <label className="form-label" htmlFor="equipmentType">Equipment type *</label>
            <select id="equipmentType" className="form-select" {...register("equipmentType")}>
              <option value="DESKTOP_COMPUTER">Desktop computer</option>
              <option value="LAPTOP_COMPUTER">Laptop computer</option>
              <option value="PROJECTOR">Projector</option>
            </select>
            {errors.equipmentType && <span className="form-error">{errors.equipmentType.message}</span>}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div className="form-field">
              <label className="form-label" htmlFor="brand">Brand / manufacturer *</label>
              <input
                id="brand"
                className={`form-input ${errors.brand ? "error" : ""}`}
                {...register("brand")}
                placeholder="e.g. Dell"
              />
              {errors.brand && <span className="form-error">{errors.brand.message}</span>}
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="model">Model *</label>
              <input
                id="model"
                className={`form-input ${errors.model ? "error" : ""}`}
                {...register("model")}
                placeholder="e.g. Latitude 5420"
              />
              {errors.model && <span className="form-error">{errors.model.message}</span>}
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div className="form-field">
              <label className="form-label" htmlFor="serialNumber">Serial number (optional)</label>
              <input
                id="serialNumber"
                className="form-input"
                {...register("serialNumber")}
                placeholder="e.g. SN-123456"
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="assetTag">Asset tag (optional)</label>
              <input
                id="assetTag"
                className="form-input"
                {...register("assetTag")}
                placeholder="e.g. DBU-ASSET-001"
              />
            </div>
          </div>

          {noIdentifier && (
            <div className="form-field">
              <label className="form-label" htmlFor="alternativeDescription">Alternative description *</label>
              <input
                id="alternativeDescription"
                className={`form-input ${errors.alternativeDescription ? "error" : ""}`}
                {...register("alternativeDescription")}
                placeholder="Describe how to identify this item physically"
              />
              <span className="form-hint">
                Required because no serial number or asset tag is present
              </span>
              {errors.alternativeDescription && (
                <span className="form-error">{errors.alternativeDescription.message}</span>
              )}
            </div>
          )}

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div className="form-field">
              <label className="form-label" htmlFor="categoryId">Category *</label>
              <select
                id="categoryId"
                className={`form-select ${errors.categoryId ? "error" : ""}`}
                {...register("categoryId", { valueAsNumber: true })}
              >
                <option value={0}>-- Select category --</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              {errors.categoryId && <span className="form-error">{errors.categoryId.message}</span>}
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="ownershipType">Ownership type *</label>
              <select id="ownershipType" className="form-select" {...register("ownershipType")}>
                <option value="PERSONALLY_OWNED">Personally owned</option>
                <option value="UNIVERSITY_OWNED">University owned</option>
              </select>
            </div>
          </div>

          {/* Owner — role-aware */}
          {ownershipType === "PERSONALLY_OWNED" ? (
            <div className="form-field">
              <label className="form-label" htmlFor="personId">Owner · person *</label>
              <select
                id="personId"
                className={`form-select ${errors.personId ? "error" : ""}`}
                {...register("personId", { setValueAs: (value) => value === "" ? null : Number(value) })}
              >
                <option value="">-- Select person --</option>
                {persons.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName} ({p.personType})
                  </option>
                ))}
              </select>
              {errors.personId && <span className="form-error">{errors.personId.message}</span>}
            </div>
          ) : (
            <div className="form-field">
              <label className="form-label" htmlFor="entityId">Owner · responsible entity *</label>
              <select
                id="entityId"
                className={`form-select ${errors.entityId ? "error" : ""}`}
                {...register("entityId", { setValueAs: (value) => value === "" ? null : Number(value) })}
              >
                <option value="">-- Select entity --</option>
                {entities.map((e) => (
                  <option key={e.id} value={e.id}>{e.name}</option>
                ))}
              </select>
              {errors.entityId && <span className="form-error">{errors.entityId.message}</span>}
            </div>
          )}

          <div className="form-field">
            <label className="form-label" htmlFor="description">Description (optional)</label>
            <input
              id="description"
              className="form-input"
              {...register("description")}
              placeholder="Anything useful to know about this item"
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="initialStatus">Initial status (optional)</label>
            <select id="initialStatus" className="form-select" {...register("initialStatus")}>
              <option value="">Default (OUTSIDE)</option>
              <option value="OUTSIDE">OUTSIDE</option>
              <option value="INSIDE">INSIDE (university-owned opening)</option>
            </select>
            <span className="form-hint">
              Initial status only applies to university-owned materials approved at registration.
            </span>
          </div>

          <div style={{ display: "flex", gap: 8, marginTop: 20 }}>
            <button type="button" onClick={() => navigate("/materials")}>Cancel</button>
            <button type="submit" className="primary" disabled={busy}>
              {busy ? "Saving…" : "Save material"}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}

export default MaterialRegisterPage;