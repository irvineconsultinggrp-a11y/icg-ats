import { requireApplicant } from "@/lib/auth/session";
import { bookingOpen } from "@/lib/booking";

const links = new Map([
  ["khang-nguyen", "khantn11-uci/icg-recruitment-coffee-chat-khang-nguyen"],
  ["krish-marwah", "kmarwah-uci/icg-winter-27-coffee-chat"],
  ["lucia-morales", "luciaam2-uci/30min"],
  ["maxwell-huang", "huangmk1-uci/30min"],
  ["megan-sinaga", "msinaga-uci/coffee-chats-megan-sinaga"],
]);

export async function GET(_request: Request, context: { params: Promise<{ host: string }> }) {
  if (!bookingOpen()) return new Response("Booking is locked", { status: 403 });
  const gate = await requireApplicant();
  if ("response" in gate) return gate.response;
  const path = links.get((await context.params).host);
  if (!path) return new Response("Unknown host", { status: 404 });
  return Response.redirect(`https://calendly.com/${path}`, 302);
}
