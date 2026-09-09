import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import expo from "eslint-config-expo/flat.js";

export default defineConfig([
  { ignores: ["dist/**", "node_modules/**", "src/lib/api/generated/**"] },
  js.configs.recommended,
  ...expo,
  {
    rules: {
      "no-console": "error",
      "react-hooks/exhaustive-deps": "error",
    },
  },
  {
    files: ["tests/setup.ts"],
    rules: {
      "@typescript-eslint/no-require-imports": "off",
    },
  },
]);
