"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

const C = {
  bg: "#0E1116",
  panel: "#161B22",
  border: "#2A323C",
  text: "#E6EDF3",
  muted: "#8B949E",
  gold: "#F5B642",
  green: "#3FB950",
  red: "#F0593E",
};

export default function Login() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function sendLink() {
    if (!email.trim()) return;
    setBusy(true);
    setErr("");
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        emailRedirectTo: `${location.origin}/auth/callback`,
        shouldCreateUser: true,
      },
    });
    setBusy(false);
    if (error) setErr(error.message || JSON.stringify(error));
    else setSent(true);
  }

  async function google() {
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${location.origin}/auth/callback` },
    });
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background: C.bg,
        color: C.text,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "Inter, system-ui, sans-serif",
        padding: 20,
      }}
    >
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Oswald:wght@500;700&family=Inter:wght@400;500&display=swap');
        input:focus{outline:none;border-color:${C.gold}!important;}`}</style>
      <div style={{ width: 360, maxWidth: "100%" }}>
        <div
          style={{
            fontFamily: "Oswald, sans-serif",
            fontSize: 11,
            letterSpacing: 3,
            color: C.gold,
            textTransform: "uppercase",
            marginBottom: 6,
          }}
        >
          Dynasty War Room
        </div>
        <div
          style={{
            fontFamily: "Oswald, sans-serif",
            fontSize: 32,
            fontWeight: 700,
            textTransform: "uppercase",
            marginBottom: 20,
          }}
        >
          Sign in
        </div>

        {sent ? (
          <div style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 8, padding: 18, fontSize: 14, color: C.muted }}>
            Check <span style={{ color: C.green }}>{email}</span> for a sign-in link.
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <input
              type="email"
              placeholder="you@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendLink()}
              style={{
                background: C.panel,
                border: `1px solid ${C.border}`,
                color: C.text,
                padding: "11px 12px",
                borderRadius: 6,
                fontSize: 15,
              }}
            />
            <button
              onClick={sendLink}
              disabled={busy}
              style={{
                background: C.gold,
                color: "#1A1205",
                border: "none",
                padding: "11px",
                borderRadius: 6,
                fontWeight: 600,
                fontSize: 15,
                cursor: "pointer",
              }}
            >
              {busy ? "Sending..." : "Email me a link"}
            </button>
            <button
              onClick={google}
              style={{
                background: "transparent",
                color: C.text,
                border: `1px solid ${C.border}`,
                padding: "11px",
                borderRadius: 6,
                fontSize: 14,
                cursor: "pointer",
              }}
            >
              Continue with Google
            </button>
            {err && <div style={{ color: C.red, fontSize: 13 }}>{err}</div>}
          </div>
        )}
      </div>
    </div>
  );
}
