import { useMemo, useState } from "react";

const API = `http://${window.location.hostname}:8000/api/qip/projects`;

const MODULE_BY_SECTION = {
  "metadata": "project-context",
  "organization": "project-context",
  "smart aim": "project-context",
  "team": "team",
  "problems": "problem-prioritization",
  "literature": "literature",
  "root causes (rca)": "root-causes",
  "drivers": "driver-diagram",
  "change ideas": "change-ideas",
  "measures": "measures",
  "operational definitions": "operational-definitions",
  "pdsa cycles": "pdsa-cycles",
  "action tracker": "action-tracker",
  "run chart / spc": "run-charts",
};

function parseCSV(text) {
  const rows = [];
  let row = [];
  let value = "";
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];

    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        value += '"';
        i++;
      } else if (char === '"') {
        quoted = false;
      } else {
        value += char;
      }
    } else if (char === '"' && value.length === 0) {
      quoted = true;
    } else if (char === ",") {
      row.push(value);
      value = "";
    } else if (char === "\n") {
      row.push(value.replace(/\r$/, ""));
      rows.push(row);
      row = [];
      value = "";
    } else {
      value += char;
    }
  }

  if (value.length || row.length) {
    row.push(value.replace(/\r$/, ""));
    rows.push(row);
  }

  if (!rows.length) throw new Error("The CSV file is empty.");

  const headers = rows.shift().map((h) => h.replace(/^\uFEFF/, "").trim());
  const normalized = headers.map((h) => h.toLowerCase().replace(/\s+/g, " "));

  const findColumn = (terms) =>
    normalized.findIndex((h) => terms.some((term) => h === term));

  const sectionIndex = findColumn(["section"]);
  const itemIndex = findColumn(["item / key", "item/key", "item"]);
  const fieldIndex = findColumn(["field / column", "field/column", "field"]);
  const valueIndex = findColumn(["value"]);

  if ([sectionIndex, itemIndex, fieldIndex, valueIndex].some((i) => i < 0)) {
    throw new Error(
      "CSV headers must include Section, Item / Key, Field / Column, and Value."
    );
  }

  const dataRows = rows.filter((r) => r.some((v) => String(v ?? "").trim() !== ""));
  const groups = new Map();

  dataRows.forEach((cells, index) => {
    const section = String(cells[sectionIndex] ?? "").trim() || "Unspecified";
    const item = String(cells[itemIndex] ?? "").trim() || `Record ${index + 1}`;
    const field = String(cells[fieldIndex] ?? "").trim() || "value";
    const cellValue = String(cells[valueIndex] ?? "");
    const key = `${section}\u0000${item}`;

    if (!groups.has(key)) {
      groups.set(key, { section, item, fields: {} });
    }

    const fields = groups.get(key).fields;

    if (Object.prototype.hasOwnProperty.call(fields, field)) {
      if (!Array.isArray(fields[field])) fields[field] = [fields[field]];
      fields[field].push(cellValue);
    } else {
      fields[field] = cellValue;
    }
  });

  return {
    rowCount: dataRows.length,
    groups: Array.from(groups.values()),
  };
}

function getField(group, names) {
  if (!group) return "";
  const wanted = names.map((n) => n.toLowerCase());

  for (const [key, value] of Object.entries(group.fields)) {
    if (wanted.includes(key.toLowerCase())) {
      return Array.isArray(value) ? value[0] : value;
    }
  }

  return "";
}

