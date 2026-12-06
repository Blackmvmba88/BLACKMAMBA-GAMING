import js from "@eslint/js";
import tseslint from "typescript-eslint";
import hooks from "eslint-plugin-react-hooks";

export default tseslint.config(
  { ignores: ["dist", "playwright-report", "test-results"] },
  js.configs.recommended,
  { files: ["server/**/*.mjs"], languageOptions: { globals: { Buffer: "readonly", URL: "readonly",
    process: "readonly", performance: "readonly", setInterval: "readonly", console: "readonly" } } },
  tseslint.configs.recommended,
  { files: ["src/**/*.tsx"], plugins: { "react-hooks": hooks }, rules: {
    "react-hooks/rules-of-hooks": "error", "react-hooks/exhaustive-deps": "error"
  } },
);
