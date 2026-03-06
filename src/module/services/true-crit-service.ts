import { MODULE_ID } from "../constants.js";
import { logDebug } from "../logger.js";

const WRAPPED_KEY = "__pf2eTrueCritsWrapped";
const CRITICAL_INCLUSION = {
  DOUBLE_ON_CRIT: null,
  CRITICAL_ONLY: true,
  DONT_DOUBLE_ON_CRIT: false
} as const;

type CriticalInclusion = boolean | null;
type PartialTerm = {
  label: string | null;
  dice: { number: number; faces: number } | null;
  modifier: number;
  damageType: string;
  category?: string | null;
  critical: CriticalInclusion;
  materials?: string[];
};

export class TrueCritService {
  initialize(): void {
    this.patchDamageRollEvaluation();
    logDebug("TrueCritService initialized.");
  }

  isEnabled(): boolean {
    return Boolean(game.settings.get(MODULE_ID, "enabled"));
  }

  private patchDamageRollEvaluation(): void {
    const damageRollClass = CONFIG.Dice.rolls.find((rollClass: any) => rollClass?.name === "DamageRoll");
    if (!damageRollClass) {
      console.warn(`[${MODULE_ID}] Could not find PF2E DamageRoll class to patch.`);
      ui.notifications?.warn(game.i18n.localize("PF2E_TRUE_CRITS.ui.patchFailed"));
      return;
    }

    if (damageRollClass.prototype[WRAPPED_KEY]) {
      return;
    }

    const originalEvaluate = damageRollClass.prototype.evaluate;
    const service = this;

    damageRollClass.prototype.evaluate = async function (options: Record<string, unknown> = {}): Promise<unknown> {
      return service.evaluateTrueCrit(this, options, originalEvaluate.bind(this));
    };

    damageRollClass.prototype[WRAPPED_KEY] = true;
    console.info(`[${MODULE_ID}] Patched PF2E DamageRoll.evaluate`, damageRollClass);
    logDebug("Patched DamageRoll.evaluate for global true crit handling.");
  }

  private async evaluateTrueCrit(
    roll: any,
    evaluationOptions: Record<string, unknown>,
    originalEvaluate: (options: Record<string, unknown>) => Promise<unknown>
  ): Promise<unknown> {
    if (Number(roll?.options?.degreeOfSuccess) === 3) {
      console.info(`[${MODULE_ID}] Critical damage roll detected`, {
        formula: roll?.formula,
        options: roll?.options
      });
    }

    if (!this.shouldOverrideRoll(roll)) {
      return originalEvaluate(evaluationOptions);
    }

    try {
      const rewrittenRoll = await this.createTrueCritRoll(roll, evaluationOptions);
      if (!rewrittenRoll) {
        return originalEvaluate(evaluationOptions);
      }

      logDebug("Rewrote PF2E critical damage roll.", {
        formula: roll.formula,
        rewrittenFormula: rewrittenRoll.formula,
        options: roll.options
      });
      console.info(`[${MODULE_ID}] Rewrote critical damage roll`, {
        originalFormula: roll.formula,
        rewrittenFormula: rewrittenRoll.formula,
        options: roll.options
      });

      return rewrittenRoll;
    } catch (error) {
      console.error(`[${MODULE_ID}] Failed to rewrite critical damage roll.`, error);
      ui.notifications?.warn(game.i18n.localize("PF2E_TRUE_CRITS.ui.error"));
      return originalEvaluate(evaluationOptions);
    }
  }

  private shouldOverrideRoll(roll: any): boolean {
    const damage = this.getDamageData(roll);
    return (
      this.isEnabled() &&
      !roll?.options?.[MODULE_ID]?.bypass &&
      Number(roll?.options?.degreeOfSuccess) === 3 &&
      Array.isArray(damage?.base)
    );
  }

