import { useEffect, useState } from "react";
import ProblemAnalysis from "./ProblemAnalysis";
import SmartAim from "./SmartAim";
import ModuleWorkspace from "./ModuleWorkspace";
import CSVImport from "./CSVImport";
import QIPProjectWorkspace from "./QIPProjectWorkspace";

const API = "http://127.0.0.1:8000/api/qip/projects";

const moduleConfig = {
  "Driver Diagram": "driver-diagram",
  "Change Ideas": "change-ideas",
  "Measures": "measures",
  "PDSA Cycles": "pdsa-cycles",
  "Run Charts": "run-charts",
  "Action Tracker": "action-tracker",
  "Reports": "reports",
  "Settings": "settings",
  "Project Context": "project-context",
  "Team": "team",
  "Problem Prioritization": "problem-prioritization",
  "Literature": "literature",
  "Root Causes": "root-causes",
  "Operational Definitions": "operational-definitions",
};

const emptyForm = {
  project_title: "",
  health_facility: "",
  organization: "",
  problem_statement: "",
  smart_aim: "",
  target_population: "",
  project_lead: "",
  start_date: "",
  end_date: "",
  status: "Planning",
};

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f4f7fb",
    fontFamily: "Arial, sans-serif",
    color: "#1e293b",
  },
  header: {
    background: "#123b5d",
    color: "white",
    padding: "20px 30px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "12px",
  },
  layout: {
    display: "flex",
    minHeight: "calc(100vh - 75px)",
  },
  sidebar: {
    width: "220px",
    background: "#173b59",
    color: "white",
    padding: "24px 16px",
    flexShrink: 0,
  },
  nav: {
    padding: "12px",
    marginBottom: "6px",
    borderRadius: "6px",
    background: "#24516f",
  },
  main: {
    flex: 1,
    padding: "30px",
    minWidth: 0,
  },
  cards: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
    gap: "18px",
    margin: "24px 0",
  },
  card: {
    background: "white",
    padding: "22px",
    borderRadius: "10px",
    boxShadow: "0 2px 8px #0000000c",
  },
  number: {
    fontSize: "30px",
    fontWeight: "bold",
    margin: "10px 0",
    color: "#123b5d",
  },
  panel: {
    background: "white",
    padding: "24px",
    borderRadius: "10px",
    marginTop: "22px",
    boxShadow: "0 2px 8px #0000000c",
  },
  primary: {
    background: "#087e8b",
    color: "white",
    border: "none",
    padding: "11px 18px",
    borderRadius: "6px",
    cursor: "pointer",
    fontWeight: "bold",
  },
  edit: {
    background: "#e8f1ff",
    color: "#185abc",
    border: "none",
    padding: "8px 12px",
    borderRadius: "5px",
    cursor: "pointer",
    marginRight: "6px",
  },
  delete: {
    background: "#fff0f0",
    color: "#c62828",
    border: "none",
    padding: "8px 12px",
    borderRadius: "5px",
    cursor: "pointer",
  },
  input: {
    width: "100%",
    padding: "10px",
    border: "1px solid #cbd5e1",
    borderRadius: "6px",
    boxSizing: "border-box",
    marginTop: "6px",
  },
  field: {
    marginBottom: "15px",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    minWidth: "750px",
  },
  cell: {
    padding: "13px",
    borderBottom: "1px solid #e2e8f0",
    textAlign: "left",
  },
};

