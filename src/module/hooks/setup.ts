import { logDebug } from "../logger.js";
import { TrueCritService } from "../services/true-crit-service.js";

export function registerSetupHook(): void {
  Hooks.once("setup", () => {
    const service = new TrueCritService();
    service.initialize();
    logDebug("Setup hook fired.");
  });
}