  private async createTrueCritRoll(roll: any, evaluationOptions: Record<string, unknown>): Promise<any | null> {
    const rollConstructor = roll.constructor;
    const damage = this.getDamageData(roll);
    const bypassOptions = this.createBypassOptions(roll.options);

    const doubledComponentsFormula = this.buildDamageFormula(damage, [CRITICAL_INCLUSION.DOUBLE_ON_CRIT]);
    const bonusComponentsFormula = this.buildDamageFormula(damage, [
      CRITICAL_INCLUSION.DONT_DOUBLE_ON_CRIT,
      CRITICAL_INCLUSION.CRITICAL_ONLY
    ]);

    if (!doubledComponentsFormula) {
      return null;
    }

    const rolledBase = await new rollConstructor(doubledComponentsFormula, {}, bypassOptions).evaluate({
      ...evaluationOptions,
      allowInteractive: false
    });
    const maximizedBase = await this.createMaximizedRoll(rolledBase, evaluationOptions);

    const parts = [maximizedBase, rolledBase];
    if (bonusComponentsFormula) {
      parts.push(
        await new rollConstructor(bonusComponentsFormula, {}, bypassOptions).evaluate({
          ...evaluationOptions,
          allowInteractive: false
        })
      );
    }

    const combinedRoll = await this.combineRolls(rollConstructor, parts, roll.options, evaluationOptions);
    combinedRoll.options = {
      ...(roll.options ?? {}),
      critRule: null,
      [MODULE_ID]: {
        trueCrit: true,
        bypass: true,
        mode: "max-plus-roll"
      }
    };

    return combinedRoll;
  }

  private createBypassOptions(options: Record<string, unknown>): Record<string, unknown> {
    return {
      ...(options ?? {}),
      critRule: null,
      [MODULE_ID]: {
        ...(typeof options?.[MODULE_ID] === "object" ? (options[MODULE_ID] as Record<string, unknown>) : {}),
        bypass: true,
        trueCrit: true
      }
    };
  }

  private getDamageData(roll: any): any {
    return roll?.options?.damage?.damage ?? roll?.options?.damage ?? null;
  }

  private async createMaximizedRoll(roll: any, evaluationOptions: Record<string, unknown>): Promise<any> {
    const instances = (roll.instances ?? []).map((instance: any) => this.createMaximizedInstance(instance));
    if (instances.length === 0) {
      const clonedRoll = this.cloneRoll(roll);
      await clonedRoll.evaluate({
        ...evaluationOptions,
        allowInteractive: false,
        maximize: true
      });
      return clonedRoll;
    }

    const poolConstructor = roll.pool?.constructor;
    if (typeof poolConstructor?.fromRolls !== "function") {
      const clonedRoll = this.cloneRoll(roll);
      await clonedRoll.evaluate({
        ...evaluationOptions,
        allowInteractive: false,
        maximize: true
      });
      return clonedRoll;
    }

    const maximizedRoll = roll.constructor.fromTerms([poolConstructor.fromRolls(instances)]);
    maximizedRoll.options = this.createBypassOptions(roll.options ?? {});
    await this.evaluateIfNeeded(maximizedRoll, {
      ...evaluationOptions,
      allowInteractive: false
    });
    return maximizedRoll;
  }

  private async combineRolls(
    rollConstructor: any,
    parts: any[],
    originalOptions: Record<string, unknown>,
    evaluationOptions: Record<string, unknown>
  ): Promise<any> {
    const instances = parts.flatMap((part) =>
      (part.instances ?? []).map((instance: any) => this.cloneDamageInstance(instance))
    );
    if (instances.length === 0) {
      throw new Error("No damage instances were available to combine.");
    }

    const poolConstructor = parts[0]?.pool?.constructor;
    if (typeof poolConstructor?.fromRolls !== "function") {
      throw new Error("PF2E InstancePool constructor was not available.");
    }

    const combinedRoll = rollConstructor.fromTerms([poolConstructor.fromRolls(instances)]);
    combinedRoll.options = this.createBypassOptions(originalOptions);
    await this.evaluateIfNeeded(combinedRoll, {
      ...evaluationOptions,
      allowInteractive: false
    });
    return combinedRoll;
  }

  private cloneDamageInstance(instance: any): any {
    const data = typeof instance.toJSON === "function" ? instance.toJSON() : null;
    if (data && typeof instance.constructor?.fromData === "function") {
      return instance.constructor.fromData(data);
    }

    return this.cloneRoll(instance);
  }

