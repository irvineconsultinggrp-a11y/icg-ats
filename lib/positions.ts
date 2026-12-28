export type Position = {
  id: string;
  title: string;
  description: string;
  tags: string[];
  openDate: string;
  closeDate: string;
  isOpen: boolean;
};

export const ACTIVE_POSITION = "junior-associate-winter-2027";
export const OPEN = Date.parse("2026-12-28T00:00:00-08:00");
export const DEADLINE = Date.parse("2027-01-06T23:59:00-08:00");
export const CUTOFF = Date.parse("2027-01-07T00:05:00-08:00");

export const POSITIONS: Position[] = [
  {
    id: ACTIVE_POSITION,
    title: "Junior Associate",
    description: "Work on consulting deliverables, conduct research, and support associate consultants on projects.",
    tags: ["Winter Quarter", "2027"],
    openDate: "12/28/2026",
    closeDate: "01/06/2027 at 11:59 PM PT",
    get isOpen() { return canApplyToPosition(ACTIVE_POSITION); },
  },
];

export function getPositionById(id: string): Position | undefined {
  return POSITIONS.find((p) => p.id === id);
}

export function canApplyToPosition(id: string, now = new Date()): boolean {
  return id === ACTIVE_POSITION && now.getTime() >= OPEN && now.getTime() < CUTOFF;
}

export const canEditApplication = canApplyToPosition;

export function formatPositionTitle(positionId: string): string {
  const position = getPositionById(positionId);
  if (position) return position.title;
  return positionId
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}
