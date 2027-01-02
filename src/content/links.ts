import type { PageKind } from "./sections";

export type PageLink = { href: string; name: string };

/** Places a menu or a button can lead to, in words instead of addresses. */
export const pageLinks = (pages: { path: string; name: string; kind: PageKind }[], email: string): PageLink[] => [
  ...pages.map((page) => ({ href: page.path, name: page.kind === "page" ? page.name : `${page.kind === "story" ? "News" : "Project"}: ${page.name}` })),
  { href: "/member-login", name: "Member login" },
  { href: "/events#visit", name: "Meetings & Events: visit" },
  { href: "/events#rsvp", name: "Meetings & Events: RSVP form" },
  { href: "/membership#how-to-join", name: "Membership: how to join" },
  { href: "/news?show=Announcement", name: "News: announcements only" },
  { href: "/news?show=Service%20Story", name: "News: service stories only" },
  { href: "/contact?about=project", name: "Contact: about a project" },
  { href: `mailto:${email}`, name: "Email the club" },
];

/** Turns what someone pasted into a full address, or "" when it isn't one. */
export function asLink(text: string) {
  const link = text.trim();
  if (/^(\/(?!\/)|#|https?:\/\/\S+\.|mailto:|tel:)/.test(link)) return link;
  return /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(link) ? `https://${link}` : "";
}
