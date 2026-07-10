import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Bag persistence — one JSON document per key, per user.
 *
 * Same swap story as everything else in maak: localStorage by default
 * (zero setup), Supabase Postgres when the two env vars exist
 * (supabase/migrations/0002_state_bags.sql). The commitment model is still
 * settling; it normalizes into relational tables once it freezes.
 */
export interface BagRepo {
  id: string;
  label: string;
  cloud: boolean;
  get<T>(key: string, fallback: T): Promise<T>;
  set(key: string, value: unknown): Promise<void>;
  reset(): Promise<void>;
}

const P = "maak2:";

export const localBag: BagRepo = {
  id: "local",
  label: "This device",
  cloud: false,

  async get<T>(key: string, fallback: T): Promise<T> {
    if (typeof window === "undefined") return fallback;
    try {
      const raw = window.localStorage.getItem(P + key);
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
      return fallback;
    }
  },

  async set(key, value) {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(P + key, JSON.stringify(value));
  },

  async reset() {
    if (typeof window === "undefined") return;
    for (const k of Object.keys(window.localStorage)) {
      if (k.startsWith(P) || k.startsWith("maak:")) {
        window.localStorage.removeItem(k);
      }
    }
    window.localStorage.removeItem("maak-sim");
  },
};

export function makeSupabaseBag(url: string, anonKey: string): BagRepo {
  let client: SupabaseClient | null = null;
  let userId: string | null = null;

  async function db(): Promise<{ c: SupabaseClient; uid: string }> {
    if (!client) client = createClient(url, anonKey);
    if (!userId) {
      const { data } = await client.auth.getSession();
      if (data.session) {
        userId = data.session.user.id;
      } else {
        const { data: anon, error } = await client.auth.signInAnonymously();
        if (error || !anon.user) throw error ?? new Error("anon auth failed");
        userId = anon.user.id;
      }
    }
    return { c: client, uid: userId };
  }

  return {
    id: "supabase",
    label: "maak cloud",
    cloud: true,

    async get<T>(key: string, fallback: T): Promise<T> {
      const { c, uid } = await db();
      const { data } = await c
        .from("maak_state")
        .select("payload")
        .eq("user_id", uid)
        .eq("key", key)
        .maybeSingle();
      return data ? (data.payload as T) : fallback;
    },

    async set(key, value) {
      const { c, uid } = await db();
      await c
        .from("maak_state")
        .upsert({ user_id: uid, key, payload: value });
    },

    async reset() {
      const { c, uid } = await db();
      await c.from("maak_state").delete().eq("user_id", uid);
    },
  };
}

export function getBag(): BagRepo {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (url && key) return makeSupabaseBag(url, key);
  return localBag;
}
