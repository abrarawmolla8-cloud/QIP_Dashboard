import React from "react";

const stages = [
  {
    number: 1,
    title: "Project Setup",
    description: "Define the project context, improvement team, and priority problem.",
    modules: ["Project Context", "Team", "Problem Prioritization"],
  },
  {
    number: 2,
    title: "Problem Assessment",
    description: "Understand the problem, review evidence, and identify root causes.",
    modules: ["Problem Analysis", "Literature", "Root Causes"],
  },
  {
    number: 3,
    title: "Improvement Planning",
    description: "Develop the SMART aim, drivers, change ideas, and measures.",
    modules: [
      "SMART Aim",
      "Driver Diagram",
      "Change Ideas",
      "Measures",
      "Operational Definitions",
    ],
  },
  {
    number: 4,
    title: "Implementation",
    description: "Test changes through PDSA cycles and manage implementation activities.",
    modules: ["PDSA Cycles", "Action Tracker"],
  },
  {
    number: 5,
    title: "Monitoring and Reporting",
    description: "Monitor improvement over time and prepare reports.",
    modules: ["Run Charts", "Reports", "Settings"],
  },
];

export default function QIPProjectWorkspace({
  projects = [],
  selectedProjectId = "",
  onProjectChange,
  onNavigate,
}) {


  const selectedProject = projects.find(
    (project) => String(project.id) === selectedProjectId
  );

  const styles = {
    container: {
      padding: "24px",
      maxWidth: "1200px",
      margin: "0 auto",
      color: "#173b59",
    },
    header: {
      marginBottom: "24px",
    },
    subtitle: {
      color: "#64748b",
      marginTop: "6px",
      lineHeight: 1.6,
    },
    selectorCard: {
      background: "#ffffff",
      border: "1px solid #dbe4ec",
      borderRadius: "12px",
      padding: "20px",
      marginBottom: "24px",
    },
    select: {
      width: "100%",
      maxWidth: "600px",
      padding: "12px",
      border: "1px solid #cbd5e1",
      borderRadius: "7px",
      marginTop: "8px",
      fontSize: "15px",
      background: "#ffffff",
    },
    stageGrid: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
      gap: "18px",
    },
    stageCard: {
      background: "#ffffff",
      border: "1px solid #dbe4ec",
      borderRadius: "12px",
      padding: "20px",
      boxShadow: "0 2px 8px rgba(15, 23, 42, 0.04)",
    },
    stageNumber: {
      width: "34px",
      height: "34px",
      borderRadius: "50%",
      background: "#e0f2f1",
      color: "#087e8b",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontWeight: "bold",
      marginBottom: "12px",
    },
    description: {
      color: "#64748b",
      lineHeight: 1.5,
      minHeight: "48px",
    },
    moduleList: {
      display: "flex",
      flexWrap: "wrap",
      gap: "8px",
      marginTop: "16px",
    },
    moduleButton: {
      background: "#f1f5f9",
      color: "#173b59",
      border: "1px solid #dbe4ec",
      borderRadius: "6px",
      padding: "8px 11px",
      cursor: "pointer",
      fontSize: "13px",
    },
    empty: {
      background: "#ffffff",
      border: "1px solid #dbe4ec",
      borderRadius: "10px",
      padding: "24px",
      color: "#64748b",
    },
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2>QIP Project Workspace</h2>
        <p style={styles.subtitle}>
          Manage the complete quality improvement process through five
          connected stages, from project setup to monitoring and reporting.
        </p>
      </div>

      <div style={styles.selectorCard}>
        <label htmlFor="qip-workspace-project">
          <strong>Select QIP Project</strong>
        </label>
        <br />
        <select
          id="qip-workspace-project"
          style={styles.select}
          value={selectedProjectId}
          onChange={(event) => onProjectChange?.(event.target.value)}
        >
          {projects.map((project) => (
            <option key={project.id} value={String(project.id)}>
              {project.project_title} — {project.health_facility}
            </option>
          ))}
        </select>

        {selectedProject && (
          <p style={styles.subtitle}>
            <strong>Facility:</strong> {selectedProject.health_facility}
            {" | "}
            <strong>Status:</strong> {selectedProject.status || "Not specified"}
          </p>
        )}
      </div>

      {!selectedProject ? (
        <div style={styles.empty}>
          No QIP projects are available. Register a project first from the
          QIP Projects page.
        </div>
      ) : (
        <div style={styles.stageGrid}>
          {stages.map((stage) => (
            <section key={stage.number} style={styles.stageCard}>
              <div style={styles.stageNumber}>{stage.number}</div>
              <h3>{stage.title}</h3>
              <p style={styles.description}>{stage.description}</p>

              <div style={styles.moduleList}>
                {stage.modules.map((module) => (
                  <button
                    key={module}
                    type="button"
                    style={styles.moduleButton}
                    onClick={() => onNavigate && onNavigate(module)}
                  >
                    {module} →
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
