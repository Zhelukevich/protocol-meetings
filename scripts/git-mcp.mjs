import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const binary = join(
  root,
  ".tools",
  "bin",
  process.platform === "win32" ? "uvx.exe" : "uvx",
);
const child = spawn(
  existsSync(binary) ? binary : "uvx",
  [
    "--python",
    "3.13",
    "mcp-server-git@2026.12.18",
    "--repository",
    root,
    ...process.argv.slice(2),
  ],
  { cwd: root, stdio: "inherit", windowsHide: true },
);
child.on("error", () => {
  console.error("Run pnpm mcp:setup to install uvx.");
  process.exitCode = 1;
});
child.on("exit", (code) => {
  process.exitCode = code ?? 1;
});
