import { useEffect, useState } from "react";
import { api } from "./api";
import { ackIncident, resolveIncident } from "./lib/incidents";


type Event = {
  id: number;
  type: string;
  value?: number;            // <-- made optional for non-latency events
  service?: string | null;
  region?: string | null;
  timestamp: string;
};

type Incident = {
  id: string;
  createdAtUtc: string;
  severity: string;
  category: string;
  title: string;
  summary: string;
  acknowledged: boolean;
  resolved: boolean;
};

export default function App() {
  const [events, setEvents] = useState<Event[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [successCount, setSuccessCount] = useState(30);
  const [failureCount, setFailureCount] = useState(15);
  const [latencyCount, setLatencyCount] = useState(60);  // <-- NEW
  const [latencyMs, setLatencyMs] = useState(1200);      // <-- NEW
  const [loading, setLoading] = useState(false);

  const loadAll = async () => {
    const [e, i] = await Promise.all([
      api.get<Event[]>("/events"),
      api.get<Incident[]>("/incidents")
    ]);
    setEvents(e.data);
    setIncidents(i.data);
  };

  useEffect(() => {
    loadAll();
    const t = setInterval(loadAll, 4000); // auto-refresh every 4s
    return () => clearInterval(t);
  }, []);

  const sendEvent = async (type: string, value?: number) =>
    api.post("/events", value === undefined ? { type } : { type, value });

  const sendMany = async (type: string, n: number, value?: number) => {
    setLoading(true);
    try {
      const jobs = Array.from({ length: n }, () => sendEvent(type, value));
      await Promise.all(jobs);
      await loadAll();
    } finally {
      setLoading(false);
    }
  };

  const sendBurst = async () => {
    setLoading(true);
    try {
      const nowSuccess = Array.from({ length: 40 }, () => sendEvent("checkout_success", 1));
      const nowFailure = Array.from({ length: 10 }, () => sendEvent("checkout_failure", 1));
      await Promise.all([...nowSuccess, ...nowFailure]);
      await loadAll();
    } finally {
      setLoading(false);
    }
  };
   async function onAck(id: string) {
  await ackIncident(id);
  await loadAll();
}

async function onResolve(id: string) {
  await resolveIncident(id);
  await loadAll();
}


  // NEW: latency burst (triggers Redis-based rule when avg > 1000ms with >= 50 samples)
  const sendLatencyBurst = async () => {
    await sendMany("api_latency", latencyCount, latencyMs);
  };

  return (
    <div style={{ padding: 20, fontFamily: "Inter, system-ui, sans-serif" }}>
      <h2>Incident Dashboard (Dev)</h2>

      <div style={{ display: "flex", gap: 16, alignItems: "center", marginBottom: 16, flexWrap: "wrap" }}>
        {/* Checkout controls */}
        <div>
          <label>Successes: </label>
          <input
            type="number"
            value={successCount}
            onChange={(e) => setSuccessCount(Number(e.target.value))}
            style={{ width: 80 }}
          />
          <button disabled={loading} onClick={() => sendMany("checkout_success", successCount, 1)} style={{ marginLeft: 8 }}>
            Send Success x{successCount}
          </button>
        </div>

        <div>
          <label>Failures: </label>
          <input
            type="number"
            value={failureCount}
            onChange={(e) => setFailureCount(Number(e.target.value))}
            style={{ width: 80 }}
          />
          <button disabled={loading} onClick={() => sendMany("checkout_failure", failureCount, 1)} style={{ marginLeft: 8 }}>
            Send Failure x{failureCount}
          </button>
        </div>

        <button disabled={loading} onClick={sendBurst}>
          Send Burst (40 success + 10 failure)
        </button>

        {/* NEW: Latency controls */}
        <div style={{ marginLeft: 8 }}>
          <label>Latency N: </label>
          <input
            type="number"
            value={latencyCount}
            onChange={(e) => setLatencyCount(Number(e.target.value))}
            style={{ width: 80, marginRight: 8 }}
          />
          <label>Avg ms: </label>
          <input
            type="number"
            value={latencyMs}
            onChange={(e) => setLatencyMs(Number(e.target.value))}
            style={{ width: 90 }}
          />
          <button disabled={loading} onClick={sendLatencyBurst} style={{ marginLeft: 8 }}>
            Send Latency x{latencyCount} @ {latencyMs}ms
          </button>
        </div>

        <button disabled={loading} onClick={loadAll}>
          Refresh
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        <section>
          <h3>Events ({events.length})</h3>
          <div style={{ maxHeight: 350, overflow: "auto", border: "1px solid #ddd" }}>
            <table width="100%" cellPadding={6} style={{ color: "white" }}>
              <thead style={{ position: "sticky", top: 0, background: "#333", color: "white" }}>
                <tr>
                  <th>Type</th>
                  <th>Value</th>
                  <th>Service</th>
                  <th>Region</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {[...events].reverse().map(e => (
                  <tr key={e.id}>
                    <td>{e.type}</td>
                    <td>{e.value ?? "-"}</td>
                    <td>{e.service ?? "-"}</td>
                    <td>{e.region ?? "-"}</td>
                    <td>{new Date(e.timestamp).toLocaleTimeString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h3>Incidents ({incidents.length})</h3>
          <div style={{ maxHeight: 350, overflow: "auto", border: "1px solid #ddd" }}>
            <table width="100%" cellPadding={6}>
              <thead style={{ position: "sticky", top: 0, background: "#333", color: "white"}}>
                <tr>
                  <th>When</th>
                  <th>Severity</th>
                  <th>Category</th>
                  <th>Title</th>
                  <th>Actions</th>   {/* 👈 New column for Ack/Resolve buttons */}
                </tr>
              </thead>
              <tbody>
                {incidents.map(i => (
                  <tr key={i.id}>
                    <td>{new Date(i.createdAtUtc).toLocaleTimeString()}</td>
                    <td>{i.severity}</td>
                    <td>{i.category}</td>
                    <td title={i.summary}>{i.title}</td>
                    <td>
                      {!i.acknowledged && (
                        <button onClick={() => onAck(i.id)}>Ack</button>
                      )}
                      {!i.resolved && (
                        <button onClick={() => onResolve(i.id)} style={{ marginLeft: 8 }}>
                          Resolve
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
