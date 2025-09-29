import { useEffect, useState } from "react";
import { getIncidents, type Incident } from "../lib/api";

function severityColor(s: string) {
  return s === "P1" ? "#ef4444" : s === "P2" ? "#f59e0b" : "#10b981";
}

export default function IncidentsTable() {
  const [data, setData] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    try {
      setLoading(true);
      setData(await getIncidents());
      setError(null);
    } catch (e: any) {
      setError(e?.message ?? "Failed to load");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    const t = setInterval(load, 5000); // auto-refresh every 5s
    return () => clearInterval(t);
  }, []);

  if (loading) return <div>Loading incidents…</div>;
  if (error) return <div style={{ color: "crimson" }}>{error}</div>;
  if (data.length === 0) return <div>No incidents yet.</div>;

  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ textAlign: "left", borderBottom: "1px solid #e5e7eb" }}>
            <th>Created (UTC)</th>
            <th>Severity</th>
            <th>Category</th>
            <th>Title</th>
            <th>Summary</th>
          </tr>
        </thead>
        <tbody>
          {data.map((i) => (
            <tr key={i.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
              <td style={{ padding: "8px 4px", whiteSpace: "nowrap" }}>
                {new Date(i.createdAtUtc).toISOString().replace("T", " ").slice(0, 19)}
              </td>
              <td style={{ padding: "8px 4px", fontWeight: 700, color: severityColor(i.severity) }}>
                {i.severity}
              </td>
              <td style={{ padding: "8px 4px" }}>{i.category}</td>
              <td style={{ padding: "8px 4px" }}>{i.title}</td>
              <td style={{ padding: "8px 4px", color: "#475569" }}>{i.summary}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
