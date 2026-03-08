import { useState, useEffect } from "react";

const API = "http://localhost:8000";

export default function App() {
  const [form, setForm]       = useState({ name: "", email: "", message: "" });
  const [entries, setEntries] = useState([]);
  const [status, setStatus]   = useState(null); // {type: "success"|"error", text}
  const [loading, setLoading] = useState(false);

  // ── fetch all entries on mount ─────────────────────────────────────────────
  useEffect(() => { fetchEntries(); }, []);

  async function fetchEntries() {
    try {
      const res = await fetch(`${API}/entries`);
      const data = await res.json();
      setEntries(data);
    } catch {
      // backend might not be running in preview – ignore
    }
  }

  // ── submit ─────────────────────────────────────────────────────────────────
  async function handleSubmit() {
    if (!form.name || !form.email || !form.message) {
      setStatus({ type: "error", text: "All fields are required." });
      return;
    }
    setLoading(true);
    setStatus(null);
    try {
      const res = await fetch(`${API}/entries`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify(form),
      });
      if (!res.ok) throw new Error(await res.text());
      const saved = await res.json();
      setEntries([saved, ...entries]);
      setForm({ name: "", email: "", message: "" });
      setStatus({ type: "success", text: "Entry saved successfully!" });
    } catch (e) {
      setStatus({ type: "error", text: `Error: ${e.message}` });
    } finally {
      setLoading(false);
    }
  }

  // ── delete ─────────────────────────────────────────────────────────────────
  async function handleDelete(id) {
    try {
      await fetch(`${API}/entries/${id}`, { method: "DELETE" });
      setEntries(entries.filter(e => e.id !== id));
    } catch (e) {
      setStatus({ type: "error", text: `Delete failed: ${e.message}` });
    }
  }

  const field = (key, label, type = "text", rows) => (
    <div style={styles.fieldWrap}>
      <label style={styles.label}>{label}</label>
      {rows ? (
        <textarea
          rows={rows}
          style={{ ...styles.input, resize: "vertical" }}
          value={form[key]}
          placeholder={`Enter ${label.toLowerCase()}…`}
          onChange={e => setForm({ ...form, [key]: e.target.value })}
        />
      ) : (
        <input
          type={type}
          style={styles.input}
          value={form[key]}
          placeholder={`Enter ${label.toLowerCase()}…`}
          onChange={e => setForm({ ...form, [key]: e.target.value })}
          onKeyDown={e => e.key === "Enter" && !rows && handleSubmit()}
        />
      )}
    </div>
  );

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        {/* Header */}
        <div style={styles.header}>
          <div style={styles.dot} />
          <h1 style={styles.title}>Submit Entry</h1>
          <p style={styles.sub}>Saved to PostgreSQL via FastAPI</p>
        </div>

        {/* Form */}
        <div style={styles.form}>
          {field("name",    "Name")}
          {field("email",   "Email", "email")}
          {field("message", "Message", "text", 4)}

          {/* Status banner */}
          {status && (
            <div style={{ ...styles.banner, background: status.type === "success" ? "#e6f4ea" : "#fce8e6", color: status.type === "success" ? "#1e7e34" : "#c0392b" }}>
              {status.text}
            </div>
          )}

          <button style={{ ...styles.btn, opacity: loading ? 0.7 : 1 }} onClick={handleSubmit} disabled={loading}>
            {loading ? "Saving…" : "Save Entry"}
          </button>
        </div>
      </div>

      {/* Entries table */}
      {entries.length > 0 && (
        <div style={styles.tableCard}>
          <h2 style={styles.tableTitle}>Saved Entries <span style={styles.badge}>{entries.length}</span></h2>
          <div style={{ overflowX: "auto" }}>
            <table style={styles.table}>
              <thead>
                <tr>
                  {["ID", "Name", "Email", "Message", "Created At", ""].map(h => (
                    <th key={h} style={styles.th}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {entries.map((e, i) => (
                  <tr key={e.id} style={{ background: i % 2 === 0 ? "#fff" : "#f9f9fb" }}>
                    <td style={styles.td}>{e.id}</td>
                    <td style={styles.td}>{e.name}</td>
                    <td style={styles.td}>{e.email}</td>
                    <td style={{ ...styles.td, maxWidth: 200 }}>{e.message}</td>
                    <td style={{ ...styles.td, whiteSpace: "nowrap", color: "#888", fontSize: 12 }}>
                      {new Date(e.created_at).toLocaleString()}
                    </td>
                    <td style={styles.td}>
                      <button style={styles.delBtn} onClick={() => handleDelete(e.id)}>✕</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ── styles ─────────────────────────────────────────────────────────────────────
const styles = {
  page:       { minHeight: "100vh", background: "#f0f2f5", display: "flex", flexDirection: "column", alignItems: "center", padding: "40px 16px", fontFamily: "'Segoe UI', sans-serif" },
  card:       { width: "100%", maxWidth: 480, background: "#fff", borderRadius: 12, boxShadow: "0 4px 24px rgba(0,0,0,0.08)", overflow: "hidden", marginBottom: 32 },
  header:     { background: "#4F46E5", padding: "28px 32px 24px", position: "relative" },
  dot:        { width: 48, height: 48, borderRadius: "50%", background: "rgba(255,255,255,0.15)", position: "absolute", top: 20, right: 28 },
  title:      { color: "#fff", fontSize: 22, fontWeight: 700, margin: 0 },
  sub:        { color: "rgba(255,255,255,0.7)", fontSize: 13, marginTop: 4 },
  form:       { padding: "28px 32px 32px" },
  fieldWrap:  { marginBottom: 18 },
  label:      { display: "block", fontSize: 13, fontWeight: 600, color: "#374151", marginBottom: 6 },
  input:      { width: "100%", padding: "10px 14px", border: "1.5px solid #e5e7eb", borderRadius: 8, fontSize: 14, color: "#111", outline: "none", fontFamily: "inherit", boxSizing: "border-box", transition: "border-color 0.2s" },
  banner:     { padding: "10px 14px", borderRadius: 8, fontSize: 13, marginBottom: 16, fontWeight: 500 },
  btn:        { width: "100%", padding: "12px", background: "#4F46E5", color: "#fff", border: "none", borderRadius: 8, fontSize: 15, fontWeight: 600, cursor: "pointer", transition: "background 0.2s" },
  tableCard:  { width: "100%", maxWidth: 900, background: "#fff", borderRadius: 12, boxShadow: "0 4px 24px rgba(0,0,0,0.07)", padding: "24px 28px" },
  tableTitle: { fontSize: 17, fontWeight: 700, color: "#111", marginBottom: 16, display: "flex", alignItems: "center", gap: 10 },
  badge:      { background: "#4F46E5", color: "#fff", fontSize: 12, padding: "2px 8px", borderRadius: 20, fontWeight: 600 },
  table:      { width: "100%", borderCollapse: "collapse", fontSize: 14 },
  th:         { textAlign: "left", padding: "10px 12px", background: "#f3f4f6", color: "#6b7280", fontSize: 12, fontWeight: 600, letterSpacing: "0.5px", textTransform: "uppercase", borderBottom: "1px solid #e5e7eb" },
  td:         { padding: "11px 12px", color: "#374151", borderBottom: "1px solid #f3f4f6", verticalAlign: "top" },
  delBtn:     { background: "none", border: "1px solid #fca5a5", color: "#ef4444", borderRadius: 6, padding: "3px 8px", cursor: "pointer", fontSize: 12, fontWeight: 700 },
};