export default function CSVImport({ projects = [], onProjectsReload }) {
  const [fileName, setFileName] = useState("");
  const [parsed, setParsed] = useState(null);
  const [selectedProject, setSelectedProject] = useState("new");
  const [newTitle, setNewTitle] = useState("");
  const [newFacility, setNewFacility] = useState("");
  const [newOrganization, setNewOrganization] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const sectionCounts = useMemo(() => {
    if (!parsed) return [];
    const counts = {};

    parsed.groups.forEach((group) => {
      counts[group.section] = (counts[group.section] || 0) + 1;
    });

    return Object.entries(counts).sort((a, b) => a[0].localeCompare(b[0]));
  }, [parsed]);

  async function handleFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    setError("");
    setMessage("");
    setParsed(null);
    setFileName(file.name);

    try {
      if (!file.name.toLowerCase().endsWith(".csv")) {
        throw new Error("Please select a CSV file.");
      }

      const result = parseCSV(await file.text());

      if (!result.groups.length) {
        throw new Error("No data records were found in this CSV.");
      }

      if (result.groups.length > 2000) {
        throw new Error("This file exceeds the 2,000-record import limit.");
      }

      const metadata = result.groups.find((g) =>
        g.section.toLowerCase().includes("metadata")
      );
      const facility = result.groups.find((g) =>
        g.section.toLowerCase().includes("organization")
      );

      setNewTitle(
        getField(metadata, ["title", "project_title", "project title"]) ||
          file.name.replace(/\.csv$/i, "")
      );
      setNewFacility(
        getField(facility, ["name", "facility", "facility_name"]) || ""
      );
      setNewOrganization(
        getField(facility, ["organization", "organization_name"]) || ""
      );

      setParsed(result);
      setSelectedProject("new");
    } catch (err) {
      setError(err.message || "Could not read the CSV file.");
    }
  }

  async function handleImport() {
    if (!parsed) {
      setError("Please select and preview a CSV file first.");
      return;
    }

    if (selectedProject === "new" && (!newTitle.trim() || !newFacility.trim())) {
      setError("Enter a project title and health facility for the new project.");
      return;
    }

    setBusy(true);
    setError("");
    setMessage("");

    let createdProject = false;

    try {
      let projectId = Number(selectedProject);

      if (selectedProject === "new") {
        const createResponse = await fetch(API, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            project_title: newTitle.trim(),
            health_facility: newFacility.trim(),
            organization: newOrganization.trim() || null,
            status: "Planning",
          }),
        });

        if (!createResponse.ok) {
          const details = await createResponse.json();
          throw new Error(details.detail || "Could not create the sample project.");
        }

        const created = await createResponse.json();
        projectId = created.id;
        createdProject = true;
      }

      const items = parsed.groups.map((group) => ({
        module_key:
          MODULE_BY_SECTION[group.section.toLowerCase()] || "project-context",
        title: `${group.section}: ${group.item}`.slice(0, 300),
        source_section: group.section,
        source_item: group.item,
        content: {
          ...group.fields,
          source_section: group.section,
          source_item_key: group.item,
          source_fields: { ...group.fields },
        },
      }));

      const importId = `${fileName}-${parsed.rowCount}-${parsed.groups.length}`;

      const response = await fetch(`${API}/${projectId}/imports/csv`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ import_id: importId, items }),
      });

      if (!response.ok) {
        const details = await response.json();
        throw new Error(
          (createdProject ? "Project created, but import failed: " : "") +
          (details.detail || "CSV import failed.")
        );
      }

      const result = await response.json();

      if (result.duplicate) {
        setMessage("This CSV has already been imported into the selected project.");
      } else {
        setMessage(
          `Successfully imported ${result.imported} grouped records into project ID ${projectId}.`
        );
      }

      if (onProjectsReload) await onProjectsReload();
    } catch (err) {
      setError(err.message || "Import failed.");
    } finally {
      setBusy(false);
    }
  }

  const card = {
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "10px",
    padding: "18px",
    marginBottom: "16px",
  };

  const fieldStyle = {
    display: "block",
    width: "100%",
    boxSizing: "border-box",
    padding: "10px",
    border: "1px solid #cbd5e1",
    borderRadius: "6px",
    marginTop: "6px",
    background: "#fff",
  };

  return (
    <div style={{ maxWidth: "1100px" }}>
      <div style={{ color: "#64748b", fontSize: "13px" }}>
        Workspace / Data Management / CSV Import
      </div>

      <h1>CSV Data Import</h1>
      <p style={{ color: "#64748b" }}>
        Import structured quality improvement project information into the
        appropriate dashboard modules.
      </p>

      <div style={card}>
        <h3>1. Select CSV file</h3>
        <input
          type="file"
          accept=".csv,text/csv"
          onChange={handleFile}
          style={{ ...fieldStyle, padding: "12px" }}
        />
        {fileName && (
          <p style={{ color: "#475569", fontSize: "13px" }}>
            Selected file: <strong>{fileName}</strong>
          </p>
        )}
      </div>

      {parsed && (
        <>
          <div style={card}>
            <h3>2. Import preview</h3>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))",
                gap: "12px",
              }}
            >
              <div>
                <strong style={{ fontSize: "25px", color: "#087e8b" }}>
                  {parsed.rowCount}
                </strong>
                <div>CSV data rows</div>
              </div>
              <div>
                <strong style={{ fontSize: "25px", color: "#087e8b" }}>
                  {parsed.groups.length}
                </strong>
                <div>Grouped records</div>
              </div>
              <div>
                <strong style={{ fontSize: "25px", color: "#087e8b" }}>
                  {sectionCounts.length}
                </strong>
                <div>CSV sections</div>
              </div>
            </div>

            <h4>Records by section</h4>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ background: "#f1f5f9", textAlign: "left" }}>
                    <th style={{ padding: "9px" }}>Section</th>
                    <th style={{ padding: "9px" }}>Grouped records</th>
                    <th style={{ padding: "9px" }}>Destination module</th>
                  </tr>
                </thead>
                <tbody>
                  {sectionCounts.map(([section, count]) => (
                    <tr key={section}>
                      <td style={{ padding: "9px", borderBottom: "1px solid #e2e8f0" }}>
                        {section}
                      </td>
                      <td style={{ padding: "9px", borderBottom: "1px solid #e2e8f0" }}>
                        {count}
                      </td>
                      <td style={{ padding: "9px", borderBottom: "1px solid #e2e8f0" }}>
                        {MODULE_BY_SECTION[section.toLowerCase()] || "Project Context"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p style={{ color: "#64748b", fontSize: "13px" }}>
              Original field names and values will be retained in each imported
              record, including fields not yet displayed in the dashboard.
            </p>
          </div>

          <div style={card}>
            <h3>3. Choose destination project</h3>
            <label>
              Destination
              <select
                value={selectedProject}
                onChange={(e) => setSelectedProject(e.target.value)}
                style={fieldStyle}
              >
                <option value="new">Create a new sample project (recommended)</option>
                {projects.map((project) => (
                  <option key={project.id} value={String(project.id)}>
                    {project.project_title} — {project.health_facility}
                  </option>
                ))}
              </select>
            </label>

            {selectedProject === "new" && (
              <div style={{ marginTop: "16px" }}>
                <label>
                  Project title *
                  <input
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    style={fieldStyle}
                  />
                </label>
                <label style={{ display: "block", marginTop: "12px" }}>
                  Health facility *
                  <input
                    value={newFacility}
                    onChange={(e) => setNewFacility(e.target.value)}
                    placeholder="Enter health facility name"
                    style={fieldStyle}
                  />
                </label>
                <label style={{ display: "block", marginTop: "12px" }}>
                  Organization
                  <input
                    value={newOrganization}
                    onChange={(e) => setNewOrganization(e.target.value)}
                    style={fieldStyle}
                  />
                </label>
              </div>
            )}

            <p style={{ color: "#64748b", fontSize: "13px" }}>
              A new sample project is selected by default. Your existing QIP
              projects will not be changed unless you explicitly select one.
            </p>

            <button
              type="button"
              disabled={busy || !parsed}
              onClick={handleImport}
              style={{
                background: busy ? "#94a3b8" : "#087e8b",
                color: "#fff",
                border: 0,
                borderRadius: "7px",
                padding: "12px 22px",
                cursor: busy ? "not-allowed" : "pointer",
                fontWeight: "bold",
                marginTop: "8px",
              }}
            >
              {busy ? "Importing..." : "Import CSV records"}
            </button>
          </div>
        </>
      )}

      {error && (
        <div style={{ ...card, color: "#b91c1c", borderColor: "#fecaca" }}>
          {error}
        </div>
      )}

      {message && (
        <div style={{ ...card, color: "#166534", borderColor: "#bbf7d0" }}>
          {message}
        </div>
      )}
    </div>
  );
}
