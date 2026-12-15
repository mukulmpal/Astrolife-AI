import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    // Local chart experiments are private. Keep tracked checks in lint.
    "scratch/*.ts",
    "!scratch/check_medical.ts",
    "!scratch/test_aspects.ts",
    "!scratch/test_dasha.ts",
    "!scratch/test_gem.ts",
    "!scratch/test_user_points.ts",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
