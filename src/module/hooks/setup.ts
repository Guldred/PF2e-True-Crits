import { logDebug } from "../logger";
import { TrueCritService } from "../services/true-crit-service";

export function registerSetupHook(): void {
  Hooks.once("setup", () => {
    const service = new TrueCritService();
    service.initialize();
    logDebug("Setup hook fired.");
  });
}