  private cloneRoll(roll: any): any {
    if (typeof roll.clone === "function") {
      return roll.clone();
    }

    const serialized = typeof roll.toJSON === "function" ? roll.toJSON() : null;
    if (serialized && typeof roll.constructor?.fromData === "function") {
      return roll.constructor.fromData(serialized);
    }

    const json = this.serializeRoll(roll);
    if (typeof roll.constructor?.fromJSON === "function") {
      return roll.constructor.fromJSON(json);
    }

    return Roll.fromJSON(json);
  }

  private cloneTerm(term: any): any {
    if (typeof term.clone === "function") {
      return term.clone();
    }

    const serialized = typeof term.toJSON === "function" ? term.toJSON() : null;
    if (serialized && typeof term.constructor?.fromData === "function") {
      return term.constructor.fromData(serialized);
    }

    if (serialized && typeof term.constructor?.fromJSON === "function") {
      return term.constructor.fromJSON(JSON.stringify(serialized));
    }

    return term;
  }

  private createMaximizedInstance(instance: any): any {
    const data = typeof instance.toJSON === "function" ? instance.toJSON() : null;
    if (!data || typeof instance.constructor?.fromData !== "function") {
      return this.cloneRoll(instance);
    }

    const maximumValue = Number(instance.maximumValue ?? instance.total ?? 0);
    const numericTerm = {
      class: "NumericTerm",
      number: maximumValue
    };

    return instance.constructor.fromData({
      ...data,
      terms: [numericTerm]
    });
  }

  private async evaluateIfNeeded(roll: any, options: Record<string, unknown>): Promise<any> {
    if (roll?._evaluated) {
      return roll;
    }

    return roll.evaluate(options);
  }

  private serializeRoll(roll: any): string {
    return typeof roll.toJSON === "function" ? roll.toJSON() : JSON.stringify(roll);
  }

  private buildDamageFormula(damage: any, criticalInclusions: CriticalInclusion[]): string | null {
    const typeMap = this.createTypeMap(damage, criticalInclusions);
    const instances = [
      ...this.buildInstancesFromTypeMap(typeMap, damage?.kinds, false, criticalInclusions),
      ...this.buildInstancesFromTypeMap(typeMap, damage?.kinds, true, criticalInclusions)
    ];

    if (instances.length === 0) {
      return null;
    }

    return `{${instances.map((instance) => instance.formula).join(",")}}`;
  }