function App() {
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");
 const [activePage, setActivePage] = useState("Overview");
  const [form, setForm] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [editingProjectId, setEditingProjectId] = useState(null);
  const [deletingProjectId, setDeletingProjectId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadProjects() {
    try {
      setError("");
      const response = await fetch(API);

      if (!response.ok) {
        throw new Error("Could not load QIP projects.");
      }

      const data = await response.json();
      setProjects(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProjects();
  }, []);

  useEffect(() => {
    if (!projects.length) {
      setSelectedProjectId("");
      return;
    }

    setSelectedProjectId((current) =>
      projects.some((project) => String(project.id) === String(current))
        ? String(current)
        : String(projects[0].id)
    );
  }, [projects]);

  function openNewProject() {
    setForm(emptyForm);
    setEditingProjectId(null);
    setMessage("");
    setError("");
    setShowForm(true);
  }

  function openEditProject(project) {
    setForm({
      project_title: project.project_title || "",
      health_facility: project.health_facility || "",
      organization: project.organization || "",
      problem_statement: project.problem_statement || "",
      smart_aim: project.smart_aim || "",
      target_population: project.target_population || "",
      project_lead: project.project_lead || "",
      start_date: project.start_date || "",
      end_date: project.end_date || "",
      status: project.status || "Planning",
    });

    setEditingProjectId(project.id);
    setMessage("");
    setError("");
    setShowForm(true);
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const isEditing = editingProjectId !== null;

      const response = await fetch(
        isEditing ? `${API}/${editingProjectId}` : API,
        {
          method: isEditing ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...form,
            start_date: form.start_date || null,
            end_date: form.end_date || null,
          }),
        }
      );

      if (!response.ok) {
        const details = await response.json();
        throw new Error(
          details.detail || "Could not save the project."
        );
      }

      await loadProjects();
      setShowForm(false);
      setForm(emptyForm);
      setEditingProjectId(null);
      setMessage(
        isEditing
          ? "Project updated successfully."
          : "New QIP project registered successfully."
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(project) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${project.project_title}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingProjectId(project.id);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`${API}/${project.id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Could not delete the project.");
      }

      await loadProjects();
      setMessage("Project deleted successfully.");
    } catch (err) {
      setError(err.message);
    } finally {
      setDeletingProjectId(null);
    }
  }

  const active = projects.filter(
    (project) => project.status === "In Progress"
  ).length;

  const completed = projects.filter(
    (project) => project.status === "Completed"
  ).length;

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <div>
          <div style={{ fontSize: "24px", fontWeight: "bold" }}>
            QIP Dashboard
          </div>
          <div style={{ fontSize: "13px", opacity: 0.85 }}>
            Quality Improvement Platform
          </div>
        </div>
        <div>Administrator | QIP Management</div>
      </header>

      <div style={styles.layout}>
        <aside style={styles.sidebar}>
          <h3>WORKSPACE</h3>
          {[
            "Overview",
            "QIP Project Workspace",
            "QIP Projects",
            "Problem Analysis",
            "SMART Aim",
            "Driver Diagram",
            "Change Ideas",
            "Measures",
            "PDSA Cycles",
            "Run Charts",
            "Action Tracker",
            "CSV Import",
            "Reports",
            "Settings",
            "Project Context",
            "Team",
            "Problem Prioritization",
            "Literature",
            "Root Causes",
            "Operational Definitions",
          ].map((item) => (
            <div key={item} onClick={() => setActivePage(item)} style={{ ...styles.nav, cursor: "pointer", background: activePage === item ? "#087e8b" : "transparent", fontWeight: activePage === item ? "bold" : "normal" }}>
              {item}
            </div>
          ))}
        </aside>

        <main style={styles.main}>
          {activePage === "QIP Project Workspace" && (
            <QIPProjectWorkspace
              projects={projects}
              selectedProjectId={selectedProjectId}
              onProjectChange={setSelectedProjectId}
              onNavigate={setActivePage}
            />
          )}
          {activePage === "Problem Analysis" && <ProblemAnalysis projects={projects} selectedProjectId={selectedProjectId} onProjectChange={setSelectedProjectId} />}
          {activePage === "SMART Aim" && <SmartAim projects={projects} selectedProjectId={selectedProjectId} onProjectChange={setSelectedProjectId} />}
          {activePage === "CSV Import" && <CSVImport projects={projects} onProjectsReload={loadProjects} />}
          {moduleConfig[activePage] && (
            <ModuleWorkspace
              projects={projects}
              selectedProjectId={selectedProjectId}
              onProjectChange={setSelectedProjectId}
              moduleKey={moduleConfig[activePage]}
              title={activePage}
            />
          )}
          {activePage !== "QIP Project Workspace" && activePage !== "Problem Analysis" && activePage !== "SMART Aim" && activePage !== "CSV Import" && !moduleConfig[activePage] && (
            <>
          <div style={{ color: "#64748b", fontSize: "13px" }}>
            Workspace / Overview
          </div>

          <h1>Overview</h1>
          <div style={{ color: "#64748b" }}>
            QUALITY IMPROVEMENT MANAGEMENT
          </div>

          <h2>Improve care. Measure progress. Make impact.</h2>
          <p>
            Plan, implement, monitor and evaluate quality
            improvement projects across your health system.
          </p>

          {error && (
            <div style={{ background: "#fee2e2", padding: "12px", marginTop: "15px", borderRadius: "6px", color: "#991b1b" }}>
              {error}
            </div>
          )}

          {message && (
            <div style={{ background: "#dcfce7", padding: "12px", marginTop: "15px", borderRadius: "6px", color: "#166534" }}>
              {message}
            </div>
          )}

          <section style={styles.cards}>
            <div style={styles.card}>
              <div>Total Projects</div>
              <div style={styles.number}>{projects.length}</div>
              <small>Registered QIP projects</small>
            </div>

            <div style={styles.card}>
              <div>Active Projects</div>
              <div style={styles.number}>{active}</div>
              <small>Currently in progress</small>
            </div>

            <div style={styles.card}>
              <div>Completed Projects</div>
              <div style={styles.number}>{completed}</div>
              <small>Successfully completed</small>
            </div>

            <div style={styles.card}>
              <div>Improvement Measures</div>
              <div style={styles.number}>0</div>
              <small>Measures being monitored</small>
            </div>
          </section>

          <section style={styles.panel}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "15px", flexWrap: "wrap" }}>
              <div>
                <h2>QIP Project Management</h2>
                <p>Projects registered in your workspace</p>
              </div>

              <button style={styles.primary} onClick={openNewProject}>
                + New QIP Project
              </button>
            </div>

            {loading ? (
              <p>Loading projects...</p>
            ) : projects.length === 0 ? (
              <p>No projects registered yet.</p>
            ) : (
              <div style={{ overflowX: "auto", marginTop: "20px" }}>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      {[
                        "Project title",
                        "Health facility",
                        "Project lead",
                        "Status",
                        "Actions",
                      ].map((heading) => (
                        <th key={heading} style={styles.cell}>
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody>
                    {projects.map((project) => (
                      <tr key={project.id}>
                        <td style={styles.cell}>
                          {project.project_title}
                        </td>
                        <td style={styles.cell}>
                          {project.health_facility}
                        </td>
                        <td style={styles.cell}>
                          {project.project_lead || "-"}
                        </td>
                        <td style={styles.cell}>
                          {project.status}
                        </td>
                        <td style={styles.cell}>
                          <button
                            style={styles.edit}
                            onClick={() => openEditProject(project)}
                            disabled={deletingProjectId !== null}
                          >
                            Edit
                          </button>

                          <button
                            style={styles.delete}
                            onClick={() => handleDelete(project)}
                            disabled={deletingProjectId !== null}
                          >
                            {deletingProjectId === project.id
                              ? "Deleting..."
                              : "Delete"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {showForm && (
            <section style={styles.panel}>
              <h2>
                {editingProjectId !== null
                  ? "Edit QIP Project"
                  : "Register New QIP Project"}
              </h2>

              <form onSubmit={handleSubmit}>
                <div style={styles.field}>
                  <label>Project title *</label>
                  <input
                    style={styles.input}
                    name="project_title"
                    value={form.project_title}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div style={styles.field}>
                  <label>Health facility *</label>
                  <input
                    style={styles.input}
                    name="health_facility"
                    value={form.health_facility}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div style={styles.field}>
                  <label>Organization</label>
                  <input
                    style={styles.input}
                    name="organization"
                    value={form.organization}
                    onChange={handleChange}
                  />
                </div>

                <div style={styles.field}>
                  <label>Problem statement</label>
                  <textarea
                    style={styles.input}
                    name="problem_statement"
                    value={form.problem_statement}
                    onChange={handleChange}
                    rows="3"
                  />
                </div>

                <div style={styles.field}>
                  <label>SMART aim</label>
                  <textarea
                    style={styles.input}
                    name="smart_aim"
                    value={form.smart_aim}
                    onChange={handleChange}
                    rows="3"
                  />
                </div>

                <div style={styles.field}>
                  <label>Target population</label>
                  <input
                    style={styles.input}
                    name="target_population"
                    value={form.target_population}
                    onChange={handleChange}
                  />
                </div>

                <div style={styles.field}>
                  <label>Project lead</label>
                  <input
                    style={styles.input}
                    name="project_lead"
                    value={form.project_lead}
                    onChange={handleChange}
                  />
                </div>

                <div style={styles.field}>
                  <label>Start date</label>
                  <input
                    style={styles.input}
                    type="date"
                    name="start_date"
                    value={form.start_date}
                    onChange={handleChange}
                  />
                </div>

                <div style={styles.field}>
                  <label>End date</label>
                  <input
                    style={styles.input}
                    type="date"
                    name="end_date"
                    value={form.end_date}
                    onChange={handleChange}
                  />
                </div>

                <div style={styles.field}>
                  <label>Status</label>
                  <select
                    style={styles.input}
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                  >
                    <option>Planning</option>
                    <option>In Progress</option>
                    <option>Completed</option>
                  </select>
                </div>

                <button
                  style={styles.primary}
                  type="submit"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingProjectId !== null
                    ? "Update Project"
                    : "Save Project"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setEditingProjectId(null);
                    setForm(emptyForm);
                  }}
                  style={{ ...styles.edit, marginLeft: "10px" }}
                >
                  Cancel
                </button>
              </form>
            </section>
          )}

          <section style={styles.panel}>
            <h2>Quality Improvement Cycle</h2>
            <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
              {[
                "01 Identify",
                "02 Analyze",
                "03 Plan",
                "04 Implement",
                "05 Evaluate",
              ].map((step) => (
                <div
                  key={step}
                  style={{
                    background: "#e8f1f8",
                    padding: "15px",
                    borderRadius: "7px",
                    fontWeight: "bold",
                  }}
                >
                  {step}
                </div>
              ))}
            </div>
          </section>

          <footer style={{ textAlign: "center", marginTop: "30px", color: "#64748b" }}>
            QIP Dashboard | Quality Improvement Management Platform
          </footer>
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;






