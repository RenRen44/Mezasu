import type { StorageAdapter } from "./index";
import { getSupabase } from "../supabase";

/**
 * Supabase backend. Stores the whole app state as one JSON row per user
 * in the `tracker_state` table (see supabase/schema.sql).
 *
 * Needs a signed-in user so Row Level Security can keep the row private.
 * Until you sign in (Settings → Sync), this returns null and the app uses the browser.
 */
export async function supabaseAdapter(): Promise<StorageAdapter | null> {
  const client = await getSupabase();
  if (!client) return null;
  const { data } = await client.auth.getSession();
  const userId = data.session?.user.id;
  if (!userId) return null;

  return {
    name: "Supabase",
    async load() {
      const { data: row, error } = await client
        .from("tracker_state")
        .select("data")
        .eq("user_id", userId)
        .maybeSingle();
      if (error) throw error;
      return row?.data ?? null;
    },
    async save(state) {
      const { error } = await client
        .from("tracker_state")
        .upsert({ user_id: userId, data: state, updated_at: new Date().toISOString() });
      if (error) throw error;
    },
    subscribe(onRemote) {
      const channel = client
        .channel("tracker_state")
        .on(
          "postgres_changes",
          { event: "UPDATE", schema: "public", table: "tracker_state", filter: `user_id=eq.${userId}` },
          (payload) => onRemote((payload.new as { data: unknown }).data),
        )
        .subscribe();
      return () => { client.removeChannel(channel); };
    },
  };
}