  private createTypeMap(damage: any, criticalInclusions: CriticalInclusion[]): Map<string, PartialTerm[]> {
    const typeMap = new Map<string, PartialTerm[]>();

    for (const baseEntry of damage.base ?? []) {
      const list = typeMap.get(baseEntry.damageType) ?? [];
      typeMap.set(baseEntry.damageType, list);

      if (Array.isArray(baseEntry.terms)) {
        list.push(
          ...baseEntry.terms.map((term: any) => ({
            ...baseEntry,
            ...term,
            label: null,
            critical: CRITICAL_INCLUSION.DOUBLE_ON_CRIT
          }))
        );
      } else if ((baseEntry.diceNumber && baseEntry.dieSize) || baseEntry.modifier) {
        const diceFaces = Number(String(baseEntry.dieSize ?? "").replace("d", ""));
        list.push({
          label: this.createBaseLabel(baseEntry.diceNumber, baseEntry.dieSize, baseEntry.modifier ?? 0),
          dice:
            Number.isInteger(diceFaces) && diceFaces > 0 && baseEntry.diceNumber
              ? { number: baseEntry.diceNumber, faces: diceFaces }
              : null,
          modifier: baseEntry.modifier ?? 0,
          critical: CRITICAL_INCLUSION.DOUBLE_ON_CRIT,
          damageType: baseEntry.damageType,
          category: baseEntry.category,
          materials: baseEntry.materials ?? []
        });
      }
    }

    const persistentLabel = game.i18n.localize("PF2E.ConditionTypePersistent");
    for (const dice of (damage.dice ?? []).filter((entry: any) => entry.enabled)) {
      const critical = this.normalizeCriticalInclusion(dice.critical);
      if (!criticalInclusions.includes(critical)) {
        continue;
      }

      const matchingBase = (damage.base ?? []).find((base: any) => base.damageType === dice.damageType) ?? damage.base?.[0];
      const baseDieSize = Number(String(matchingBase?.dieSize ?? "").replace("d", "")) || matchingBase?.terms?.[0]?.dice?.faces;
      const faces = Number(String(dice.dieSize ?? "").replace("d", "")) || baseDieSize || null;
      const damageType = dice.damageType ?? matchingBase?.damageType;
      if (!damageType || !faces || dice.diceNumber <= 0) {
        continue;
      }

      const list = typeMap.get(damageType) ?? [];
      list.push({
        label: dice.label === persistentLabel ? null : `${dice.label} +${dice.diceNumber}d${faces}`,
        dice: { number: dice.diceNumber, faces },
        modifier: 0,
        damageType,
        category: dice.category,
        critical,
        materials: []
      });
      typeMap.set(damageType, list);
    }

    const bonusableDamage = [
      ...(damage.base ?? []),
      ...(damage.dice ?? []).filter((entry: any) => entry.enabled),
      ...(damage.modifiers ?? []).filter((entry: any) => entry.enabled && entry.value > 0 && entry.type === "untyped")
    ];

    for (const modifier of (damage.modifiers ?? []).filter((entry: any) => entry.enabled)) {
      const critical = this.normalizeCriticalInclusion(modifier.critical);
      if (!criticalInclusions.includes(critical)) {
        continue;
      }

      const matchingDamage =
        modifier.kind === "modifier"
          ? bonusableDamage.find((entry: any) => entry.damageType === (modifier.damageType ?? entry.damageType)) ?? damage.base?.[0]
          : bonusableDamage.find(
              (entry: any) =>
                entry.damageType === (modifier.damageType ?? entry.damageType) && entry.category === modifier.category
            );
      if (!matchingDamage) {
        continue;
      }

      const damageType = modifier.damageType ?? matchingDamage.damageType ?? "untyped";
      const list = typeMap.get(damageType) ?? [];
      list.push({
        label: modifier.label === persistentLabel ? null : `${modifier.label} ${modifier.signedValue}`,
        dice: null,
        modifier: modifier.value,
        damageType,
        category: modifier.damageCategory,
        critical,
        materials: []
      });
      typeMap.set(damageType, list);
    }

    return typeMap;
  }

  private buildInstancesFromTypeMap(
    typeMap: Map<string, PartialTerm[]>,
    kinds: Set<string> | undefined,
    persistent: boolean,
    criticalInclusions: CriticalInclusion[]
  ): Array<{ formula: string }> {
    const results: Array<{ formula: string }> = [];

    for (const [damageType, typePartials] of typeMap.entries()) {
      const partials = typePartials.filter((partial) => (partial.category === "persistent") === persistent);
      if (partials.length === 0) {
        continue;
      }

      const groups = this.groupBy(partials, (partial) => partial.category ?? null);
      const summedDamage = this.sumExpression(this.createPartialFormulas(groups, criticalInclusions));
      const enclosed = this.ensureValidFormulaHead(summedDamage) ?? "0";
      if (enclosed === "0" && persistent) {
        continue;
      }

      const kindFlavor = (() => {
        const resolvedKinds = kinds instanceof Set ? kinds : new Set(["damage"]);
        if (resolvedKinds.has("damage")) {
          return resolvedKinds.has("healing") ? ["damage", "healing"] : ["damage"];
        }
        return ["healing"];
      })();
      const typeFlavor = damageType === "untyped" && !persistent ? [] : [damageType];
      const persistentFlavor = persistent ? ["persistent"] : [];
      const materialFlavor = partials.flatMap((partial) => partial.materials ?? []);
      const flavor = [...kindFlavor, ...typeFlavor, ...persistentFlavor, ...materialFlavor].join(",");
      results.push({
        formula: flavor.length > 0 ? `${enclosed}[${flavor}]` : enclosed
      });
    }

    return results;
  }

