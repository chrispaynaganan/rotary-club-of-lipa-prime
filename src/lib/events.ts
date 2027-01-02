export const kinds = ["Regular meeting", "Board meeting", "Service project", "Fellowship", "District event", "Other"] as const;

/** What the calendar shows for one entry. Minutes are left out unless the visitor may read them. */
export type ClubEvent = {
  id: string;
  date: string;
  start: string;
  end: string;
  kind: string;
  title: string;
  topic: string;
  speaker: string;
  venue: string;
  agenda: string;
  minutes: string;
  /** Minutes exist but only signed-in members can read them. */
  locked: boolean;
  href: string;
};

export const isMeeting = (kind: string) => /meeting/i.test(kind);

/** What an event still needs. The calendar marks it, so nobody has to remember. */
export function missing(event: ClubEvent, today: string) {
  if (!isMeeting(event.kind)) return "";
  if (event.date < today) return event.minutes ? "" : "minutes";
  return event.topic ? "" : "topic";
}
