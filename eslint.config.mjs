import next from "eslint-config-next/core-web-vitals";
import ts from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

function restrictImports(files, regex, message, ignores = []) {
  return {
    files,
    ignores,
    rules: {
      "no-restricted-imports": ["error", { patterns: [{ regex, message }] }],
    },
  };
}

const config = [
  {
    ignores: [
      ".tools/**",
      ".playwright-mcp/**",
      "test-results/**",
      "playwright-report/**",
    ],
  },
  ...next,
  ...ts,

  restrictImports(
    ["src/server/**/*.{ts,tsx}"],
    "(^|/)(features|app)(/|$)",
    "Infrastructure cannot depend on features or routes.",
  ),
  restrictImports(
    ["src/{lib,shared}/**/*.{ts,tsx}"],
    "(^|/)(features|app|server)(/|$)|^(@neondatabase/|@upstash/|node:|next/headers)",
    "Keep shared modules safe for the browser.",
  ),
  restrictImports(
    ["src/features/**/server/**/*.{ts,tsx}"],
    "(^|/)(app|components|hooks)(/|$)",
    "Server code cannot depend on UI or routes.",
  ),
  restrictImports(
    ["src/features/**/*.{ts,tsx}"],
    "(^|/)(server|app)(/|$)|^(@neondatabase/|@upstash/|node:|next/headers)",
    "Use a client API to access the server.",
    ["src/features/**/server/**"],
  ),
  prettier,
];
export default config;
