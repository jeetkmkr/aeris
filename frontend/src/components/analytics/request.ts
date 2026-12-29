import { env } from "@/config/env";
export async function request<T>(path: string, body?: unknown, token?: string): Promise<T> {
  const response = await fetch(env.apiUrl + path, {
    method: body ? "POST" : "GET",
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(30000),
  });
  const data = await response.json().catch(() => {
    throw Error("Service unavailable. Please retry.");
  });
  if (!response.ok)
    throw Error(
      response.status === 409
        ? "Room changed. Start a fresh run."
        : typeof data.detail === "string"
          ? data.detail
          : "Check the selected inputs.",
    );
  return data;
}
