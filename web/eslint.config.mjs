import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Pages intentionally fetch private data on mount via the typed API client (no data-fetching
    // library in the prototype). Revisit if a query library (e.g. TanStack Query) is introduced.
    rules: { "react-hooks/set-state-in-effect": "off" },
  },
  {
    files: ["public/sw.js"],
    languageOptions: { globals: { self: "readonly", caches: "readonly", module: "readonly" } },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Vendored MediaPipe runtime (Apache-2.0), not our code
    "public/mediapipe/**",
  ]),
]);

export default eslintConfig;
