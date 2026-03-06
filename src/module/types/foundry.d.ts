declare const Hooks: {
  once(event: string, callback: (...args: unknown[]) => void): void;
  on(event: string, callback: (...args: unknown[]) => void): number;
};

declare const Roll: {
  fromJSON(json: string): unknown;
};

declare const game: {
  i18n: {
    localize(key: string): string;
    format(key: string, data?: Record<string, unknown>): string;
  };
  settings: {
    register(namespace: string, key: string, data: {
      name: string;
      hint: string;
      scope: "world" | "client";
      config: boolean;
      type: BooleanConstructor;
      default: boolean;
    }): void;
    get(namespace: string, key: string): unknown;
  };
};

declare const foundry: {
  dice: {
    terms: {
      OperatorTerm: new (data: { operator: string }) => unknown;
    };
  };
  utils: {
    deepClone<T>(value: T): T;
    setProperty(object: Record<string, unknown>, key: string, value: unknown): void;
  };
};

declare const CONFIG: {
  Dice: {
    rolls: Array<any>;
  };
};

declare const ui: {
  notifications?: {
    info(message: string, options?: {
      permanent?: boolean;
      console?: boolean;
    }): void;
    warn(message: string, options?: {
      permanent?: boolean;
    }): void;
  };
};
