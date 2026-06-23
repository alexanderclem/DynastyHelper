// Remote persistence adapter. Each signed-in user gets their own row(s),
// keyed by user_id + slot, enforced by Supabase row-level security.

export const store = {
  async load(slot = 0) {
    try {
      const r = await fetch(`/api/dynasty?slot=${slot}`, { cache: "no-store" });
      if (!r.ok) return null;
      const j = await r.json();
      return j.data ?? null;
    } catch {
      return null;
    }
  },
  async save(data, slot = 0) {
    try {
      await fetch("/api/dynasty", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slot, data }),
      });
    } catch {
      // offline / transient; UI keeps state in memory and retries on next change
    }
  },
};
