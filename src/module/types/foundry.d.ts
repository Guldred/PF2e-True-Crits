declare const Hooks: {
  once(event: string, callback: (...args: unknown[]) => void): void;
  on(event: string, callback: (...args: unknown[]) => void): number;
};

declare const game: {
  i18n: {
    localize(key: string): string;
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

declare const ui: {
  notifications?: {
    info(message: string, options?: {
      permanent?: boolean;
      console?: boolean;
    }): void;
  };
};
