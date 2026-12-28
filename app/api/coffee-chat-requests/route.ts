import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { requireApplicant, requireOfficer } from "@/lib/auth/session";
import { createAdminClient } from "@/utils/supabase/admin";
import { createClient } from "@/utils/supabase/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const scope = url.searchParams.get("scope");

  if (scope === "officer") {
    const gate = await requireOfficer();
    if ("response" in gate) return gate.response;

    const admin = createAdminClient();
    const { data, error } = await admin
      .from("coffee_chat_requests")
      .select(
        "id, applicant_user_id, applicant_id, officer_id, status, message, created_at, updated_at",
      ).gte("created_at", "2026-12-28T08:00:00Z")
      .order("created_at", { ascending: false })
      .limit(200);

    if (error) {
      console.error("[coffee-chat-requests GET officer]", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ data: data ?? [] });
  }

  const gate = await requireApplicant();
  if ("response" in gate) return gate.response;

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const { data, error } = await supabase
    .from("coffee_chat_requests")
    .select("id, officer_id, status, created_at").gte("created_at", "2026-12-28T08:00:00Z")
    .eq("applicant_user_id", gate.user.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("[coffee-chat-requests GET mine]", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data: data ?? [] });
}

export async function POST() {
  return NextResponse.json({ error: "Use the Winter coffee chat scheduler." }, { status: 403 });
}
