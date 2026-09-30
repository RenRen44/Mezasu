import type { StorageAdapter } from "./index";

const KEY = "mezasu-n3:v1";

export const localAdapter: StorageAdapter = {
  name: "This browser",
  async load() {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  async save(state) {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* storage full or blocked: the app keeps working in memory */
    }
  },
};
