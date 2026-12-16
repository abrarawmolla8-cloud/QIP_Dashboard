
import { useEffect, useState } from "react";

const API = "http://127.0.0.1:8000/api/qip/projects";

const emptyAim = {
  problem_statement: "",
  indicator: "",
  population: "",
  baseline: "",
  target: "",
  start: "",
  end: "",
  literature: [],
};

const styles = {
  page: { padding: "24px", color: "#243247" },
  heading: { color: "#183b63", marginBottom: "6px" },
  muted: { color: "#64748b", marginBottom: "22px" },
  card: {
    background: "#fff",
    padding: "22px",
    borderRadius: "10px",
    marginBottom: "20px",
    border: "1px solid #e2e8f0",
  },
  title: {
    fontSize: "18px",
    color: "#183b63",
    marginTop: 0,
    marginBottom: "18px",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "16px",
  },
  field: { display: "flex", flexDirection: "column", gap: "7px" },
  label: { fontWeight: 600, fontSize: "13px", color: "#475569" },
  input: {
    padding: "11px",
    border: "1px solid #cbd5e1",
    borderRadius: "6px",
    width: "100%",
    boxSizing: "border-box",
    fontSize: "14px",
  },
  textarea: {
    padding: "11px",
    border: "1px solid #cbd5e1",
    borderRadius: "6px",
    width: "100%",
    minHeight: "95px",
    boxSizing: "border-box",
    fontSize: "14px",
    resize: "vertical",
  },
  primary: {
    background: "#1769aa",
    color: "#fff",
    border: 0,
    padding: "11px 20px",
    borderRadius: "6px",
    cursor: "pointer",
    fontWeight: 600,
  },
  secondary: {
    background: "#e8f1fa",
    color: "#1769aa",
    border: 0,
    padding: "9px 14px",
    borderRadius: "6px",
    cursor: "pointer",
    fontWeight: 600,
  },
  delete: {
    background: "#fee2e2",
    color: "#b91c1c",
    border: 0,
    padding: "7px 10px",
    borderRadius: "5px",
    cursor: "pointer",
  },
  tableWrap: { overflowX: "auto" },
  table: { width: "100%", borderCollapse: "collapse", minWidth: "850px" },
  th: {
    background: "#edf3f9",
    color: "#334155",
    padding: "11px",
    textAlign: "left",
    fontSize: "13px",
    borderBottom: "1px solid #dbe3ed",
  },
  td: { padding: "8px", borderBottom: "1px solid #e2e8f0" },
  preview: {
    background: "#eaf3ff",
    borderLeft: "5px solid #1769aa",
    padding: "18px",
    borderRadius: "6px",
    lineHeight: 1.7,
    color: "#183b63",
    fontWeight: 600,
  },
};

