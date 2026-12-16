import { useEffect, useMemo, useState } from "react";
import RunChart from "./RunChart";

const API_ROOT = `http://${window.location.hostname}:8000/api/qip/projects`;

const definitions = {
  "driver-diagram": {
    description: "Map the primary drivers, secondary drivers, and change concepts contributing to your improvement aim.",
    fields: [
      { name: "driver_type", label: "Driver type", type: "select", options: ["Primary driver", "Secondary driver", "Change concept"] },
      { name: "parent_driver", label: "Parent driver", placeholder: "Related primary or secondary driver" },
      { name: "description", label: "Driver or change concept", type: "textarea" },
      { name: "linked_measure", label: "Linked measure or aim" }
    ]
  },
  "change-ideas": {
    description: "Document, prioritize, assign, and monitor improvement change ideas.",
    fields: [
      { name: "description", label: "Change idea", type: "textarea" },
      { name: "rationale", label: "Why do you expect this change to work?", type: "textarea" },
      { name: "priority", label: "Priority", type: "select", options: ["High", "Medium", "Low"] },
      { name: "responsible", label: "Responsible person" },
      { name: "status", label: "Implementation status", type: "select", options: ["Proposed", "Testing", "Adopted", "Adapted", "Abandoned"] }
    ]
  },
  measures: {
    description: "Define outcome, process, and balancing measures with clear operational definitions and data sources.",
    fields: [
      { name: "measure_type", label: "Measure type", type: "select", options: ["Outcome", "Process", "Balancing"] },
      { name: "definition", label: "Operational definition", type: "textarea" },
      { name: "numerator", label: "Numerator" },
      { name: "denominator", label: "Denominator" },
      { name: "target", label: "Target" },
      { name: "frequency", label: "Measurement frequency", type: "select", options: ["Daily", "Weekly", "Monthly", "Quarterly"] },
      { name: "data_source", label: "Data source" }
    ]
  },
  "pdsa-cycles": {
    description: "Plan, Do, Study, and Act: document each test of change and what your team learns.",
    fields: [
      { name: "cycle_number", label: "PDSA cycle number" },
      { name: "plan", label: "Plan: What will you test?", type: "textarea" },
      { name: "prediction", label: "Prediction", type: "textarea" },
      { name: "do", label: "Do: What happened?", type: "textarea" },
      { name: "study", label: "Study: What did the data show?", type: "textarea" },
      { name: "act", label: "Act: Adopt, adapt, or abandon?", type: "textarea" },
      { name: "learning", label: "Learning and next steps", type: "textarea" },
      { name: "start_date", label: "Start date", type: "date" },
      { name: "end_date", label: "End date", type: "date" }
    ]
  },
  "run-charts": {
    description: "Enter one time-ordered observation per reporting period. Outcome and process measures use numerator and denominator. The balancing measure is entered directly as a percentage.",
    fields: [
      { name: "period", label: "Reporting period", placeholder: "Baseline, Week 1, Week 2" },
      { name: "stage", label: "PDSA stage", placeholder: "Baseline, PDSA Cycle 1, Sustainment" },
      { name: "num", label: "Outcome numerator", type: "number" },
      { name: "den", label: "Outcome denominator", type: "number" },
      { name: "procNum", label: "Process numerator", type: "number" },
      { name: "procDen", label: "Process denominator", type: "number" },
      { name: "bal", label: "Balancing measure (%)", type: "number" }
    ]
  },
  "action-tracker": {
    description: "Assign actions, owners, priorities, due dates, and completion status to keep improvement work on track.",
    fields: [
      { name: "action", label: "Action required", type: "textarea" },
      { name: "responsible", label: "Responsible person" },
      { name: "priority", label: "Priority", type: "select", options: ["High", "Medium", "Low"] },
      { name: "status", label: "Status", type: "select", options: ["Not started", "In progress", "Completed", "Delayed"] },
      { name: "due_date", label: "Due date", type: "date" },
      { name: "completion_notes", label: "Completion notes", type: "textarea" }
    ]
  },
  reports: {
    description: "Prepare periodic QIP reports documenting progress, achievements, challenges, and next steps.",
    fields: [
      { name: "report_period", label: "Reporting period" },
      { name: "summary", label: "Executive summary", type: "textarea" },
      { name: "achievements", label: "Achievements", type: "textarea" },
      { name: "challenges", label: "Challenges and mitigation", type: "textarea" },
      { name: "next_steps", label: "Next steps", type: "textarea" },
      { name: "prepared_by", label: "Prepared by" }
    ]
  },
  settings: {
    description: "Store project facility and interoperability configuration. These settings do not establish a live DHIS2 or EMR connection.",
    fields: [
      { name: "facility", label: "Health facility" },
      { name: "organization", label: "Organization" },
      { name: "region", label: "Region" },
      { name: "dhis2_base_url", label: "DHIS2 base URL" },
      { name: "dhis2_org_unit_id", label: "DHIS2 organisation unit UID" },
      { name: "dhis2_dataset_uid", label: "DHIS2 dataset UID" },
      { name: "emr_system", label: "EMR system name" },
      { name: "integration_status", label: "Integration status", type: "select", options: ["Not configured", "Configuration pending", "Ready for testing"] }
    ]
  },
  "project-context": {
    description: "Project background, facility information, organizational context, and SMART Aim source data.",
    fields: [
      { name: "name", label: "Facility name" },
      { name: "location", label: "Facility location", type: "textarea" },
      { name: "catchment", label: "Catchment population" },
      { name: "scope", label: "Project scope", type: "textarea" },
      { name: "staff", label: "Staff information", type: "textarea" },
      { name: "volume", label: "Service volume" },
      { name: "mission", label: "Mission", type: "textarea" },
      { name: "problemStatement", label: "SMART Aim problem statement", type: "textarea" },
      { name: "indicator", label: "SMART Aim indicator" },
      { name: "population", label: "Target population" },
      { name: "baseline", label: "Baseline" },
      { name: "target", label: "Target" },
      { name: "start", label: "Start date (source format)" },
      { name: "end", label: "End date (source format)" }
    ]
  },
  team: {
    description: "Manage QI team members, roles, responsibilities, and professional backgrounds.",
    fields: [
      { name: "name", label: "Team member name" },
      { name: "profession", label: "Profession" },
      { name: "position", label: "Position" },
      { name: "qiRole", label: "QI role" },
      { name: "resp", label: "Responsibilities", type: "textarea" }
    ]
  },
  "problem-prioritization": {
    description: "Document and prioritize identified quality problems using transparent criteria.",
    fields: [
      { name: "name", label: "Problem", type: "textarea" },
      { name: "sev", label: "Severity score" },
      { name: "mag", label: "Magnitude score" },
      { name: "feas", label: "Feasibility score" },
      { name: "cost", label: "Cost score" },
      { name: "time", label: "Time consideration" },
      { name: "source", label: "Source of problem" }
    ]
  },
  literature: {
    description: "Record evidence, benchmark rates, barriers, and relevance to the improvement project.",
    fields: [
      { name: "study", label: "Study or reference", type: "textarea" },
      { name: "setting", label: "Study setting" },
      { name: "rate", label: "Reported rate" },
      { name: "barriers", label: "Reported barriers", type: "textarea" },
      { name: "relevance", label: "Relevance to this project", type: "textarea" }
    ]
  },
  "root-causes": {
    description: "Record root causes and contributing factors identified through root cause analysis.",
    fields: [
      { name: "cause", label: "Root cause", type: "textarea" },
      { name: "detail", label: "Details", type: "textarea" },
      { name: "domain", label: "Domain" },
      { name: "ease", label: "Ease of addressing" },
      { name: "impact", label: "Potential impact" }
    ]
  },
  "operational-definitions": {
    description: "Define measurable criteria, standards, and compliance rules for QIP indicators.",
    fields: [
      { name: "item", label: "Indicator or item" },
      { name: "domain", label: "Domain" },
      { name: "standard", label: "Standard or criterion", type: "textarea" },
      { name: "compliant", label: "Compliance definition", type: "textarea" },
      { name: "audited", label: "Audit method or sample" }
    ]
  }};

