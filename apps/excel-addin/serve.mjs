import { createServer } from "node:https";
import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, URL } from "node:url";
import process from "node:process";

const appDirectory = fileURLToPath(new URL(".", import.meta.url));
const certificateDirectory = join(homedir(), ".office-addin-dev-certs");
const assets = new Map([
  ["/functions.html", ["functions.html", "text/html; charset=utf-8"]],
  ["/functions.js", ["functions.js", "text/javascript; charset=utf-8"]],
  ["/functions.json", ["functions.json", "application/json; charset=utf-8"]],
  ["/taskpane.html", ["taskpane.html", "text/html; charset=utf-8"]],
  ["/taskpane.js", ["taskpane.js", "text/javascript; charset=utf-8"]],
  ["/taskpane.css", ["taskpane.css", "text/css; charset=utf-8"]],
  ["/assets/icon-16.png", ["assets/icon-16.png", "image/png"]],
  ["/assets/icon-32.png", ["assets/icon-32.png", "image/png"]],
  ["/assets/icon-80.png", ["assets/icon-80.png", "image/png"]]
]);

let key;
let cert;
try {
  [key, cert] = await Promise.all([
    readFile(join(certificateDirectory, "localhost.key")),
    readFile(join(certificateDirectory, "localhost.crt"))
  ]);
} catch (error) {
  if (error.code === "ENOENT") {
    throw new Error(
      "Office development certificates are missing. Run `npx office-addin-dev-certs install` first.",
      { cause: error }
    );
  }
  throw error;
}

const server = createServer({ key, cert }, async (request, response) => {
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" });
    response.end();
    return;
  }

  const pathname = new URL(request.url ?? "/", "https://localhost").pathname;
  const asset = assets.get(pathname);
  if (!asset) {
    response.writeHead(404);
    response.end();
    return;
  }

  const [relativePath, contentType] = asset;
  const content = await readFile(join(appDirectory, relativePath));
  response.writeHead(200, {
    "Cache-Control": "no-store",
    "Content-Type": contentType
  });
  response.end(request.method === "HEAD" ? undefined : content);
});

server.listen(3000, "localhost", () => {
  process.stdout.write("AutoSheet add-in server listening at https://localhost:3000\n");
});
