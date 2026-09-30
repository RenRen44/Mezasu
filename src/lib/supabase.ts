import type { SupabaseClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** True once VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set (see README). */
export const supabaseConfigured = !!(url && key);
export const vapidPublicKey = (import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined) || "";

let client: SupabaseClient | null = null;

/** One shared client, loaded only when Supabase is configured. */
export async function getSupabase(): Promise<SupabaseClient | null> {
  if (!supabaseConfigured) return null;
  if (!client) {
    const { createClient } = await import("@supabase/supabase-js");
    client = createClient(url!, key!, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  }
  return client;
}

export async function currentUser() {
  const sb = await getSupabase();
  if (!sb) return null;
  const { data } = await sb.auth.getSession();
  return data.session?.user ?? null;
}

/** Sends a magic sign-in link. The link brings you back here, signed in. */
export async function sendMagicLink(email: string) {
  const sb = await getSupabase();
  if (!sb) throw new Error("Supabase isn't configured yet.");
  const redirect = window.location.origin + window.location.pathname;
  const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: redirect } });
  if (error) throw error;
}

export async function signOut() {
  const sb = await getSupabase();
  await sb?.auth.signOut();
}
