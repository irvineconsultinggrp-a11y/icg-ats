import { NextResponse } from "next/server";
import { requireApplicant } from "@/lib/auth/session";
import { COFFEE_CHAT_MEMBERS } from "@/lib/officers/directory-members";
import { bookingOpen } from "@/lib/booking";

export async function GET() {
  const gate = await requireApplicant();
  if ("response" in gate) return gate.response;

  const data = COFFEE_CHAT_MEMBERS.map(member => ({
    id: member.id,
    name: member.name,
    role: member.role,
    category: member.category,
    avatar_url: member.photo,
    class_year: member.graduationYear,
    hobbies: member.interests.join(", "),
    calendly_link: bookingOpen() ? `/api/coffee-chats/${member.id}` : null,
  }));
  return NextResponse.json({ data });
}
