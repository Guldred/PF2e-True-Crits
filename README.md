# PF2e True Crits

A Foundry VTT module for Pathfinder 2e that replaces the default critical damage rule with a Perkins-style true crit.

## What It Does

Instead of using PF2e's normal critical damage handling, the module calculates:

`critical damage = max(normal damage) + one additional normal damage roll`

Example with a rapier dealing `1d6 + 4` damage and `deadly d8`:

- Normal hit: `1d6 + 4`
- Default crit: `2 * (1d6 + 4) + 1d8`
- True crit: `10 + (1d6 + 4) + 1d8`

This guarantees that a critical hit is always better than the highest possible normal hit.

## Features

- Global PF2e critical damage override
- Works through the shared PF2e damage roll pipeline
- Applies to critical damage generation instead of only one button or sheet path
- World setting to enable or disable the rule
- Debug setting for development and troubleshooting

## Requirements

- Foundry VTT `13`
- Pathfinder Second Edition system `7.0.0` or newer

## Installation

Install with this manifest URL in Foundry:

`https://github.com/Guldred/PF2e-True-Crits/releases/latest/download/module.json`

## Configuration

After enabling the module in your world:

1. Open `Game Settings`
2. Open `Configure Settings`
3. Find the `PF2e True Crits` module settings
4. Enable the module setting if needed

The module is intended to function as a global rules override once enabled.

## For GMs

Use this module if you want critical hits to feel stronger and more consistent without changing normal damage rolls.

This is especially useful if your group dislikes low-feeling crits caused by poor doubled-damage rolls.

## Release Process

Create and push a tag that matches the package version:

```bash
git tag v0.1.2
git push origin v0.1.2
```

GitHub Actions will build the release and publish:

- `module.json`
- `pf2e-true-crits-v0.1.2.zip`

## Development

1. Install dependencies with `npm install`.
2. Run `npm run build`.
3. Use the contents of `dist/` as the Foundry module payload.
