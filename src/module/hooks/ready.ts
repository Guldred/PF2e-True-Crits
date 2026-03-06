import { MODULE_TITLE } from "../constants.js";
import { logDebug } from "../logger.js";

export function registerReadyHook(): void {
  Hooks.once("ready", () => {
    logDebug("Ready hook fired.");
    ui.notifications?.info(game.i18n.localize("PF2E_TRUE_CRITS.ui.notification"), {
      permanent: false
    });
    console.info(`${MODULE_TITLE} | Ready`);
  });
}
