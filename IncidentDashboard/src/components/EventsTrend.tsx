import { useEffect, useMemo, useState } from "react";
import { getEvents, type EventItem } from "../lib/api";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

function toMinute(ts: string) {
  const d = new Date(ts);
  d.setSeconds(0, 0);
  return d.toISOString().slice(11, 16); // HH:mm
}

export default function EventsTrend() {
  const [rows, setRows] = useState<EventItem[]>([]);

  useEffect(() => {
    getEvents().then(setRows).catch(() => setRows([]));
    const t = setInterval(() => getEvents().then(setRows).catch(() => {}), 5000);
    return () => clearInterval(t);
  }, []);

  const data = useMemo(() => {
    const buckets = new Map<string, { minute: string; success: number; failure: number; latency: number }>();
    for (const e of rows) {
      const m = toMinute(e.timestamp);
      const curr = buckets.get(m) ?? { minute: m, success: 0, failure: 0, latency: 0 };
      if (e.type === "checkout_success") curr.success += 1;
      else if (e.type === "checkout_failure") curr.failure += 1;
      else if (e.type === "api_latency") curr.latency += e.value ?? 0;
      buckets.set(m, curr);
    }
    return Array.from(buckets.values()).sort((a, b) => a.minute.localeCompare(b.minute));
  }, [rows]);

  return (
    <div style={{ height: 280 }}>
      <ResponsiveContainer>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="minute" />
          <YAxis />
          <Tooltip />
          <Line type="monotone" dataKey="success" dot={false} />
          <Line type="monotone" dataKey="failure" dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
