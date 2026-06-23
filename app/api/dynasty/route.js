import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ data: null }, { status: 401 });

  const slot = Number(new URL(request.url).searchParams.get("slot") ?? 0);
  const { data } = await supabase
    .from("dynasties")
    .select("data")
    .eq("user_id", user.id)
    .eq("slot", slot)
    .maybeSingle();

  return NextResponse.json({ data: data?.data ?? null });
}

export async function PUT(request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });

  const { slot = 0, data } = await request.json();
  const { error } = await supabase.from("dynasties").upsert({
    user_id: user.id,
    slot,
    data,
    updated_at: new Date().toISOString(),
  });

  return NextResponse.json({ ok: !error });
}
