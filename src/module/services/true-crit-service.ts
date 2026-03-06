import { MODULE_ID } from "../constants";
import { logDebug } from "../logger";

export class TrueCritService {
  initialize(): void {
    Hooks.on("pf2e-true-crits:apply", this.onApplyPlaceholder.bind(this));
    logDebug("TrueCritService initialized.");
  }

  isEnabled(): boolean {
    return Boolean(game.settings.get(MODULE_ID, "enabled"));
  }

  private onApplyPlaceholder(payload: unknown): void {
    if (!this.isEnabled()) {
      return;
    }

    logDebug("Received placeholder true crit event.", payload);
  }
}
