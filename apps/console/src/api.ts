import { type MaybeRefOrGetter, onScopeDispose, shallowRef, toValue, watch } from "vue";
import { env } from "./env";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** The one place the app talks to the backend: `getJson("invoices/INV-2041")`. */
export async function getJson<T>(
  path: string,
  signal?: AbortSignal,
  base = env.apiUrl,
): Promise<T> {
  const response = await fetch(`${base}/${path}.json`, {
    signal,
    headers: { accept: "application/json" },
  });
  // A static host with an SPA fallback answers a missing file with index.html and a 200.
  const json = response.headers.get("content-type")?.includes("json");
  if (response.status === 404 || (response.ok && !json)) throw new ApiError(404, "Not found");
  if (!response.ok)
    throw new ApiError(response.status, `${response.status} ${response.statusText}`.trim());
  return response.json();
}

export type Resource<T> =
  | { status: "loading" }
  | { status: "error"; message: string; notFound: boolean }
  | { status: "ready"; data: T };

/** Request state owned by a view: reloads when the path changes, aborts when the view goes away.
 *  A `null` path means there is nothing to ask for yet. */
export function useResource<T>(path: MaybeRefOrGetter<string | null>) {
  const state = shallowRef<Resource<T>>({ status: "loading" });
  let controller: AbortController | undefined;

  async function reload() {
    controller?.abort();
    controller = new AbortController();
    const { signal } = controller;
    const target = toValue(path);
    state.value = { status: "loading" };
    if (target === null) return;
    try {
      state.value = { status: "ready", data: await getJson<T>(target, signal) };
    } catch (error) {
      // An aborted request belongs to a view that is gone or a load that was superseded.
      if (signal.aborted) return;
      state.value = {
        status: "error",
        message: error instanceof Error ? error.message : String(error),
        notFound: error instanceof ApiError && error.status === 404,
      };
    }
  }

  watch(() => toValue(path), reload, { immediate: true });
  onScopeDispose(() => controller?.abort());
  return { state, reload };
}
