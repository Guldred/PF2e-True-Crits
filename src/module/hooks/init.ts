import { MODULE_TITLE } from "../constants.js";
import { registerSettings } from "../settings.js";
import { logDebug } from "../logger.js";

export function registerInitHook(): void {
  Hooks.once("init", () => {
    registerSettings();
    logDebug("Init hook fired.");
    console.info(`${MODULE_TITLE} | Init`);
  });
}
