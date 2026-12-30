/**
 * Everything specific to the club lives in this folder.
 * `null` means "not confirmed yet": the site says so instead of guessing.
 */
export const club = {
  name: "Rotary Club of Lipa Prime",
  shortName: "Lipa Prime",
  district: "Rotary District 3820",
  city: "Lipa City",
  province: "Batangas",
  description:
    "A Rotary club bringing together leaders, neighbors, and volunteers to serve our community, build lasting friendships, and create meaningful change.",
  email: "rclipaprime@gmail.com",
  /** Set to false once the club has approved the content. It removes the footer note and lets search engines list the site. */
  isPreview: true,
  meeting: {
    schedule: "1st and 3rd week, 1:00pm to 4:00pm",
    /** For example "Saturday". */
    day: null as string | null,
    venue: "Garachico Alday & Co.",
    /** Street address, shown with a map link once filled in. */
    address: null as string | null,
  },
};

export const external = {
  rotary: "https://www.rotary.org",
  join: "https://www.rotary.org/en/get-involved/join",
  myRotary: "https://my.rotary.org",
};

export const nav = [
  { label: "Our Club", href: "/our-club" },
  { label: "Service Projects", href: "/service" },
  { label: "Meetings & Events", href: "/events" },
  { label: "Membership", href: "/membership" },
  { label: "News", href: "/news" },
  { label: "Contact", href: "/contact" },
];

export const footerColumns = [
  {
    title: "Our Club",
    links: [
      { label: "About the Club", href: "/our-club" },
      { label: "Club Officers", href: "/our-club#officers" },
      { label: "President’s Message", href: "/our-club#message" },
      { label: "Meeting Information", href: "/events#visit" },
    ],
  },
  {
    title: "Service",
    links: [
      { label: "Service Projects", href: "/service" },
      { label: "Community Partners", href: "/service#partners" },
      { label: "Volunteer Opportunities", href: "/service#volunteer" },
      { label: "Project Stories", href: "/service#projects" },
    ],
  },
  {
    title: "Membership",
    links: [
      { label: "Why Join Rotary?", href: "/membership" },
      { label: "Visit a Meeting", href: "/events#visit" },
      { label: "How to Join", href: "/membership#how-to-join" },
      { label: "New Member Guide", href: "/membership#new-member-guide" },
    ],
  },
  {
    title: "Updates",
    links: [
      { label: "Club Calendar", href: "/events#calendar" },
      { label: "Announcements", href: "/news" },
      { label: "News", href: "/news" },
      { label: "Events", href: "/events" },
    ],
  },
];

/** Paste the club's page address to show its icon in the footer. */
export const socials: { name: "Facebook" | "Instagram" | "LinkedIn" | "YouTube"; url: string | null }[] = [
  { name: "Facebook", url: null },
  { name: "Instagram", url: null },
  { name: "LinkedIn", url: null },
  { name: "YouTube", url: null },
];