export default function SmartAim({ projects = [], selectedProjectId = "", onProjectChange }) {
  const projectId = selectedProjectId;
  const [aim, setAim] = useState(emptyAim);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  


  useEffect(() => {
    if (!projectId) return;

    let cancelled = false;

    async function loadAim() {
      setLoading(true);
      setError("");
      setMessage("");

      try {
        const response = await fetch(
          `${API}/${projectId}/smart-aim`
        );

        if (!response.ok) {
          throw new Error("Unable to load SMART Aim data.");
        }

        const data = await response.json();

        if (!cancelled) {
          setAim({
            ...emptyAim,
            ...data,
            literature: data.literature || [],
          });
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message);
          setAim(emptyAim);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadAim();

    return () => {
      cancelled = true;
    };
  }, [projectId]);

  const updateField = (field, value) => {
    setAim((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const updateLiterature = (index, field, value) => {
    setAim((previous) => ({
      ...previous,
      literature: previous.literature.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      ),
    }));
  };

  const addBenchmark = () => {
    setAim((previous) => ({
      ...previous,
      literature: [
        ...previous.literature,
        {
          study: "",
          setting: "",
          rate: "",
          barriers: "",
          relevance: "",
        },
      ],
    }));
  };

  const removeBenchmark = (index) => {
    setAim((previous) => ({
      ...previous,
      literature: previous.literature.filter((_, i) => i !== index),
    }));
  };

  const saveAim = async () => {
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `${API}/${projectId}/smart-aim`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(aim),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to save SMART Aim.");
      }

      setMessage("SMART Aim and benchmarking data saved successfully.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const selectedProject = projects.find(
    (project) => String(project.id) === String(projectId)
  );

  const facility =
    selectedProject?.organization ||
    selectedProject?.health_facility ||
    "[Facility Name]";

  const smartAimSentence =
    `SMART Aim Statement: We, the ${facility} QI Team, aim to improve ` +
    `${aim.indicator || "[Target Indicator]"} from ` +
    `${aim.baseline !== "" ? aim.baseline + "%" : "[Baseline %]"} to ` +
    `${aim.target !== "" ? aim.target + "%" : "[Target %]"} among ` +
    `${aim.population || "[Target Population]"} from ` +
    `${aim.start || "[Start Date]"} to ${aim.end || "[End Date]"}.`;

  if (projects.length === 0) {
    return (
      <div style={styles.page}>
        <h2 style={styles.heading}>SMART Aim Builder</h2>
        <p>No QIP projects are available. Create a project first.</p>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      <h2 style={styles.heading}>SMART Aim Builder</h2>
      <p style={styles.muted}>
        Develop measurable improvement aims and compare performance benchmarks.
      </p>

      <div style={styles.card}>
        <div style={styles.field}>
          <label style={styles.label}>Select QIP Project</label>
          <select
            style={styles.input}
            value={projectId}
            onChange={(e) => onProjectChange?.(e.target.value)}
          >
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.project_title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <p>Loading SMART Aim data...</p>
      ) : (
        <>
          <div style={styles.card}>
            <h3 style={styles.title}>
              4.1 Literature & Comparative Benchmarking
            </h3>

            <button
              type="button"
              style={styles.secondary}
              onClick={addBenchmark}
            >
              + Add Benchmark
            </button>

            <div style={{ ...styles.tableWrap, marginTop: "16px" }}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    {[
                      "Study / Facility Benchmark",
                      "Setting / Country",
                      "Reported Rate",
                      "Key Determinants / Barriers",
                      "Relevance to Current QIP",
                      "Delete",
                    ].map((heading) => (
                      <th key={heading} style={styles.th}>{heading}</th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {aim.literature.map((item, index) => (
                    <tr key={index}>
                      {["study", "setting", "rate", "barriers", "relevance"].map(
                        (field) => (
                          <td key={field} style={styles.td}>
                            <input
                              style={styles.input}
                              value={item[field] || ""}
                              onChange={(e) =>
                                updateLiterature(index, field, e.target.value)
                              }
                            />
                          </td>
                        )
                      )}
                      <td style={styles.td}>
                        <button
                          type="button"
                          style={styles.delete}
                          onClick={() => removeBenchmark(index)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}

                  {aim.literature.length === 0 && (
                    <tr>
                      <td colSpan="6" style={styles.td}>
                        No benchmarks added yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div style={styles.card}>
            <h3 style={styles.title}>
              4.2 Problem Statement & 4.3 SMART Aim Statement Builder
            </h3>

            <div style={{ ...styles.field, marginBottom: "18px" }}>
              <label style={styles.label}>
                Problem Statement (Baseline Gap, Timeframe & Clinical Impact)
              </label>
              <textarea
                style={styles.textarea}
                value={aim.problem_statement}
                onChange={(e) =>
                  updateField("problem_statement", e.target.value)
                }
                placeholder="Describe the baseline performance gap, audit period, standard target, and patient impact..."
              />
            </div>

            <div style={styles.grid}>
              {[
                ["indicator", "Target Indicator Name", "e.g. Contraceptive acceptance rate"],
                ["population", "Target Population / Clinical Unit", "e.g. Eligible women of reproductive age"],
                ["baseline", "Baseline Rate (%)", "e.g. 19"],
                ["target", "Target Goal (%)", "e.g. 70"],
                ["start", "Start Date", "e.g. July 2026 or 20/07/2018 E.C."],
                ["end", "End Date", "e.g. February 2027 or 30/10/2018 E.C."],
              ].map(([field, label, placeholder]) => (
                <div style={styles.field} key={field}>
                  <label style={styles.label}>{label}</label>
                  <input
                    style={styles.input}
                    value={aim[field]}
                    onChange={(e) => updateField(field, e.target.value)}
                    placeholder={placeholder}
                  />
                </div>
              ))}
            </div>
          </div>

          <div style={styles.card}>
            <h3 style={styles.title}>Generated SMART Aim Statement</h3>
            <div style={styles.preview}>{smartAimSentence}</div>
          </div>

          {error && (
            <p style={{ color: "#b91c1c", fontWeight: 600 }}>{error}</p>
          )}

          {message && (
            <p style={{ color: "#15803d", fontWeight: 600 }}>{message}</p>
          )}

          <button
            type="button"
            style={styles.primary}
            onClick={saveAim}
            disabled={saving}
          >
            {saving ? "Saving..." : "Save SMART Aim"}
          </button>
        </>
      )}
    </div>
  );
}
