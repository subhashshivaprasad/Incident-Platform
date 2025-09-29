const BASE = import.meta.env.VITE_API_BASE ?? "http://localhost:5024";

export type Incident = {
  id: number;
  category: string;
  severity: string;
  title: string;
  summary: string;
  createdAtUtc: string;
  resolved: boolean;
};

export type EventItem = {
  id: number;
  type: string;
  value?: number | null;
  service?: string | null;
  region?: string | null;
  timestamp: string;
};

export async function getIncidents(): Promise<Incident[]> {
  const r = await fetch(`${BASE}/incidents`);
  if (!r.ok) throw new Error(`Incidents failed: ${r.status}`);
  return r.json();
}

export async function getEvents(): Promise<EventItem[]> {
  const r = await fetch(`${BASE}/events`);
  if (!r.ok) throw new Error(`Events failed: ${r.status}`);
  return r.json();
}

export async function sendEvent(body: Partial<EventItem>) {
  const r = await fetch(`${BASE}/events`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`Send event failed: ${r.status}`);
  return r.json();
}

// helpers to simulate traffic
export async function sendCheckoutBurst(success = 45, failure = 10) {
  const jobs: Promise<any>[] = [];
  for (let i = 0; i < success; i++) jobs.push(sendEvent({ type: "checkout_success", value: 1 }));
  for (let i = 0; i < failure; i++) jobs.push(sendEvent({ type: "checkout_failure", value: 1 }));
  await Promise.all(jobs);
}

export async function sendLatencyBurst(n = 60, ms = 1200) {
  await Promise.all(Array.from({ length: n }, () => sendEvent({ type: "api_latency", value: ms })));
}
