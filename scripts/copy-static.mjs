import { copyFile, mkdir, readdir, stat } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

const projectRoot = resolve(import.meta.dirname, "..");
const staticEntries = [
  "lang",
  "styles",
  "packs",
  "README.md",
  "LICENSE",
  "module.json"
];

for (const entry of staticEntries) {
  const source = join(projectRoot, entry);
  await copyEntry(source, join(projectRoot, "dist", entry));
}

async function copyEntry(source, destination) {
  const sourceStat = await stat(source).catch(() => null);
  if (!sourceStat) {
    return;
  }

  if (sourceStat.isDirectory()) {
    await mkdir(destination, { recursive: true });
    const entries = await readdir(source);
    for (const child of entries) {
      await copyEntry(join(source, child), join(destination, child));
    }
    return;
  }

  await mkdir(dirname(destination), { recursive: true });
  await copyFile(source, destination);
}
