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

## Next Steps

1. Install dependencies with `npm install`.
2. Link `dist/` into your Foundry data `Data/modules/pf2e-true-crits` directory.
3. Implement the PF2e damage interception in `src/module/services/true-crit-service.ts`.
