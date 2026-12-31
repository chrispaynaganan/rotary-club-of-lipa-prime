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
