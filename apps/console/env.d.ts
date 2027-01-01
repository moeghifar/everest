/// <reference types="vite/client" />

// Every VITE_* variable the app reads is declared here and parsed in src/env.ts.
interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
}

// A CSS-only package: nothing to type, the import is for its side effect.
declare module "@repo/style";
