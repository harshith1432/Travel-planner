import { msg } from "../i18n";

/** Every request goes through here, so a failure can never look like a success. */

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
  /** The server could not be reached at all. */
  get isOffline() {
    return this.status === 0;
  }
}

/** A free server can need most of a minute to wake up. */
const TIMEOUT_MS = 100_000;

const readCsrfToken = () => document.cookie.match(/(?:^|; )csrf_token=([^;]*)/)?.[1];

/** The server wants this cookie's value back with every change. Any answer from it sets the cookie. */
async function csrfToken(): Promise<string> {
  if (!readCsrfToken()) await fetch("/api/health", { signal: AbortSignal.timeout(TIMEOUT_MS) });
  return readCsrfToken() ?? "";
}

export async function api<T = unknown>(path: string, method = "GET", body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: {
        ...(method === "GET" ? {} : { "X-CSRF-Token": await csrfToken() }),
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(msg("We could not reach the server. Check your connection and try again."), 0);
  }
  const data = await res.json().catch(() => null);
  if (res.ok && data !== null) return data as T;
  if (data?.error) throw new ApiError(data.error, res.status);
  // The host's own error page, for example while the server restarts.
  throw new ApiError(msg("The server is not answering right now. Please try again in a minute."), res.status >= 500 ? 0 : res.status);
}
