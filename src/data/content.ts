export const photos = {
  cleanUp: { src: "/photos/clean-up.jpg", alt: "A club member lifting a bag of collected waste into a truck during a clean-up", width: 1523, height: 932 },
  handshake: { src: "/photos/handshake.jpg", alt: "Two Rotary members shaking hands at a gathering", width: 2200, height: 1719 },
  food: { src: "/photos/food-service.jpg", alt: "Club members preparing cups of food outdoors", width: 2200, height: 1650 },
};

/** The home hero. Each thumbnail swaps the large photo and the caption. */
export const slides = [
  {
    photo: photos.cleanUp,
    position: "object-center",
    title: "International Coastal Clean-Up",
    text: "Working with local partners to support outreach, service, and community programs.",
    date: "September 10, 2026",
  },
  { photo: photos.handshake, position: "object-[50%_40%]", title: "Fellowship", text: "Building meaningful relationships through regular club connection.", date: null },
  { photo: photos.food, position: "object-[50%_55%]", title: "Service", text: "Supporting projects that respond to local community needs.", date: null },
];

export const highlights = [
  { icon: "wheel", title: "Rotary Citation", text: "Recognized for club goals, service, membership, and Rotary Foundation support." },
  { icon: "handshake", title: "Community Partnerships", text: "Working with local partners to support outreach, service, and community programs." },
  { icon: "people", title: "People of Action**", text: "Members serving through hands-on projects, fellowship, and local leadership." },
  { icon: "star", title: "Years of Service", text: "Continuing a legacy of service, leadership, and connection in our community." },
];

export const values = [
  { title: "Fellowship", text: "Building meaningful relationships through regular club connection." },
  { title: "Service", text: "Supporting projects that respond to local community needs." },
  { title: "Leadership", text: "Creating opportunities for members to serve, lead, and grow." },
];

export type Project = { id: string; photo: (typeof photos)[keyof typeof photos]; area: string | null; title: string; text: string; date: string | null };

export const projects: Project[] = [
  {
    id: "coastal-clean-up",
    photo: photos.cleanUp,
    area: "Environment",
    title: "International Coastal Clean-Up",
    text: "Working with local partners to support outreach, service, and community programs.",
    date: "September 10, 2026",
  },
  {
    id: "food-service",
    photo: photos.food,
    area: null,
    title: "Food service activity",
    text: "Service activities that support families, neighborhoods, and local groups.",
    date: null,
  },
];

export const waysWeServe = [
  { title: "Community Outreach", text: "Service activities that support families, neighborhoods, and local groups.", link: { label: "View projects", href: "/service#projects" } },
  { title: "Youth Leadership", text: "Programs and activities that encourage young people to lead and serve.", link: { label: "Start a youth activity", href: "/contact?about=project" } },
  { title: "Health and Wellness", text: "Club initiatives that support care, awareness, and community well-being.", link: { label: "Offer to help", href: "/service#volunteer" } },
];

export const joinSteps = [
  { title: "Visit a club meeting.", text: "Guests are welcome, and there is no commitment to join." },
  { title: "Meet members and learn how the club serves.", text: "Ask about projects, dues, and how much time members give." },
  { title: "Share your interest in joining.", text: "Tell any member or officer, or send the club a message." },
  { title: "Begin your Rotary membership journey.", text: "The club will guide you through the next steps and welcome you in." },
];

export const reasons = [
  { title: "Serve close to home", text: "Join hands-on projects that respond to needs in and around Lipa City." },
  { title: "Know your neighbors", text: "Spend time with people from other professions who care about the same community." },
  { title: "Grow as a leader", text: "Run a project, speak in front of a group, or take on a role in the club." },
  { title: "Belong to something larger", text: "Our club is part of Rotary District 3820 and of Rotary clubs around the world." },
];

export const newMemberGuide = [
  { title: "Your first week", text: "Create your My Rotary account and check that the club has your correct contact details." },
  { title: "Your first month", text: "Attend both regular meetings and introduce yourself to the officers." },
  { title: "Your first three months", text: "Help with one service project, from planning to clean-up." },
  { title: "Your first year", text: "Choose a committee or role that fits your skills, and bring a guest to a meeting." },
];

/** Add a name (and photo, in /public/photos) as each officer is confirmed. */
export const officers: { role: string; name: string | null; helps: string }[] = [
  { role: "President", name: null, helps: "Leads the club and its meetings" },
  { role: "President-Elect", name: null, helps: "Prepares the plans for the next Rotary year" },
  { role: "Secretary", name: null, helps: "Meeting notices, attendance, and club records" },
  { role: "Treasurer", name: null, helps: "Dues, club funds, and project budgets" },
  { role: "Membership Chair", name: null, helps: "Guests, new members, and questions about joining" },
  { role: "Service Projects Chair", name: null, helps: "Project ideas, volunteers, and partners" },
];

/** Paste the president's message as paragraphs to publish it. */
export const presidentMessage: string[] = [];

/** Rotary International's focus for each month of the rest of this Rotary year. */
export const calendar = [
  { month: "January 2027", theme: "Vocational Service" },
  { month: "February 2027", theme: "Peacebuilding and Conflict Prevention" },
  { month: "March 2027", theme: "Water, Sanitation, and Hygiene" },
  { month: "April 2027", theme: "Environment" },
  { month: "May 2027", theme: "Youth Service" },
  { month: "June 2027", theme: "Rotary Fellowships" },
];

export const news = [
  { category: "Club Update", title: "Our club’s new website is ready for members to review", date: "December 31, 2026", href: "/contact?about=website" },
  { category: "Meeting Update", title: "Guests and prospective members are welcome at our regular meetings", date: "December 31, 2026", href: "/events#visit" },
  { category: "Service Story", title: "Club members join hands for the International Coastal Clean-Up", date: "September 10, 2026", href: "/service#coastal-clean-up" },
];

export const memberTools = [
  { title: "Member Portal", text: "Access club updates, resources, and member-only information." },
  { title: "NFC Membership Card", text: "Use your club membership card for identity, verification, and event check\u2011in." },
  { title: "Event Check-In", text: "Help make meeting and event attendance faster and easier." },
];

export const contactTopics = [
  { id: "membership", label: "Membership" },
  { id: "meeting", label: "Visiting a meeting" },
  { id: "project", label: "A service project or partnership" },
  { id: "volunteer", label: "Volunteering" },
  { id: "website", label: "This website" },
  { id: "other", label: "Something else" },
];
