// src/lib/incidents.ts
// src/lib/incidents.ts
import { api } from "../api"; // axios client in src/api.ts

// Keep id flexible; your API can use number or string
export async function ackIncident(id: number | string) {
  const { data } = await api.post(`/incidents/${id}/ack`);
  return data;
}

export async function resolveIncident(id: number | string) {
  const { data } = await api.post(`/incidents/${id}/resolve`);
  return data;
}

// debug: confirm this module actually loads
console.log("incidents.ts loaded, exports:", { ackIncident, resolveIncident });
