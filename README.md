# PF2e True Crits

A Foundry VTT module scaffold for Pathfinder 2e that implements a Perkins-style critical damage variant.

## Goal

Instead of doubling all damage on a critical hit, the module will calculate:

`critical damage = max(normal damage) + one additional normal damage roll`

That guarantees the critical result is always higher than the highest possible non-critical hit.

## Stack

- TypeScript
- Native ESM output
- Simple Node-based build scripts

## Scripts

- `npm install`
- `npm run build`
- `npm run typecheck`
- `npm run watch`

## Output

Build artifacts are written to `dist/`.
The generated manifest is `dist/module.json`.

## Release Install

After you push a tag like `v0.1.0`, GitHub Actions will build the module and publish:

- `module.json`
- `pf2e-true-crits-v0.1.0.zip`

Foundry install manifest URL:

`https://github.com/Guldred/PF2e-True-Crits/releases/latest/download/module.json`

## Local Development

1. Install dependencies with `npm install`.
2. Link `dist/` into your Foundry data `Data/modules/pf2e-true-crits` directory.
3. Implement the PF2e damage interception in `src/module/services/true-crit-service.ts`.
