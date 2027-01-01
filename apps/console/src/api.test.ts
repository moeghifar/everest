import { afterEach, expect, test, vi } from "vitest";
import { ApiError, getJson } from "./api";

const respond = (body: string, init: ResponseInit & { type?: string } = {}) =>
  vi.fn(
    async () =>
      new Response(body, { ...init, headers: { "content-type": init.type ?? "application/json" } }),
  );

afterEach(() => vi.unstubAllGlobals());

test("getJson builds the URL, parses JSON and passes the signal", async () => {
  const fetch = respond('{"ok":true}');
  vi.stubGlobal("fetch", fetch);
  const { signal } = new AbortController();
  expect(await getJson("invoices/INV-1", signal, "/api")).toEqual({ ok: true });
  expect(fetch).toHaveBeenCalledWith("/api/invoices/INV-1.json", {
    signal,
    headers: { accept: "application/json" },
  });
});

test("getJson turns a 404, an HTML fallback and a server error into ApiError", async () => {
  vi.stubGlobal("fetch", respond("", { status: 404 }));
  await expect(getJson("x", undefined, "/api")).rejects.toMatchObject({ status: 404 });
  vi.stubGlobal("fetch", respond("<!doctype html>", { type: "text/html" }));
  await expect(getJson("x", undefined, "/api")).rejects.toMatchObject({ status: 404 });
  vi.stubGlobal("fetch", respond("", { status: 503, statusText: "Service Unavailable" }));
  await expect(getJson("x", undefined, "/api")).rejects.toBeInstanceOf(ApiError);
  await expect(getJson("x", undefined, "/api")).rejects.toThrow("503 Service Unavailable");
});