  private createPartialFormulas(
    partials: Map<string | null, PartialTerm[]>,
    criticalInclusions: CriticalInclusion[]
  ): string[] {
    return [null, "persistent", "precision", "splash"].flatMap((category) => {
      const requestedPartials = (partials.get(category) ?? []).filter((partial) =>
        criticalInclusions.includes(this.normalizeCriticalInclusion(partial.critical))
      );
      const expression = this.createSimpleFormula(requestedPartials);
      if (expression === "0") {
        return [];
      }

      const term = ["precision", "splash"].includes(category ?? "") && this.hasOperators(expression)
        ? `(${expression})`
        : expression;
      if (!term) {
        return [];
      }

      return category && category !== "persistent"
        ? [term.endsWith("]") ? `(${term})[${category}]` : `${term}[${category}]`]
        : [term];
    });
  }

  private createSimpleFormula(terms: PartialTerm[]): string {
    const combinedTerms = this.combinePartialTerms(terms);
    const constant = combinedTerms.find((term) => term.modifier !== 0)?.modifier ?? 0;
    const diceTerms = combinedTerms
      .filter((term) => term.dice && term.dice.number > 0)
      .map((term) => `${term.dice!.number}d${term.dice!.faces}`);

    if (diceTerms.length === 0) {
      return String(constant);
    }

    return [diceTerms.join(" + "), Math.abs(constant) || null]
      .filter((part) => part !== null)
      .join(constant > 0 ? " + " : " - ");
  }

  private combinePartialTerms(terms: PartialTerm[]): Array<{ dice: { number: number; faces: number } | null; modifier: number }> {
    const modifier = terms.reduce((total, term) => total + term.modifier, 0);
    const constantTerm = modifier ? [{ dice: null, modifier }] : [];
    const groupedDice = this.groupBy(
      terms.filter((term) => term.dice && term.dice.number > 0),
      (term) => String(term.dice!.faces)
    );

    const combinedDice = Array.from(groupedDice.values())
      .map((group) => ({
        dice: {
          faces: group[0].dice!.faces,
          number: group.reduce((total, term) => total + term.dice!.number, 0)
        },
        modifier: 0
      }))
      .sort((left, right) => right.dice!.faces - left.dice!.faces);

    return [...combinedDice, ...constantTerm].filter((term) => term.dice || term.modifier !== 0);
  }

  private createBaseLabel(diceNumber: number, dieSize: string | null, modifier: number): string {
    const diceSection = diceNumber ? `${diceNumber}${dieSize}` : null;
    if (!diceSection) {
      return String(modifier);
    }

    const displayedModifier = modifier ? Math.abs(modifier) : null;
    const operator = modifier < 0 ? " - " : " + ";
    return [diceSection, displayedModifier].filter((part) => part !== null).join(operator);
  }

  private normalizeCriticalInclusion(value: unknown): CriticalInclusion {
    return value === true ? true : value === false ? false : null;
  }

  private sumExpression(terms: string[]): string | null {
    if (terms.length === 0 || terms.every((term) => !term)) {
      return null;
    }

    const summed = terms.filter(Boolean).join(" + ").replace(/ \+ -(\d+)/g, " - $1");
    return summed === "" ? null : summed;
  }

  private hasOperators(formula: string | null | undefined): boolean {
    return /[-+*/]/.test(formula ?? "");
  }

  private ensureValidFormulaHead(formula: string | null): string | null {
    if (!formula) {
      return null;
    }

    const isWrapped = /^\(.*\)$/.test(formula);
    const isSimple = /^\d+(d\d+)?$/.test(formula);
    return isWrapped || isSimple ? formula : `(${formula})`;
  }

  private groupBy<T, TKey extends string | null>(items: T[], getKey: (item: T) => TKey): Map<TKey, T[]> {
    const groups = new Map<TKey, T[]>();
    for (const item of items) {
      const key = getKey(item);
      const list = groups.get(key) ?? [];
      list.push(item);
      groups.set(key, list);
    }
    return groups;
  }
}
