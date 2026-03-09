# PF2e True Crits

A Foundry VTT module for Pathfinder 2e that replaces the default critical damage rule with a Perkins-style true crit.

## What It Does

Instead of using PF2e's normal critical damage handling, the module calculates:

`critical damage = max(normal damage) + one additional normal damage roll`

Example with a weapon dealing `1d8 + 2` damage:

- Normal hit: `1d8 + 2`
- Default crit: `2 * (1d8 + 2)`
- True crit: `10 + (1d8 + 2)`

The normal damage part gets maximized here: 1d6 + 4 now is 10 as a baseline. Then a roll for the crit part 1d6 + 4 is rolled normally.

Comparison:

Attack with 1d8 + 2

- **Min hit (rolled 1): 3** _calculated by 1 + 2_
- **Max hit (rolled 8): 10** _calculated by 8 + 2_
- **Min Crit (rolled 1): 6** _calculated by 2 * (1 + 2)_
- **Max Crit (rolled 8): 20** _calculated by 2 * (8 + 2)_

As you can see, the min crit is below the max hit.

With True Crit, it's like this:

- **True Crit Min (rolled 1): 13** _calculated by (8 + 2) + (1 + 2)_
- **True Crit Max (rolled 8): 20** _calculated by (8 + 2) + (8 + 2)_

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
git tag v0.1.3
git push origin v0.1.3
```

GitHub Actions will build the release and publish:

- `module.json`
- `pf2e-true-crits-v0.1.3.zip`

## Development

1. Install dependencies with `npm install`.
2. Run `npm run build`.
3. Use the contents of `dist/` as the Foundry module payload.
