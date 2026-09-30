import type { AppState } from "../types";
import { localAdapter } from "./local";

/**
 * Every backend implements this. The app only talks to this interface,
 * so switching from the browser to Supabase is a config change, not a rewrite.
 */
export interface StorageAdapter {
  name: string;
  load(): Promise<unknown | null>;
  save(state: AppState): Promise<void>;
  /** Optional live updates from another device. Returns an unsubscribe. */
  subscribe?(onRemote: (data: unknown) => void): () => void;
}

/**
 * Picks the backend:
 * 1. Supabase, when it's configured and you're signed in.
 * 2. Claude's artifact store, when the app runs as a Claude artifact.
 * 3. The browser's localStorage otherwise.
 */
export async function pickAdapter(): Promise<StorageAdapter> {
  const { supabaseConfigured } = await import("../supabase");
  if (supabaseConfigured) {
    try {
      const { supabaseAdapter } = await import("./supabase");
      const adapter = await supabaseAdapter();
      if (adapter) return adapter;
    } catch (e) {
      console.warn("Supabase unavailable, using local storage", e);
    }
  }
  const w = window as unknown as { claude?: { use?: (n: string) => Promise<unknown> } };
  if (w.claude?.use) {
    const { claudeAdapter } = await import("./claude");
    const adapter = await claudeAdapter();
    if (adapter) return adapter;
  }
  return localAdapter;
}
