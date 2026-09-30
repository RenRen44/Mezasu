import type { StorageAdapter } from "./index";

interface DocSnap { exists: boolean; data(): unknown; metadata?: { hasPendingWrites?: boolean } }
interface DocRef {
  get(): Promise<DocSnap>;
  set(data: Record<string, unknown>): Promise<void>;
  onSnapshot(next: (s: DocSnap) => void, err?: (e: unknown) => void): () => void;
}
interface ClaudeDb { doc(path: string): DocRef }

/** Used only when the app runs as a published Claude artifact. */
export async function claudeAdapter(): Promise<StorageAdapter | null> {
  const w = window as unknown as { claude: { use: (n: string) => Promise<unknown> } };
  const db = (await w.claude.use("db")) as ClaudeDb | null;
  if (!db) return null;
  const ref = db.doc("tracker/main");
  return {
    name: "Claude",
    async load() {
      const snap = await ref.get();
      return snap.exists ? snap.data() : null;
    },
    async save(state) {
      await ref.set(JSON.parse(JSON.stringify(state)));
    },
    subscribe(onRemote) {
      return ref.onSnapshot((snap) => {
        if (snap.exists && !snap.metadata?.hasPendingWrites) onRemote(snap.data());
      });
    },
  };
}
