import { expect, test } from "vitest";
import { parseEnv } from "./env";

test("parseEnv defaults, normalises and rejects", () => {
  expect(parseEnv({})).toEqual({ apiUrl: "/api" });
  expect(parseEnv({ VITE_API_URL: "" })).toEqual({ apiUrl: "/api" });
  expect(parseEnv({ VITE_API_URL: "https://api.example.com/v1/" })).toEqual({
    apiUrl: "https://api.example.com/v1",
  });
  expect(() => parseEnv({ VITE_API_URL: "api" })).toThrow("VITE_API_URL");
});
