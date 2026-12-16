
import { useEffect, useState } from "react";

const API = `http://${window.location.hostname}:8000/api/qip/projects`;

const emptyAnalysis = {
  problem_statement: "",
  why_1: "",
  why_2: "",
  why_3: "",
  why_4: "",
  why_5: "",
  people: "",
  process: "",
  equipment: "",
  materials: "",
  environment: "",
  measurement: "",
  contributing_factors: "",
  root_causes: "",
  root_cause_records: "[]",
};

const styles = {
  panel: {
    background: "#ffffff",
    padding: "24px",
    borderRadius: "12px",
    marginTop: "20px",
    border: "1px solid #e2e8f0",
    boxShadow: "0 2px 8px rgba(15,23,42,0.04)",
  },
  field: {
    width: "100%",
    padding: "12px",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
    boxSizing: "border-box",
    marginTop: "7px",
    fontSize: "14px",
    fontFamily: "Arial, sans-serif",
    background: "#fff",
  },
  label: {
    fontWeight: "600",
    color: "#334155",
    fontSize: "14px",
  },
  muted: {
    color: "#64748b",
    fontSize: "14px",
    lineHeight: "1.6",
  },
  button: {
    background: "#087e8b",
    color: "white",
    border: "none",
    padding: "13px 23px",
    borderRadius: "7px",
    fontWeight: "bold",
    cursor: "pointer",
    fontSize: "14px",
  },
};

const categories = [
  {
    name: "people",
    label: "People",
    description: "Staff knowledge, skills, staffing levels and motivation.",
    icon: "01",
  },
  {
    name: "process",
    label: "Process",
    description: "Procedures, workflows, guidelines and service delivery.",
    icon: "02",
  },
  {
    name: "equipment",
    label: "Equipment",
    description: "Medical equipment, infrastructure and technology.",
    icon: "03",
  },
  {
    name: "materials",
    label: "Materials",
    description: "Medicines, supplies, forms and other essential resources.",
    icon: "04",
  },
  {
    name: "environment",
    label: "Environment",
    description: "Physical environment, access, workload and organizational factors.",
    icon: "05",
  },
  {
    name: "measurement",
    label: "Measurement",
    description: "Data quality, indicators, reporting and monitoring systems.",
    icon: "06",
  },
];



const cellStyle = {
  padding: "8px",
  border: "1px solid #e2e8f0",
  verticalAlign: "top",
};

const matrixInputStyle = {
  width: "100%",
  minWidth: "95px",
  boxSizing: "border-box",
  padding: "7px",
  border: "1px solid #cbd5e1",
  borderRadius: "5px",
  fontSize: "12px",
  fontFamily: "Arial, sans-serif",
};

const rootCauseDomains = [
  "Staff / People",
  "Leadership / Governance",
  "System / Process",
  "Equipment / Supplies",
  "Problem / Effect (quality gap)",
];

