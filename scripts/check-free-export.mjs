import { copyFile, readFile, unlink } from "node:fs/promises";

// Only prune generated copies in out/. Keep the original sample files and
// private storage intact when the administrator switches a sample to paid.
const products = JSON.parse(await readFile("public/catalog-slim.json", "utf8"));
if (!Array.isArray(products) || !products.length) throw new Error("Empty catalog export");
await copyFile("public/catalog-slim.json", "out/catalog-slim.json");
const samples = {
  "laser-ghab-001": "ghab-ayeneh-001",
  "laser-gol-001": "gol-001",
  "laser-panel-001": "panel-001",
  "laser-panel-002": "panel-002",
};
for (const name of Object.values(samples)) {
  await unlink(`out/free-files/${name}.zip`).catch(error => {
    if (error.code !== "ENOENT") throw error;
  });
}
