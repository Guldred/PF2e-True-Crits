import { MODULE_ID, SETTINGS } from "./constants.js";

export function registerSettings(): void {
  game.settings.register(MODULE_ID, SETTINGS.enabled, {
    name: localize("settings.enabled.name"),
    hint: localize("settings.enabled.hint"),
    scope: "world",
    config: true,
    type: Boolean,
    default: true
  });

  game.settings.register(MODULE_ID, SETTINGS.debug, {
    name: localize("settings.debug.name"),
    hint: localize("settings.debug.hint"),
    scope: "client",
    config: true,
    type: Boolean,
    default: false
  });
}

function localize(key: string): string {
  return game.i18n.localize(`PF2E_TRUE_CRITS.${key}`);
}
