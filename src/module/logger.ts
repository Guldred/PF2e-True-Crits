import { MODULE_ID } from "./constants.js";

export function isDebugEnabled(): boolean {
  return Boolean(game.settings.get(MODULE_ID, "debug"));
}

export function logDebug(message: string, ...context: unknown[]): void {
  if (!isDebugEnabled()) {
    return;
  }

  console.debug(`[${MODULE_ID}] ${message}`, ...context);
}
