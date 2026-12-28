export function bookingOpen(now = Date.now()) {
  return process.env.NEXT_PUBLIC_COFFEE_CHATS_ENABLED === "true"
    && now >= Date.parse("2026-12-29T00:00:00-08:00")
    && now < Date.parse("2027-01-07T00:00:00-08:00");
}
