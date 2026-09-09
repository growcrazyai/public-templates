import js from "@eslint/js";

export default [
  { ignores: ["dist/**", "node_modules/**", "src/**", "tests/**", "**/*.ts", "**/*.tsx"] },
  js.configs.recommended,
  {
    files: ["**/*.{js,mjs,cjs}"],
    languageOptions: {
      parserOptions: { ecmaVersion: "latest", sourceType: "module" },
      globals: { Buffer: "readonly", process: "readonly", URL: "readonly" },
    },
  },
];
