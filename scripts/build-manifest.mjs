import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const projectRoot = resolve(import.meta.dirname, "..");
const packageJsonPath = resolve(projectRoot, "package.json");
const moduleJsonPath = resolve(projectRoot, "module.json");
const distModuleJsonPath = resolve(projectRoot, "dist", "module.json");

const packageJson = JSON.parse(await readFile(packageJsonPath, "utf8"));
const repositoryUrl = normalizeRepositoryUrl(packageJson.repository?.url ?? packageJson.homepage ?? "");
const versionTag = `v${packageJson.version}`;
const releaseAssetName = `pf2e-true-crits-${versionTag}.zip`;

const moduleManifest = {
  id: "pf2e-true-crits",
  title: "PF2e True Crits",
  description: "Enables a PF2e critical damage variant where a critical hit deals max normal damage plus one additional damage roll.",
  version: packageJson.version,
  authors: [
    {
      name: "Christian Malak"
    },
    {
      name: "OpenAI Codex"
    }
  ],
  compatibility: {
    minimum: "13",
    verified: "13"
  },
  relationships: {
    systems: [
      {
        id: "pf2e",
        type: "system",
        compatibility: {
          minimum: "7.0.0"
        }
      }
    ]
  },
  esmodules: ["scripts/module.js"],
  styles: ["styles/module.css"],
  languages: [
    {
      lang: "en",
      name: "English",
      path: "lang/en.json"
    }
  ],
  manifest: `${repositoryUrl}/releases/latest/download/module.json`,
  download: `${repositoryUrl}/releases/download/${versionTag}/${releaseAssetName}`,
  url: repositoryUrl
};

await mkdir(resolve(projectRoot, "dist"), { recursive: true });
await writeFile(moduleJsonPath, `${JSON.stringify(moduleManifest, null, 2)}\n`);
await writeFile(distModuleJsonPath, `${JSON.stringify(moduleManifest, null, 2)}\n`);

function normalizeRepositoryUrl(url) {
  return String(url).replace(/\.git$/, "");
}
