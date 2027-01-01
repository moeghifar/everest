/** Parses the VITE_* variables once, so the rest of the app reads typed values, not strings. */
export function parseEnv(raw: Pick<ImportMetaEnv, "VITE_API_URL">) {
  const apiUrl = raw.VITE_API_URL || "/api";
  if (!/^(\/|https?:\/\/)/.test(apiUrl)) {
    throw new Error(
      `VITE_API_URL must be a path ("/api") or an http(s) URL, got "${apiUrl}". See .env.example.`,
    );
  }
  return { apiUrl: apiUrl.replace(/\/+$/, "") };
}

// Evaluated when main.ts imports this module: a bad value stops the app at startup.
export const env = parseEnv(import.meta.env);

/** The path the app is served under (Vite's `base`), for the router. */
export const baseUrl = import.meta.env.BASE_URL;