const blank = (fields) => Object.fromEntries(fields.map((field) => [field.name, ""]));

export default function ModuleWorkspace({ projects, selectedProjectId = "", onProjectChange, moduleKey, title }) {
  const definition = definitions[moduleKey];
  const projectId = selectedProjectId;
  const [records, setRecords] = useState([]);
  const [aimTarget, setAimTarget] = useState("");
  const [form, setForm] = useState({});
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  


  const selectedProject = useMemo(
    () => projects.find((p) => String(p.id) === String(projectId)),
    [projects, projectId]
  );
  useEffect(() => {
    let cancelled = false;
    setAimTarget("");

    if (!projectId || moduleKey !== "run-charts") {
      return () => {
        cancelled = true;
      };
    }

    async function loadAimTarget() {
      try {
        const response = await fetch(`${API_ROOT}/${projectId}/smart-aim`);
        if (!response.ok) return;

        const data = await response.json();
        const rawTarget = String(data.target ?? "").replace("%", "").trim();
        const numericTarget = Number(rawTarget);

        if (!cancelled) {
          setAimTarget(
            rawTarget !== "" && Number.isFinite(numericTarget)
              ? numericTarget
              : ""
          );
        }
      } catch {
        if (!cancelled) setAimTarget("");
      }
    }

    loadAimTarget();

    return () => {
      cancelled = true;
    };
  }, [projectId, moduleKey]);

  async function loadRecords() {
    if (!projectId || !definition) return;
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${API_ROOT}/${projectId}/modules/${moduleKey}`);
      if (!response.ok) throw new Error(await response.text());
      setRecords(await response.json());
    } catch (err) {
      setError(`Unable to load records: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setRecords([]);
    setShowForm(false);
    setEditingId(null);
    loadRecords();
  }, [projectId, moduleKey]);

  function startNew() {
    setForm(blank(definition.fields));
    setEditingId(null);
    setShowForm(true);
    setMessage("");
    setError("");
  }

  function startEdit(record) {
    setForm({ ...blank(definition.fields), ...(record.content || {}) });
    setEditingId(record.id);
    setShowForm(true);
    setMessage("");
    setError("");
  }

  async function saveRecord(event) {
    event.preventDefault();
    if (!projectId) return;
    setSaving(true);
    setError("");
    setMessage("");
    const titleField = definition.fields.find((field) =>
      ["description", "action", "indicator", "report_period", "facility", "driver_type", "cycle_number"].includes(field.name)
    );
    const recordTitle = (titleField && form[titleField.name]) || `${title} record`;
    const payload = {
      title: String(recordTitle).slice(0, 300),
      content: form,
      status: form.status || form.integration_status || "",
      owner: form.responsible || form.prepared_by || "",
      due_date: form.due_date || form.end_date || ""
    };
    try {
      const url = editingId
        ? `${API_ROOT}/${projectId}/modules/${moduleKey}/${editingId}`
        : `${API_ROOT}/${projectId}/modules/${moduleKey}`;
      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error(await response.text());
      setMessage(editingId ? "Record updated successfully." : "Record saved successfully.");
      setShowForm(false);
      setEditingId(null);
      await loadRecords();
    } catch (err) {
      setError(`Unable to save record: ${err.message}`);
    } finally {
      setSaving(false);
    }
  }

  async function deleteRecord(id) {
    if (!window.confirm("Delete this record? This action cannot be undone.")) return;
    setError("");
    setMessage("");
    try {
      const response = await fetch(`${API_ROOT}/${projectId}/modules/${moduleKey}/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error(await response.text());
      setMessage("Record deleted.");
      await loadRecords();
    } catch (err) {
      setError(`Unable to delete record: ${err.message}`);
    }
  }

  function exportCSV() {
    const columns = ["id", "title", "status", "owner", "due_date", ...definition.fields.map((f) => f.name)];
    const quote = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const rows = [
      columns,
      ...records.map((record) => [
        record.id, record.title, record.status, record.owner, record.due_date,
        ...definition.fields.map((field) => record.content?.[field.name] ?? "")
      ])
    ];
    const csv = rows.map((row) => row.map(quote).join(",")).join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${moduleKey}-project-${projectId}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  if (!definition) return <div style={ui.panel}>Module configuration not found.</div>;

  return (
    <section style={ui.workspace}>
      <div style={ui.heading}>
        <div>
          <div style={ui.eyebrow}>QIP WORKSPACE</div>
          <h2 style={ui.title}>{title}</h2>
          <p style={ui.description}>{definition.description}</p>
        </div>
        {moduleKey === "reports" && (
          <button type="button" style={ui.secondaryButton} onClick={exportCSV} disabled={!records.length}>
            Export CSV
          </button>
        )}
      </div>

      <div style={ui.panel}>
        <label style={ui.label} htmlFor={`project-${moduleKey}`}>Select QIP project</label>
        <select id={`project-${moduleKey}`} style={ui.input} value={projectId} onChange={(e) => onProjectChange?.(e.target.value)}>
          {!projects.length && <option value="">No projects available</option>}
          {projects.map((project) => (
            <option key={project.id} value={String(project.id)}>
              {project.project_title} â€” {project.health_facility}
            </option>
          ))}
        </select>
        {selectedProject && (
          <div style={ui.projectInfo}>
            <strong>{selectedProject.project_title}</strong>
            <span>{selectedProject.health_facility} Â· {selectedProject.status}</span>
          </div>
        )}
      </div>

      {error && <div style={ui.error}>{error}</div>}
      {message && <div style={ui.success}>{message}</div>}

      {moduleKey === "run-charts" && <RunChart records={records} target={aimTarget} />}

      <div style={ui.toolbar}>
        <h3 style={ui.subheading}>Saved records ({records.length})</h3>
        <button type="button" style={ui.primaryButton} onClick={startNew} disabled={!projectId}>
          + Add record
        </button>
      </div>

      {showForm && (
        <form style={ui.panel} onSubmit={saveRecord}>
          <h3 style={ui.subheading}>{editingId ? "Edit record" : "New record"}</h3>
          <div style={ui.fields}>
            {definition.fields.map((field) => (
              <div key={field.name} style={ui.field}>
                <label style={ui.label} htmlFor={`${moduleKey}-${field.name}`}>{field.label}</label>
                {field.type === "select" ? (
                  <select id={`${moduleKey}-${field.name}`} style={ui.input} value={form[field.name] || ""} onChange={(e) => setForm((old) => ({ ...old, [field.name]: e.target.value }))}>
                    <option value="">Select...</option>
                    {field.options.map((option) => <option key={option} value={option}>{option}</option>)}
                  </select>
                ) : field.type === "textarea" ? (
                  <textarea id={`${moduleKey}-${field.name}`} style={{ ...ui.input, minHeight: 88, resize: "vertical" }} value={form[field.name] || ""} placeholder={field.placeholder || ""} onChange={(e) => setForm((old) => ({ ...old, [field.name]: e.target.value }))} />
                ) : (
                  <input id={`${moduleKey}-${field.name}`} type={field.type || "text"} style={ui.input} value={form[field.name] || ""} placeholder={field.placeholder || ""} onChange={(e) => setForm((old) => ({ ...old, [field.name]: e.target.value }))} />
                )}
              </div>
            ))}
          </div>
          <div style={ui.actions}>
            <button type="submit" style={ui.primaryButton} disabled={saving}>{saving ? "Saving..." : "Save record"}</button>
            <button type="button" style={ui.secondaryButton} onClick={() => setShowForm(false)}>Cancel</button>
          </div>
        </form>
      )}

      {loading ? <div style={ui.panel}>Loading records...</div> : records.length === 0 ? (
        <div style={ui.empty}>No records yet for this project. Select â€œAdd recordâ€ to get started.</div>
      ) : (
        <div style={ui.records}>
          {records.map((record) => (
            <article key={record.id} style={ui.record}>
              <div style={ui.recordTop}>
                <div>
                  <h4 style={ui.recordTitle}>{record.title}</h4>
                  <small style={ui.muted}>Record #{record.id} Â· {record.status || "No status"}</small>
                </div>
                <div style={ui.actions}>
                  <button type="button" style={ui.smallButton} onClick={() => startEdit(record)}>Edit</button>
                  <button type="button" style={ui.deleteButton} onClick={() => deleteRecord(record.id)}>Delete</button>
                </div>
              </div>
              <div style={ui.recordFields}>
                {Object.entries(record.content || {})
                  .filter(([key, value]) =>
                    !key.startsWith("_") &&
                    key !== "source_fields" &&
                    value !== undefined &&
                    value !== null &&
                    value !== ""
                  )
                  .map(([key, value]) => {
                    const configured = definition.fields.find((field) => field.name === key);
                    const label = configured?.label || key.replace(/([A-Z])/g, " $1").replace(/_/g, " ");
                    const displayValue = typeof value === "object" ? JSON.stringify(value) : String(value);
                    return (
                      <div key={key} style={ui.recordField}>
                        <strong>{label}:</strong> {displayValue}
                      </div>
                    );
                  })}
              </div>
              {record.owner && <small style={ui.muted}>Owner: {record.owner}</small>}
              {record.due_date && <small style={ui.muted}> Â· Due: {record.due_date}</small>}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

const ui = {
  workspace: { display: "flex", flexDirection: "column", gap: 18, color: "#1e293b" },
  heading: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 },
  eyebrow: { color: "#087e8b", fontWeight: 700, fontSize: 11, letterSpacing: 1.2 },
  title: { margin: "5px 0", fontSize: 25, color: "#123b5d" },
  description: { margin: "5px 0 0", color: "#64748b", lineHeight: 1.5, maxWidth: 760 },
  panel: { background: "white", border: "1px solid #e2e8f0", borderRadius: 12, padding: 20, boxShadow: "0 2px 8px rgba(15,23,42,.04)" },
  label: { display: "block", fontSize: 13, fontWeight: 600, marginBottom: 6, color: "#334155" },
  input: { width: "100%", boxSizing: "border-box", border: "1px solid #cbd5e1", borderRadius: 7, padding: "10px 11px", fontSize: 14, background: "white", color: "#1e293b" },
  projectInfo: { display: "flex", flexWrap: "wrap", gap: 10, marginTop: 12, color: "#475569", fontSize: 13 },
  toolbar: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" },
  subheading: { margin: 0, fontSize: 17, color: "#123b5d" },
  fields: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 14, marginTop: 18 },
  field: { minWidth: 0 },
  actions: { display: "flex", gap: 9, flexWrap: "wrap", marginTop: 16 },
  primaryButton: { border: 0, borderRadius: 7, background: "#087e8b", color: "white", padding: "10px 15px", fontWeight: 700, cursor: "pointer" },
  secondaryButton: { border: "1px solid #cbd5e1", borderRadius: 7, background: "white", color: "#334155", padding: "9px 13px", cursor: "pointer" },
  smallButton: { border: "1px solid #cbd5e1", borderRadius: 6, background: "white", padding: "6px 10px", cursor: "pointer", color: "#334155" },
  deleteButton: { border: "1px solid #fecaca", borderRadius: 6, background: "#fff7f7", padding: "6px 10px", cursor: "pointer", color: "#b91c1c" },
  records: { display: "grid", gap: 12 },
  record: { background: "white", border: "1px solid #e2e8f0", borderRadius: 10, padding: 17 },
  recordTop: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" },
  recordTitle: { margin: "0 0 5px", fontSize: 16, color: "#123b5d" },
  recordFields: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 9, margin: "14px 0" },
  recordField: { fontSize: 13, color: "#475569", whiteSpace: "pre-wrap", overflowWrap: "anywhere" },
  muted: { display: "inline-block", color: "#64748b", fontSize: 12, marginTop: 5 },
  empty: { padding: 25, background: "white", border: "1px dashed #cbd5e1", borderRadius: 10, color: "#64748b", textAlign: "center" },
  error: { padding: 12, borderRadius: 8, background: "#fef2f2", color: "#b91c1c", overflowWrap: "anywhere" },
  success: { padding: 12, borderRadius: 8, background: "#ecfdf5", color: "#047857" }
};








