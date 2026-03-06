import { MODULE_TITLE } from "../constants";
import { registerSettings } from "../settings";
import { logDebug } from "../logger";

export function registerInitHook(): void {
  Hooks.once("init", () => {
    registerSettings();
    logDebug("Init hook fired.");
    console.info(`${MODULE_TITLE} | Init`);
  });
}
