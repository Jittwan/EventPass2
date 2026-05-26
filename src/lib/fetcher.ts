// Lightweight fetch wrapper used by client components.
// Throws on non-2xx so React Query can detect failures.
export class FetchError extends Error {
  constructor(public status: number, message: string, public body?: unknown) {
    super(message);
  }
}

type FetcherOptions = Omit<RequestInit, "body"> & { body?: unknown };

export async function fetcher<T = unknown>(
  url: string,
  options: FetcherOptions = {},
): Promise<T> {
  const { body, headers, ...rest } = options;

  const res = await fetch(url, {
    ...rest,
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const isJson = res.headers.get("content-type")?.includes("application/json");
  const data = isJson ? await res.json() : await res.text();

  if (!res.ok) {
    const message =
      (typeof data === "object" && data && "error" in data && String(data.error)) ||
      `Request failed with status ${res.status}`;
    throw new FetchError(res.status, message, data);
  }
  return data as T;
}

export const api = {
  get: <T,>(url: string) => fetcher<T>(url),
  post: <T,>(url: string, body: unknown) => fetcher<T>(url, { method: "POST", body }),
  patch: <T,>(url: string, body: unknown) => fetcher<T>(url, { method: "PATCH", body }),
  put: <T,>(url: string, body: unknown) => fetcher<T>(url, { method: "PUT", body }),
  delete: <T,>(url: string) => fetcher<T>(url, { method: "DELETE" }),
};
