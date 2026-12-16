import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function membershipClient() {
  const url = process.env.NEXT_PUBLIC_MEMBERSHIP_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_MEMBERSHIP_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Membership database not configured");
  const store = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (values) => {
        // Server actions can write refreshed cookies; server components cannot.
        try { for (const { name, value, options } of values) store.set(name, value, options); } catch { /* read-only render */ }
      },
    },
  });
}

export async function membershipAdmin() {
  const db = await membershipClient();
  const { data: { user }, error } = await db.auth.getUser();
  if (error || !user) return { db, user: null, authorized: false };
  const { data, error: adminError } = await db.rpc("membership_is_admin");
  return { db, user, authorized: !adminError && data === true };
}
