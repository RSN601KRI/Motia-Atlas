/**
 * State Management Utilities
 * 
 * Provides utilities for managing workflow state across steps
 */

export interface StateManager {
  get<T = any>(key: string): T | undefined;
  set<T = any>(key: string, value: T): void;
  has(key: string): boolean;
  delete(key: string): void;
  clear(): void;
  getAll(): Record<string, any>;
  merge(updates: Record<string, any>): void;
}

/**
 * Create a state manager instance
 */
export function createStateManager(initialState: Record<string, any> = {}): StateManager {
  let state: Record<string, any> = { ...initialState };

  return {
    get<T = any>(key: string): T | undefined {
      return state[key] as T | undefined;
    },

    set<T = any>(key: string, value: T): void {
      state[key] = value;
    },

    has(key: string): boolean {
      return key in state;
    },

    delete(key: string): void {
      delete state[key];
    },

    clear(): void {
      state = {};
    },

    getAll(): Record<string, any> {
      return { ...state };
    },

    merge(updates: Record<string, any>): void {
      state = { ...state, ...updates };
    },
  };
}

/**
 * State manager with persistence support
 */
export interface PersistentStateManager extends StateManager {
  save(): Promise<void>;
  load(): Promise<void>;
  getSnapshot(): Record<string, any>;
  restore(snapshot: Record<string, any>): void;
}

/**
 * Create a persistent state manager
 */
export function createPersistentStateManager(
  storage: {
    save: (key: string, data: any) => Promise<void>;
    load: (key: string) => Promise<any>;
  },
  storageKey: string,
  initialState: Record<string, any> = {}
): PersistentStateManager {
  const baseManager = createStateManager(initialState);

  return {
    ...baseManager,

    async save(): Promise<void> {
      await storage.save(storageKey, baseManager.getAll());
    },

    async load(): Promise<void> {
      const data = await storage.load(storageKey);
      if (data) {
        baseManager.merge(data);
      }
    },

    getSnapshot(): Record<string, any> {
      return baseManager.getAll();
    },

    restore(snapshot: Record<string, any>): void {
      baseManager.clear();
      baseManager.merge(snapshot);
    },
  };
}

