import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { fileURLToPath, URL } from "node:url";

const dist = new URL("../dist/", import.meta.url);
const distPath = fileURLToPath(dist);
const output = "service-worker.js";
const source = await readFile(new URL("../src/offline/service-worker.js", import.meta.url), "utf8");
const entries = await readdir(dist, { recursive: true, withFileTypes: true });
const files = entries
  .filter((entry) => entry.isFile() && entry.name !== output)
  .map((entry) => relative(distPath, join(entry.parentPath, entry.name)).split(sep).join("/"))
  .sort();
const resources = {};
for (const file of files) {
  const digest = createHash("sha256")
    .update(await readFile(join(distPath, file)))
    .digest("base64");
  resources[file] = `sha256-${digest}`;
}
const launchFiles = files.filter((file) => file === "index.html" || file.startsWith("assets/"));
const version = createHash("sha256")
  .update(source)
  .update(JSON.stringify({ resources, launchFiles }))
  .digest("hex");
const release = { version: version.slice(0, 16), resources, launchFiles };
await writeFile(new URL(output, dist), `const release = ${JSON.stringify(release)};\n${source}`);
