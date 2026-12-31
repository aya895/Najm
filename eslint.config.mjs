import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Local UI state is intentionally synced from server props / async fetches in several
      // interactive panels (hydration-safe forms, optimistic toggles, media queries). The React
      // Compiler lint rule flags that standard external-store pattern as an error.
      "react-hooks/set-state-in-effect": "off",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Tooling / editor assets that are not part of the application bundle.
    ".opencode/**",
    ".github/**",
    "supabase/**",
    "public/**",
  ]),
]);

export default eslintConfig;