function parseRootCauseRecords(value) {
  try {
    const parsed = JSON.parse(value || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function getRootCauseQuadrant(record) {
  const impact = Number(record.impact);
  const ease = Number(record.ease);

  if (impact === 3 && ease === 3) return "Quick win";
  if (impact === 3 && ease < 3) return "Strategic priority";
  if (impact < 3 && ease === 3) return "Low-effort improvement";
  return "Lower priority";
}

export default function ProblemAnalysis({ projects = [], selectedProjectId = "", onProjectChange }) {
  const projectId = selectedProjectId;
  const [analysis, setAnalysis] = useState(emptyAnalysis);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [activeSection, setActiveSection] = useState("problem");

  useEffect(() => {
    if (!projectId) {
      setAnalysis({ ...emptyAnalysis });
      setMessage("");
      setError("");
      return;
    }

    let cancelled = false;

    async function loadAnalysis() {
      setLoading(true);
      setError("");
      setMessage("");

      try {
        const response = await fetch(
          `${API}/${projectId}/problem-analysis`
        );

        if (cancelled) return;

        if (response.status === 404) {
          setAnalysis({ ...emptyAnalysis });
          setMessage("No previous analysis found. Start a new analysis.");
          return;
        }

        if (!response.ok) {
          throw new Error("Unable to retrieve problem analysis.");
        }

        const data = await response.json();

        if (cancelled) return;

        const loaded = {};
        Object.keys(emptyAnalysis).forEach((key) => {
          loaded[key] = data[key] ?? "";
        });

        setAnalysis(loaded);
        setMessage("Existing analysis loaded successfully.");
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadAnalysis();

    return () => {
      cancelled = true;
    };
  }, [projectId]);

  function handleChange(event) {
    const { name, value } = event.target;

    setAnalysis((previous) => ({
      ...previous,
      [name]: value,
    }));
  }


  const rootCauseRecords = parseRootCauseRecords(
    analysis.root_cause_records
  );

  function updateRootCauseRecords(records) {
    setAnalysis((previous) => ({
      ...previous,
      root_cause_records: JSON.stringify(records),
    }));
  }

  function addRootCause() {
    updateRootCauseRecords([
      ...rootCauseRecords,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        domain: rootCauseDomains[0],
        description: "",
        verification: "",
        impact: 1,
        ease: 1,
      },
    ]);
  }

  function editRootCause(id, field, value) {
    updateRootCauseRecords(
      rootCauseRecords.map((record) =>
        record.id === id ? { ...record, [field]: value } : record
      )
    );
  }

  function deleteRootCause(id) {
    updateRootCauseRecords(
      rootCauseRecords.filter((record) => record.id !== id)
    );
  }

  const rankedRootCauses = rootCauseRecords
    .map((record, index) => ({
      ...record,
      total: Number(record.impact || 0) + Number(record.ease || 0),
      quadrant: getRootCauseQuadrant(record),
      originalIndex: index,
    }))
    .sort(
      (a, b) =>
        b.total - a.total ||
        Number(b.impact) - Number(a.impact) ||
        Number(b.ease) - Number(a.ease) ||
        a.originalIndex - b.originalIndex
    )
    .map((record, index) => ({
      ...record,
      rank: index + 1,
    }));

  const rankedById = new Map(
    rankedRootCauses.map((record) => [record.id, record])
  );

  async function saveAnalysis(event) {
    event.preventDefault();

    if (!projectId) {
      setError("Please select a QIP project.");
      return;
    }

    if (!analysis.problem_statement.trim()) {
      setError("Please complete the problem statement before saving.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `${API}/${projectId}/problem-analysis`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(analysis),
        }
      );

      if (!response.ok) {
        let details = {};

        try {
          details = await response.json();
        } catch {
          // Response may not contain JSON.
        }

        throw new Error(
          details.detail || "Unable to save problem analysis."
        );
      }

      setMessage("Problem Analysis saved successfully.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function renderTextarea(name, label, description, rows = 3) {
    return (
      <div style={{ marginBottom: "20px" }}>
        <label htmlFor={name} style={styles.label}>
          {label}
        </label>

        {description && (
          <p style={{ ...styles.muted, margin: "5px 0" }}>
            {description}
          </p>
        )}

        <textarea
          id={name}
          name={name}
          value={analysis[name]}
          onChange={handleChange}
          rows={rows}
          style={{
            ...styles.field,
            resize: "vertical",
          }}
          placeholder={`Enter ${label.toLowerCase()}...`}
        />
      </div>
    );
  }

  const sections = [
    ["problem", "Problem statement"],
    ["whys", "Five Whys"],
    ["fishbone", "Fishbone analysis"],
    ["conclusion", "Root causes"],
  ];

  const completedFields = Object.values(analysis).filter(
    (value) => value.trim()
  ).length;

  const completion = Math.round(
    (completedFields / Object.keys(emptyAnalysis).length) * 100
  );

  const selectedProject = projects.find(
    (project) => String(project.id) === String(projectId)
  );

  return (
    <div style={{ maxWidth: "1200px", margin: "0 auto" }}>

      {/* PAGE HEADER */}

      <div style={{ marginBottom: "25px" }}>
        <div style={{ color: "#64748b", fontSize: "13px" }}>
          Workspace / Problem Analysis
        </div>

        <h1 style={{ color: "#0f172a", marginBottom: "8px" }}>
          Problem Analysis
        </h1>

        <p style={styles.muted}>
          Systematically identify quality gaps, explore contributing
          factors and establish the root causes of healthcare
          performance problems.
        </p>
      </div>

      {/* PROJECT SELECTION */}

      <section style={styles.panel}>
        <h2 style={{ marginTop: 0, fontSize: "19px" }}>
          Select QIP Project
        </h2>

        <label htmlFor="project-select" style={styles.label}>
          Select registered project *
        </label>

        <select
          id="project-select"
          value={projectId}
          onChange={(event) => onProjectChange?.(event.target.value)}
          style={styles.field}
        >
          <option value="">-- Select QIP project --</option>

          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.project_title} — {project.health_facility}
            </option>
          ))}
        </select>

        {selectedProject && (
          <div
            style={{
              marginTop: "15px",
              padding: "14px",
              background: "#f0fdfa",
              borderRadius: "8px",
              borderLeft: "4px solid #087e8b",
            }}
          >
            <strong style={{ color: "#115e59" }}>
              Selected project
            </strong>

            <p style={{ marginBottom: 0, color: "#334155" }}>
              {selectedProject.project_title}
            </p>
          </div>
        )}
      </section>

      {/* NOTIFICATIONS */}

      {error && (
        <div
          role="alert"
          style={{
            background: "#fee2e2",
            color: "#991b1b",
            padding: "14px",
            borderRadius: "8px",
            marginTop: "18px",
          }}
        >
          {error}
        </div>
      )}

      {message && (
        <div
          role="status"
          style={{
            background: "#dcfce7",
            color: "#166534",
            padding: "14px",
            borderRadius: "8px",
            marginTop: "18px",
          }}
        >
          {message}
        </div>
      )}

      {!projectId && (
        <div style={styles.panel}>
          <h3>Start Problem Analysis</h3>
          <p style={styles.muted}>
            Select a registered QIP project above to begin.
            Your analysis will be associated with that project.
          </p>
        </div>
      )}

      {projectId && (
        <form onSubmit={saveAnalysis}>

          {loading ? (
            <section style={styles.panel}>
              Loading existing problem analysis...
            </section>
          ) : (
            <>
              {/* COMPLETION */}

              <section style={styles.panel}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: "12px",
                    flexWrap: "wrap",
                  }}
                >
                  <div>
                    <h3 style={{ marginTop: 0 }}>
                      Analysis Progress
                    </h3>
                    <p style={styles.muted}>
                      Complete the sections below to document
                      your analysis.
                    </p>
                  </div>

                  <strong style={{ color: "#087e8b" }}>
                    {completion}% complete
                  </strong>
                </div>

                <div
                  style={{
                    height: "9px",
                    background: "#e2e8f0",
                    borderRadius: "10px",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${completion}%`,
                      height: "100%",
                      background: "#087e8b",
                      transition: "width 0.3s",
                    }}
                  />
                </div>
              </section>

              {/* SECTION NAVIGATION */}

              <div
                style={{
                  display: "flex",
                  gap: "9px",
                  flexWrap: "wrap",
                  marginTop: "20px",
                }}
              >
                {sections.map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveSection(id)}
                    style={{
                      padding: "10px 15px",
                      borderRadius: "7px",
                      border: "1px solid #cbd5e1",
                      background:
                        activeSection === id ? "#087e8b" : "#ffffff",
                      color:
                        activeSection === id ? "#ffffff" : "#334155",
                      cursor: "pointer",
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* 1. PROBLEM STATEMENT */}

              {activeSection === "problem" && (
                <section style={styles.panel}>
                  <h2>01. Problem Identification</h2>

                  <p style={styles.muted}>
                    Define the gap between current healthcare
                    performance and the desired standard.
                  </p>

                  {renderTextarea(
                    "problem_statement",
                    "Problem statement",
                    "Include the affected population, health facility, indicator, baseline performance, desired target and time period.",
                    6
                  )}

                  <div
                    style={{
                      padding: "14px",
                      background: "#eff6ff",
                      borderRadius: "8px",
                      color: "#1e40af",
                    }}
                  >
                    <strong>QI guidance</strong>
                    <p style={{ marginBottom: 0 }}>
                      A strong problem statement describes what is
                      happening, where it is happening, who is affected
                      and the measurable gap requiring improvement.
                    </p>
                  </div>
                </section>
              )}

              {/* 2. FIVE WHYS */}

              {activeSection === "whys" && (
                <section style={styles.panel}>
                  <h2>02. Five Whys Analysis</h2>

                  <p style={styles.muted}>
                    Explore the underlying reasons for the identified
                    problem by repeatedly asking why it occurs.
                  </p>

                  {[1, 2, 3, 4, 5].map((number) => (
                    <div
                      key={number}
                      style={{
                        padding: "15px",
                        marginBottom: "13px",
                        background: "#f8fafc",
                        borderRadius: "8px",
                        border: "1px solid #e2e8f0",
                      }}
                    >
                      <strong style={{ color: "#087e8b" }}>
                        WHY {number}
                      </strong>

                      {renderTextarea(
                        `why_${number}`,
                        `Why ${number}?`,
                        number === 1
                          ? "Why does the identified problem occur?"
                          : "Why does the preceding cause occur?",
                        2
                      )}
                    </div>
                  ))}

                  <p style={styles.muted}>
                    Note: Five is a guide, not a requirement to stop
                    before the underlying cause is adequately understood.
                    Verify causes using evidence.
                  </p>
                </section>
              )}

              {/* 3. FISHBONE AND ROOT-CAUSE PRIORITIZATION */}

              {activeSection === "fishbone" && (
                <section style={styles.panel}>
                  <h2>03. Fishbone (Ishikawa) Analysis</h2>

                  <p style={styles.muted}>
                    Organize possible causes of the selected quality gap
                    across five domains. Add verified causes to the
                    prioritization matrix below.
                  </p>

                  <div
                    style={{
                      background: "#f8fafc",
                      border: "1px solid #cbd5e1",
                      borderRadius: "10px",
                      padding: "18px",
                      marginBottom: "22px",
                    }}
                  >
                    <div
                      style={{
                        textAlign: "center",
                        background: "#0f766e",
                        color: "#fff",
                        borderRadius: "8px",
                        padding: "13px",
                        fontWeight: "bold",
                        marginBottom: "16px",
                      }}
                    >
                      PROBLEM / EFFECT
                      <div style={{ fontWeight: "normal", fontSize: "13px", marginTop: "5px" }}>
                        {analysis.problem_statement || "Selected quality gap"}
                      </div>
                    </div>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
                        gap: "12px",
                      }}
                    >
                      {rootCauseDomains.slice(0, 4).map((domain) => {
                        const records = rootCauseRecords.filter(
                          (record) => record.domain === domain
                        );

                        return (
                          <div
                            key={domain}
                            style={{
                              background: "#fff",
                              border: "1px solid #cbd5e1",
                              borderLeft: "4px solid #0d9488",
                              borderRadius: "8px",
                              padding: "13px",
                              minHeight: "100px",
                            }}
                          >
                            <strong style={{ color: "#0f766e" }}>{domain}</strong>
                            <div style={{ fontSize: "12px", color: "#64748b", marginTop: "5px" }}>
                              {records.length} identified factor(s)
                            </div>
                            {records.length > 0 ? (
                              <ul style={{ paddingLeft: "18px", marginBottom: 0, fontSize: "13px" }}>
                                {records.map((record) => (
                                  <li key={record.id}>
                                    {record.description || "Cause description pending"}
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <p style={{ ...styles.muted, fontSize: "12px", marginBottom: 0 }}>
                                No factors entered yet.
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div
                      style={{
                        marginTop: "12px",
                        padding: "12px",
                        borderRadius: "8px",
                        background: "#ecfeff",
                        border: "1px solid #a5f3fc",
                      }}
                    >
                      <strong style={{ color: "#155e75" }}>
                        Problem / Effect ? quality gap
                      </strong>
                      <p style={{ ...styles.muted, margin: "5px 0 0" }}>
                        This is the effect being investigated, not a root-cause
                        category. Define it in the problem statement above.
                      </p>
                    </div>
                  </div>

                  <h3>Root Cause Entry &amp; Prioritization Matrix</h3>
                  <p style={styles.muted}>
                    Rate impact and ease from 1 (low) to 3 (high).
                    Total score is calculated automatically out of 6.
                    Higher-scoring causes appear first in the ranking.
                  </p>

                  <div style={{ overflowX: "auto", marginTop: "15px" }}>
                    <table
                      style={{
                        width: "100%",
                        minWidth: "1050px",
                        borderCollapse: "collapse",
                        fontSize: "13px",
                      }}
                    >
                      <thead>
                        <tr style={{ background: "#e2e8f0", textAlign: "left" }}>
                          {[
                            "S.N.",
                            "Fishbone Domain",
                            "Root Cause Description",
                            "Contributing Factor / Verification",
                            "Impact (1?3)",
                            "Ease (1?3)",
                            "Total (/6)",
                            "Rank",
                            "Quadrant",
                            "Delete",
                          ].map((heading) => (
                            <th
                              key={heading}
                              style={{
                                padding: "10px",
                                border: "1px solid #cbd5e1",
                                whiteSpace: "nowrap",
                              }}
                            >
                              {heading}
                            </th>
                          ))}
                        </tr>
                      </thead>

                      <tbody>
                        {rootCauseRecords.length === 0 ? (
                          <tr>
                            <td
                              colSpan={10}
                              style={{
                                padding: "22px",
                                textAlign: "center",
                                color: "#64748b",
                                border: "1px solid #e2e8f0",
                              }}
                            >
                              No root causes entered. Select ?Add Root Cause? to begin.
                            </td>
                          </tr>
                        ) : (
                          rootCauseRecords.map((record, index) => {
                            const ranked = rankedById.get(record.id);

                            return (
                              <tr key={record.id}>
                                <td style={cellStyle}>{index + 1}</td>

                                <td style={cellStyle}>
                                  <select
                                    value={record.domain}
                                    onChange={(event) =>
                                      editRootCause(record.id, "domain", event.target.value)
                                    }
                                    style={matrixInputStyle}
                                  >
                                    {rootCauseDomains.map((domain) => (
                                      <option key={domain} value={domain}>{domain}</option>
                                    ))}
                                  </select>
                                </td>

                                <td style={cellStyle}>
                                  <textarea
                                    rows={2}
                                    value={record.description}
                                    onChange={(event) =>
                                      editRootCause(record.id, "description", event.target.value)
                                    }
                                    placeholder="Describe the root cause"
                                    style={matrixInputStyle}
                                  />
                                </td>

                                <td style={cellStyle}>
                                  <textarea
                                    rows={2}
                                    value={record.verification}
                                    onChange={(event) =>
                                      editRootCause(record.id, "verification", event.target.value)
                                    }
                                    placeholder="Evidence or verification"
                                    style={matrixInputStyle}
                                  />
                                </td>

                                <td style={cellStyle}>
                                  <select
                                    value={record.impact}
                                    onChange={(event) =>
                                      editRootCause(record.id, "impact", Number(event.target.value))
                                    }
                                    style={matrixInputStyle}
                                  >
                                    {[1, 2, 3].map((value) => (
                                      <option key={value} value={value}>{value}</option>
                                    ))}
                                  </select>
                                </td>

                                <td style={cellStyle}>
                                  <select
                                    value={record.ease}
                                    onChange={(event) =>
                                      editRootCause(record.id, "ease", Number(event.target.value))
                                    }
                                    style={matrixInputStyle}
                                  >
                                    {[1, 2, 3].map((value) => (
                                      <option key={value} value={value}>{value}</option>
                                    ))}
                                  </select>
                                </td>

                                <td style={{ ...cellStyle, fontWeight: "bold", textAlign: "center" }}>
                                  {ranked?.total ?? 0}
                                </td>

                                <td style={{ ...cellStyle, fontWeight: "bold", textAlign: "center" }}>
                                  {ranked?.rank ?? "?"}
                                </td>

                                <td style={cellStyle}>
                                  {ranked?.quadrant ?? "?"}
                                </td>

                                <td style={cellStyle}>
                                  <button
                                    type="button"
                                    onClick={() => deleteRootCause(record.id)}
                                    style={{
                                      border: "none",
                                      background: "#fee2e2",
                                      color: "#991b1b",
                                      borderRadius: "6px",
                                      padding: "7px 10px",
                                      cursor: "pointer",
                                    }}
                                  >
                                    Delete
                                  </button>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "12px",
                      marginTop: "16px",
                    }}
                  >
                    <button
                      type="button"
                      onClick={addRootCause}
                      style={styles.button}
                    >
                      + Add Root Cause
                    </button>

                    <span style={styles.muted}>
                      {rootCauseRecords.length} root cause(s) entered
                    </span>
                  </div>

                  <div
                    style={{
                      marginTop: "18px",
                      padding: "14px",
                      borderRadius: "8px",
                      background: "#f8fafc",
                      border: "1px solid #e2e8f0",
                    }}
                  >
                    <strong>Prioritization guide</strong>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "8px", marginTop: "10px", fontSize: "13px" }}>
                      <div><strong>Quick win:</strong> High impact, high ease.</div>
                      <div><strong>Strategic priority:</strong> High impact, lower ease.</div>
                      <div><strong>Low-effort improvement:</strong> Lower impact, high ease.</div>
                      <div><strong>Lower priority:</strong> Lower impact, lower ease.</div>
                    </div>
                  </div>

                  <h3 style={{ marginTop: "28px" }}>
                    Existing Detailed Fishbone Notes
                  </h3>
                  <p style={styles.muted}>
                    These original six fields are retained so previously
                    recorded analysis and notes remain available.
                  </p>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                      gap: "15px",
                    }}
                  >
                    {categories.map((category) => (
                      <div
                        key={category.name}
                        style={{
                          padding: "17px",
                          border: "1px solid #e2e8f0",
                          borderRadius: "9px",
                          background: "#ffffff",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                          <span
                            style={{
                              background: "#e0f2f1",
                              color: "#087e8b",
                              padding: "8px",
                              borderRadius: "7px",
                              fontWeight: "bold",
                            }}
                          >
                            {category.icon}
                          </span>
                          <strong>{category.label}</strong>
                        </div>
                        <p style={styles.muted}>{category.description}</p>
                        {renderTextarea(
                          category.name,
                          `${category.label} factors`,
                          "List potential contributing factors...",
                          4
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* 4. CONCLUSIONS */}

              {activeSection === "conclusion" && (
                <section style={styles.panel}>
                  <h2>04. Analysis Conclusions</h2>

                  <p style={styles.muted}>
                    Summarize the findings and identify the
                    causes that require improvement interventions.
                  </p>

                  {renderTextarea(
                    "contributing_factors",
                    "Summary of contributing factors",
                    "Summarize the main factors identified through the Five Whys and Fishbone analysis.",
                    5
                  )}

                  {renderTextarea(
                    "root_causes",
                    "Identified root causes",
                    "Document the specific underlying causes supported by evidence and team discussion.",
                    5
                  )}

                  <div
                    style={{
                      background: "#f0fdfa",
                      borderRadius: "8px",
                      padding: "15px",
                      color: "#115e59",
                    }}
                  >
                    <strong>Next QIP stage</strong>
                    <p style={{ marginBottom: 0 }}>
                      Use the verified root causes to develop
                      your Driver Diagram, SMART Aim and Change Ideas.
                    </p>
                  </div>
                </section>
              )}

              {/* SAVE */}

              <div
                style={{
                  ...styles.panel,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "15px",
                  flexWrap: "wrap",
                }}
              >
                <div>
                  <strong>Save Problem Analysis</strong>
                  <p style={styles.muted}>
                    Save your work to the selected QIP project.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={saving || loading}
                  style={{
                    ...styles.button,
                    opacity: saving ? 0.6 : 1,
                  }}
                >
                  {saving ? "Saving..." : "Save Problem Analysis"}
                </button>
              </div>
            </>
          )}
        </form>
      )}

      <div
        style={{
          textAlign: "center",
          color: "#94a3b8",
          fontSize: "12px",
          padding: "25px",
        }}
      >
        QIP Dashboard | Quality Improvement Management Platform
      </div>
    </div>
  );
}
