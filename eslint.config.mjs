import next from "eslint-config-next/core-web-vitals";
import ts from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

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
  {
    files: ["src/components/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["**/lib/ai/**", "**/lib/access"],
              message: "Use the server route /api/analyze.",
            },
          ],
        },
      ],
    },
  },
  prettier,
];
export default config;
