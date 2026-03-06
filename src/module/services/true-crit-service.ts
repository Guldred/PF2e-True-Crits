import { MODULE_ID } from "../constants";
import { logDebug } from "../logger";

const WRAPPED_KEY = "__pf2eTrueCritsWrapped";
const ORIGINAL_CRITICAL_KEY = "__pf2eTrueCritsOriginalCritical";

export class TrueCritService {
  private readonly pendingMessages = new Set<string>();

  initialize(): void {
    Hooks.on("renderChatMessage", this.onRenderChatMessage.bind(this));
    logDebug("TrueCritService initialized.");
  }

  isEnabled(): boolean {
    return Boolean(game.settings.get(MODULE_ID, "enabled"));
  }

  private onRenderChatMessage(message: any, html: unknown): void {
    if (!this.isEnabled() || !message?._attack || message._attack.type !== "strike") {
      return;
    }

    const attack = message._attack;
    if (attack[WRAPPED_KEY] || typeof attack.critical !== "function") {
      return;
    }

    attack[ORIGINAL_CRITICAL_KEY] = attack.critical.bind(attack);
    attack.critical = (rollArgs: Record<string, unknown> = {}) => this.rollTrueCrit(message, attack, rollArgs);
    attack[WRAPPED_KEY] = true;

    const root = this.resolveHtmlElement(html);
    const criticalButton = root?.querySelector<HTMLButtonElement>(
      'button[data-action="strike-damage"][data-outcome="critical-success"]'
    );
    if (criticalButton) {
      criticalButton.textContent = game.i18n.localize("PF2E_TRUE_CRITS.ui.buttonLabel");
      criticalButton.classList.add("pf2e-true-crits-note");
    }

    logDebug("Wrapped strike critical handler.", { messageId: message.id });
  }

  private async rollTrueCrit(message: any, attack: any, rollArgs: Record<string, unknown>): Promise<unknown> {
    if (!this.isEnabled()) {
      return attack[ORIGINAL_CRITICAL_KEY]?.(rollArgs);
    }

    if (this.pendingMessages.has(message.id)) {
      return null;
    }

    this.pendingMessages.add(message.id);

    try {
      const normalMessage = await attack.damage?.(rollArgs);
      const normalRoll = normalMessage?.rolls?.[0];
      if (!normalMessage || !normalRoll) {
        logDebug("True crit fallback: normal damage message missing, using original critical method.");
        return attack[ORIGINAL_CRITICAL_KEY]?.(rollArgs);
      }

      const maxRoll = await this.createMaximizedRoll(normalRoll);
      const combinedRoll = await this.createCombinedRoll(maxRoll, normalRoll);
      const updatedFlags = this.buildUpdatedFlags(normalMessage, maxRoll.total, normalRoll.total);
      const updatedFlavor = this.buildFlavor(normalMessage.flavor, maxRoll.total, normalRoll.total);

      await normalMessage.update({
        flavor: updatedFlavor,
        flags: updatedFlags,
        rolls: [this.serializeRoll(combinedRoll)]
      });

      logDebug("True crit applied.", {
        baseTotal: normalRoll.total,
        maxTotal: maxRoll.total,
        combinedTotal: combinedRoll.total,
        messageId: normalMessage.id
      });

      return normalMessage;
    } catch (error) {
      console.error(`[${MODULE_ID}] Failed to apply true crit logic.`, error);
      ui.notifications?.warn(game.i18n.localize("PF2E_TRUE_CRITS.ui.error"));
      return attack[ORIGINAL_CRITICAL_KEY]?.(rollArgs);
    } finally {
      this.pendingMessages.delete(message.id);
    }
  }

  private async createMaximizedRoll(roll: any): Promise<any> {
    const clonedRoll = this.cloneRoll(roll);
    await clonedRoll.evaluate({ async: true, maximize: true });
    return clonedRoll;
  }

  private async createCombinedRoll(maxRoll: any, normalRoll: any): Promise<any> {
    const rollConstructor = normalRoll.constructor;
    const plusTerm = new foundry.dice.terms.OperatorTerm({ operator: "+" });
    const combinedTerms = [
      ...maxRoll.terms.map((term: any) => this.cloneTerm(term)),
      plusTerm,
      ...normalRoll.terms.map((term: any) => this.cloneTerm(term))
    ];

    const combinedRoll =
      typeof rollConstructor.fromTerms === "function"
        ? rollConstructor.fromTerms(combinedTerms)
        : new rollConstructor(normalRoll.formula, normalRoll.data, normalRoll.options);

    combinedRoll.options = {
      ...(normalRoll.options ?? {}),
      [MODULE_ID]: {
        trueCrit: true,
        maxTotal: maxRoll.total,
        rolledTotal: normalRoll.total
      }
    };

    await combinedRoll.evaluate({ async: true });
    return combinedRoll;
  }

  private cloneRoll(roll: any): any {
    if (typeof roll.clone === "function") {
      return roll.clone();
    }

    const serialized = this.serializeRoll(roll);
    if (typeof roll.constructor?.fromJSON === "function") {
      return roll.constructor.fromJSON(serialized);
    }

    if (typeof Roll.fromJSON === "function") {
      return Roll.fromJSON(serialized);
    }

    return new roll.constructor(roll.formula, roll.data, roll.options);
  }

  private cloneTerm(term: any): any {
    if (typeof term.clone === "function") {
      return term.clone();
    }

    const serialized = typeof term.toJSON === "function" ? term.toJSON() : null;
    if (serialized && typeof term.constructor?.fromJSON === "function") {
      return term.constructor.fromJSON(serialized);
    }

    return term;
  }

  private serializeRoll(roll: any): string {
    return typeof roll.toJSON === "function" ? roll.toJSON() : JSON.stringify(roll);
  }

  private buildUpdatedFlags(message: any, maxTotal: number, rolledTotal: number): Record<string, unknown> {
    const flags = foundry.utils.deepClone(message.flags ?? {});
    foundry.utils.setProperty(flags, "pf2e.context.outcome", "critical-success");
    foundry.utils.setProperty(flags, `${MODULE_ID}.trueCrit`, {
      maxTotal,
      rolledTotal
    });
    return flags;
  }

  private buildFlavor(existingFlavor: string, maxTotal: number, rolledTotal: number): string {
    const note = game.i18n.format("PF2E_TRUE_CRITS.ui.applied", {
      max: maxTotal,
      rolled: rolledTotal
    });
    return `${existingFlavor}<div class="pf2e-true-crits-note">${note}</div>`;
  }

  private resolveHtmlElement(html: unknown): HTMLElement | null {
    if (html instanceof HTMLElement) {
      return html;
    }

    if (Array.isArray(html) && html[0] instanceof HTMLElement) {
      return html[0];
    }

    if (html && typeof html === "object" && "0" in (html as Record<string, unknown>)) {
      const candidate = (html as Record<number, unknown>)[0];
      return candidate instanceof HTMLElement ? candidate : null;
    }

    return null;
  }
}
