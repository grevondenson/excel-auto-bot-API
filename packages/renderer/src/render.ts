import { spawn } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { WorkbookLayout } from "./layout.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const PYTHON_RENDERER_PATH = resolve(__dirname, "../python/render_xlsx.py");

export async function renderXlsx(
  layout: WorkbookLayout,
  outputPath: string
): Promise<string> {
  const absOut = resolve(outputPath);

  await new Promise<void>((resolvePromise, rejectPromise) => {
    const proc = spawn("python", [PYTHON_RENDERER_PATH, absOut], {
      stdio: ["pipe", "pipe", "pipe"]
    });

    let stderr = "";
    proc.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk.toString("utf8");
    });

    proc.on("error", (err) => {
      rejectPromise(err);
    });

    proc.on("close", (code) => {
      if (code === 0) {
        resolvePromise();
      } else {
        rejectPromise(
          new Error(`Python XlsxWriter exited with code ${code}: ${stderr}`)
        );
      }
    });

    proc.stdin.write(JSON.stringify(layout));
    proc.stdin.end();
  });

  return absOut;
}
