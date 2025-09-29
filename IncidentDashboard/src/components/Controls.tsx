import { useState } from "react";
import { sendCheckoutBurst, sendLatencyBurst } from "../lib/api";

export default function Controls() {
  const [busy, setBusy] = useState(false);
  const fire = (fn: () => Promise<any>) => async () => {
    try {
      setBusy(true);
      await fn();
      alert("Sent!");
    } catch (e: any) {
      alert(e?.message ?? "Error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
      <button disabled={busy} onClick={fire(() => sendCheckoutBurst(45, 10))}>
        Send Checkout Burst (45 success + 10 failure)
      </button>
      <button disabled={busy} onClick={fire(() => sendLatencyBurst(60, 1200))}>
        Send Latency Burst (60 × 1200ms)
      </button>
    </div>
  );
}
