/**
 * The site's starting content, one entry per editable screen in /admin.
 * Once something is saved in /admin, the saved version is used instead.
 * An empty text means "not confirmed yet": the site says so instead of guessing.
 */
const photos = {
  cleanUp: { src: "/photos/clean-up.jpg", alt: "A club member lifting a bag of collected waste into a truck during a clean-up", focus: 50 },
  handshake: { src: "/photos/handshake.jpg", alt: "Two Rotary members shaking hands at a gathering", focus: 35 },
  food: { src: "/photos/food-service.jpg", alt: "Club members preparing cups of food outdoors", focus: 55 },
  none: { src: "", alt: "", focus: 50 },
};

export const builtInPhotos = [photos.cleanUp, photos.handshake, photos.food];

export const defaults = {
  settings: {
    name: "Rotary Club of Lipa Prime",
    city: "Lipa City",
    province: "Batangas",
    description: "A Rotary club bringing together leaders, neighbors, and volunteers to serve our community, build lasting friendships, and create meaningful change.",
    email: "rclipaprime@gmail.com",
    footerText: "Serving our community through fellowship, leadership, and hands-on service.",
    showPreviewNote: true,
    allowSearchEngines: false,
    meeting: { weekday: "", weeks: "1, 3", start: "13:00", end: "16:00", venue: "Garachico Alday & Co.", address: "", guests: "First-time guests are welcome. An RSVP helps us prepare your seat and meeting details." },
    socials: { Facebook: "", Instagram: "", LinkedIn: "", YouTube: "" },
  },
  menus: {
    main: [
      { label: "Our Club", href: "/our-club" },
      { label: "Service Projects", href: "/service" },
      { label: "Meetings & Events", href: "/events" },
      { label: "Membership", href: "/membership" },
      { label: "News", href: "/news" },
      { label: "Contact", href: "/contact" },
    ],
    footer: [
      {
        title: "Our Club",
        links: [
          { label: "About the Club", href: "/our-club" },
          { label: "Club Officers", href: "/our-club/officers" },
          { label: "President’s Message", href: "/our-club/presidents-message" },
          { label: "Meeting Information", href: "/events#visit" },
        ],
      },
      {
        title: "Service",
        links: [
          { label: "Service Projects", href: "/service" },
          { label: "Community Partners", href: "/service/partners" },
          { label: "Volunteer Opportunities", href: "/service/volunteer" },
          { label: "Project Stories", href: "/news?show=Service%20Story" },
        ],
      },
      {
        title: "Membership",
        links: [
          { label: "Why Join Rotary?", href: "/membership" },
          { label: "Visit a Meeting", href: "/events#visit" },
          { label: "How to Join", href: "/membership#how-to-join" },
          { label: "New Member Guide", href: "/membership/new-member-guide" },
        ],
      },
      {
        title: "Updates",
        links: [
          { label: "Club Calendar", href: "/events/calendar" },
          { label: "Announcements", href: "/news?show=Announcement" },
          { label: "News", href: "/news" },
          { label: "Events", href: "/events" },
        ],
      },
    ],
  },
  home: {
    headline: "Local hands.\nShared purpose.\nService that matters.",
    slides: [
      { title: "International Coastal Clean-Up", text: "Working with local partners to support outreach, service, and community programs.", date: "2026-09-10", photo: photos.cleanUp },
      { title: "Fellowship", text: "Building meaningful relationships through regular club connection.", date: "", photo: photos.handshake },
      { title: "Service", text: "Supporting projects that respond to local community needs.", date: "", photo: photos.food },
    ],
    highlights: [
      { title: "Rotary Citation", text: "Recognized for club goals, service, membership, and Rotary Foundation support." },
      { title: "Community Partnerships", text: "Working with local partners to support outreach, service, and community programs." },
      { title: "People of Action**", text: "Members serving through hands-on projects, fellowship, and local leadership." },
      { title: "Years of Service", text: "Continuing a legacy of service, leadership, and connection in our community." },
    ],
    highlightsNote: "**People of Action is Rotary’s global message for showing how members turn ideas, skills, and compassion into meaningful service.",
    about: {
      title: "About Our Club",
      text: "The Rotary Club of Lipa Prime is a community of members committed to serving others, strengthening local connections, and supporting projects that make a meaningful difference in Lipa City.\n\nThrough regular meetings, service activities, and partnerships, our club creates opportunities for people to lead, volunteer, and build friendships rooted in shared purpose.",
      photo: photos.handshake,
    },
    values: [
      { title: "Fellowship", text: "Building meaningful relationships through regular club connection." },
      { title: "Service", text: "Supporting projects that respond to local community needs." },
      { title: "Leadership", text: "Creating opportunities for members to serve, lead, and grow." },
    ],
    service: { title: "Turning Rotary values into real community action.", text: "Our club supports hands-on projects that respond to local needs, uplift communities, and bring members together in service." },
    meetings: { title: "Join us at an upcoming meeting or club activity.", text: "Guests are welcome to attend a club meeting, meet our members, and learn how Rotary service happens locally." },
    membership: {
      title: "Looking for a meaningful way to serve?",
      text: "Rotary membership is for people who want to give back, build friendships, and take part in service that strengthens the community. Whether you are ready to join or simply curious, visiting a meeting is the best first step.",
    },
    members: {
      title: "A simpler way for members to stay connected.",
      text: "Members can sign in to read meeting minutes and manage basic profile details. More digital membership tools are planned.",
      tools: [
        { title: "Member Area", text: "Read meeting topics and minutes, and keep your details up to date." },
        { title: "NFC Membership Card", text: "Planned: use your club membership card for identity, verification, and event check\u2011in." },
        { title: "Event Check-In", text: "Planned: help make meeting and event attendance faster and easier." },
      ],
    },
    news: { title: "Stories, announcements, and service updates from the club.", text: "Stay updated on club activities, service projects, member highlights, and upcoming opportunities to get involved." },
  },
  ourClub: {
    title: "Neighbors who show up for Lipa City",
    intro: "We are leaders, professionals, and volunteers who meet regularly, serve together, and look after the community we live in.",
    photo: photos.handshake,
    story: {
      title: "What brings our members together",
      text: "The Rotary Club of Lipa Prime is a community of members committed to serving others, strengthening local connections, and supporting projects that make a meaningful difference in Lipa City.\n\nThrough regular meetings, service activities, and partnerships, our club creates opportunities for people to lead, volunteer, and build friendships rooted in shared purpose.\n\nWe are part of Rotary District 3820, together with clubs across Laguna, Batangas, Quezon, Marinduque, Oriental Mindoro, and Bicol.",
    },
    moreTitle: "Get to know the club",
    more: [
      { title: "Club officers", text: "Who leads the club this Rotary year, and who to ask about what.", link: { label: "Meet the officers", href: "/our-club/officers" } },
      { title: "President’s message", text: "What our president hopes the club will do this year.", link: { label: "Read the message", href: "/our-club/presidents-message" } },
      { title: "Our Rotaract club", text: "The young adults we sponsor at the University of Batangas Lipa Campus.", link: { label: "About the Rotaract club", href: "/our-club/rotaract" } },
      { title: "Community partners", text: "The groups we serve with, and how to work with us.", link: { label: "See partners", href: "/service/partners" } },
    ],
  },
  officers: {
    title: "Club officers and who to ask",
    intro: "Officers serve for one Rotary year, from July 1 to June 30.",
    list: [
      { role: "President", name: "", helps: "Leads the club and its meetings", photo: photos.none },
      { role: "President-Elect", name: "", helps: "Prepares the plans for the next Rotary year", photo: photos.none },
      { role: "Secretary", name: "", helps: "Meeting notices, attendance, and club records", photo: photos.none },
      { role: "Treasurer", name: "", helps: "Dues, club funds, and project budgets", photo: photos.none },
      { role: "Membership Chair", name: "", helps: "Guests, new members, and questions about joining", photo: photos.none },
      { role: "Service Projects Chair", name: "", helps: "Project ideas, volunteers, and partners", photo: photos.none },
    ],
  },
  president: { title: "A message from our president", intro: "For members, partners, and neighbors of the club.", name: "", rotaryYear: "2026 to 2027", photo: photos.none, message: "" },
  rotaract: {
    title: "Rotaract Club of UB Lipa Prime",
    intro: "Young adults at the University of Batangas Lipa Campus who lead their own service projects.",
    photo: photos.none,
    body: "The Rotaract Club of UB Lipa Prime is sponsored by the Rotary Club of Lipa Prime. Rotaract is Rotary’s program for adults aged 18 and up who want to serve their community, build skills, and make friends.\n\nMembers choose, plan, and run their own projects. Our club supports them with advice, contacts, and volunteers.\n\nIf you study at UB Lipa and would like to join, write to us and we will introduce you to the club’s officers.",
  },
  service: {
    title: "Service that starts where we live",
    intro: "We support hands-on projects that respond to local needs, uplift communities, and bring members together in service.",
    photo: photos.cleanUp,
    projectsTitle: "Recent projects",
    waysTitle: "Where we focus our time",
    ways: [
      { title: "Community Outreach", text: "Service activities that support families, neighborhoods, and local groups.", link: { label: "View projects", href: "/service#projects" } },
      { title: "Youth Leadership", text: "Programs and activities that encourage young people to lead and serve.", link: { label: "See our Rotaract club", href: "/our-club/rotaract" } },
      { title: "Health and Wellness", text: "Club initiatives that support care, awareness, and community well-being.", link: { label: "Offer to help", href: "/service/volunteer" } },
    ],
  },
  projects: {
    items: [
      {
        slug: "coastal-clean-up",
        title: "International Coastal Clean-Up",
        area: "Environment",
        date: "2026-09-10",
        place: "",
        summary: "Working with local partners to support outreach, service, and community programs.",
        photo: photos.cleanUp,
        body: "Club members joined the International Coastal Clean-Up, gathering waste and loading it for collection together with local partners.",
      },
      {
        slug: "food-service",
        title: "Food service activity",
        area: "",
        date: "",
        place: "",
        summary: "Service activities that support families, neighborhoods, and local groups.",
        photo: photos.food,
        body: "Club members prepared and shared food with people in the community. The full story will be added once the club confirms the details.",
      },
    ],
  },
  partners: {
    title: "Have a project that needs more hands?",
    intro: "Barangays, schools, businesses, and other groups are welcome to write to us. Tell us what you are planning and what you need, and we will discuss it as a club.",
    askTitle: "What to include in your message",
    ask: [
      { title: "The need", text: "Who the project is for, and what would change for them." },
      { title: "The place", text: "Where it will happen, and when." },
      { title: "Our part", text: "The volunteers, supplies, or contacts you are looking for." },
    ],
    listTitle: "Groups we serve with",
    list: [] as { name: string; text: string; href: string }[],
  },
  volunteer: {
    title: "Volunteer on our next activity",
    intro: "You don’t need to be a member to help. Tell us how you’d like to take part, and we’ll let you know when the next activity is set.",
    waysTitle: "Ways to help",
    ways: [
      { title: "Join on the day", text: "Help set up, serve, or clean up at a project." },
      { title: "Share a skill", text: "Offer something you do well, such as teaching, driving, cooking, or taking photos." },
      { title: "Give supplies", text: "Ask us what the next project needs before you buy anything." },
    ],
  },
  events: {
    title: "There’s a seat for you at our next meeting",
    intro: "Attend a club meeting, meet our members, and learn how Rotary service happens locally.",
    photo: photos.handshake,
    visit: { title: "When and where we meet", text: "Come as you are and stay as long as you can. A member will introduce you and answer your questions." },
    rsvp: { title: "Tell us you’re coming", text: "We’ll reply with the exact date and directions to the venue." },
    calendar: { title: "Club calendar", text: "Choose a day to see its topic, agenda, and minutes." },
    /** Rotary International's focus for each month, January first. */
    monthlyFocus: [
      { month: "January", focus: "Vocational Service" },
      { month: "February", focus: "Peacebuilding and Conflict Prevention" },
      { month: "March", focus: "Water, Sanitation, and Hygiene" },
      { month: "April", focus: "Environment" },
      { month: "May", focus: "Youth Service" },
      { month: "June", focus: "Rotary Fellowships" },
      { month: "July", focus: "Maternal and Child Health" },
      { month: "August", focus: "Membership and New Club Development" },
      { month: "September", focus: "Basic Education and Literacy" },
      { month: "October", focus: "Community Economic Development" },
      { month: "November", focus: "The Rotary Foundation" },
      { month: "December", focus: "Disease Prevention and Treatment" },
    ],
  },
  membership: {
    title: "Give your time where it’s needed",
    intro: "Rotary membership is for people who want to give back, build friendships, and take part in service that strengthens the community.",
    photo: photos.food,
    reasonsTitle: "Why people join our club",
    reasons: [
      { title: "Serve close to home", text: "Join hands-on projects that respond to needs in and around Lipa City." },
      { title: "Know your neighbors", text: "Spend time with people from other professions who care about the same community." },
      { title: "Grow as a leader", text: "Run a project, speak in front of a group, or take on a role in the club." },
      { title: "Belong to something larger", text: "Our club is part of Rotary District 3820 and of Rotary clubs around the world." },
    ],
    joinTitle: "How to join",
    joinText: "Whether you are ready to join or simply curious, visiting a meeting is the best first step.",
    steps: [
      { title: "Visit a club meeting.", text: "Guests are welcome, and there is no commitment to join." },
      { title: "Meet members and learn how the club serves.", text: "Ask about projects, dues, and how much time members give." },
      { title: "Share your interest in joining.", text: "Tell any member or officer, or send the club a message." },
      { title: "Begin your Rotary membership journey.", text: "The club will guide you through the next steps and welcome you in." },
    ],
  },
  guide: {
    title: "A guide for new members",
    intro: "A simple plan for your first year, so you always know what to do next.",
    steps: [
      { title: "Your first week", text: "Create your My Rotary account and check that the club has your correct contact details." },
      { title: "Your first month", text: "Attend both regular meetings and introduce yourself to the officers." },
      { title: "Your first three months", text: "Help with one service project, from planning to clean-up." },
      { title: "Your first year", text: "Choose a committee or role that fits your skills, and bring a guest to a meeting." },
    ],
  },
  news: {
    title: "News from the club",
    intro: "Stories, announcements, and service updates from our members.",
    items: [
      {
        slug: "new-website",
        category: "Announcement",
        title: "Our club’s new website is ready for members to review",
        date: "2026-12-31",
        photo: photos.none,
        body: "The club has a new website where neighbors can learn about our projects, find a meeting, and get in touch.\n\nIt is still a preview. Members, please read through it and tell us what to correct or add.",
      },
      {
        slug: "guests-welcome",
        category: "Announcement",
        title: "Guests and prospective members are welcome at our regular meetings",
        date: "2026-12-31",
        photo: photos.handshake,
        body: "If you would like to see what a Rotary meeting is like, come to one of ours. Send us an RSVP and we will reply with the exact date and directions.\n\nYou don’t need an invitation from a member, and there is no commitment to join.",
      },
      {
        slug: "coastal-clean-up",
        category: "Service Story",
        title: "Club members join hands for the International Coastal Clean-Up",
        date: "2026-09-10",
        photo: photos.cleanUp,
        body: "Club members joined the International Coastal Clean-Up on September 10, 2026, gathering waste and loading it for collection together with local partners.",
      },
    ],
  },
  contact: {
    title: "How can we help?",
    intro: "Ask about membership, meetings, volunteering, or working with us on a project.",
    topics: [
      { id: "membership", label: "Membership" },
      { id: "meeting", label: "Visiting a meeting" },
      { id: "project", label: "A service project or partnership" },
      { id: "volunteer", label: "Volunteering" },
      { id: "rotaract", label: "The Rotaract club" },
      { id: "website", label: "This website" },
      { id: "other", label: "Something else" },
    ],
    stripTitle: "Have a question or want to follow our club’s work?",
    stripText: "Reach out to the Rotary Club of Lipa Prime for meeting inquiries, membership questions, volunteer interest, or partnership opportunities.",
    stripLinks: [
      { title: "Visit a Meeting", text: "Attend an upcoming club meeting and meet our members.", href: "/events#visit" },
      { title: "Contact the Club", text: "Send a question about membership, events, or club activities.", href: "/contact" },
      { title: "Start a Conversation", text: "Connect with us for service projects or community initiatives.", href: "/contact?about=project" },
    ],
    subscribeTitle: "Get club updates in your inbox.",
    subscribeText: "Subscribe for upcoming meetings, service projects, club announcements, and opportunities to get involved.",
  },
  pages: {
    items: [
      {
        slug: "nfc-cards",
        title: "A membership card you can tap",
        intro: "The club is planning an NFC card for identity, verification, and event check-in.",
        photo: photos.none,
        body: "Hold the card near a phone to confirm someone’s membership, or tap it at the door to check in at a meeting. There is no app to install.\n\nThe card is still a design. Members will hear from the club when cards can be requested.",
        showMembershipCard: true,
        link: { label: "Ask about NFC cards", href: "/contact?about=other" },
      },
      {
        slug: "privacy",
        title: "Privacy policy",
        intro: "What this website does with your information.",
        photo: photos.none,
        body: "Our forms write your answers into an email that opens in your own email app. Nothing reaches the club until you press send, and this website keeps no copy. The club uses your details only to reply to you or to send the updates you asked for.\n\nWe count visits so the club knows which pages are useful. For each visit we keep the page, the time, the site that led you here, your approximate city and country, and your type of device, browser, and language. We don’t keep your IP address, use tracking cookies, or try to identify you. Visit records are deleted after 13 months.\n\nMembers who sign in have an account with their name and email address. One cookie keeps them signed in. Members may choose to add their age group, gender, profession, and town. These are optional, can be removed at any time, and appear in reports only as totals.\n\nYou can ask us to see, correct, or remove your details at any time.",
        showMembershipCard: false,
        link: { label: "Contact the club", href: "/contact" },
      },
      {
        slug: "terms",
        title: "Terms of use",
        intro: "This website shares information about the Rotary Club of Lipa Prime.",
        photo: photos.none,
        body: "Meeting details and activities can change. Please confirm with the club before you travel.\n\nThe Rotary name and logo belong to Rotary International. Please ask the club before you reuse our photos, since they show our members and neighbors.",
        showMembershipCard: false,
        link: { label: "Contact the club", href: "/contact" },
      },
      {
        slug: "accessibility",
        title: "Built for everyone to use",
        intro: "This website is designed to work with a keyboard, a screen reader, larger text, and reduced motion.",
        photo: photos.none,
        body: "If something is hard to read or use, tell us which page you were on and what happened, so we can fix it.",
        showMembershipCard: false,
        link: { label: "Report a problem", href: "/contact?about=website" },
      },
    ],
  },
};

export type Content = typeof defaults;
export type DocKey = keyof Content;
export type Photo = Content["ourClub"]["photo"];
export type Project = Content["projects"]["items"][number];
export type NewsItem = Content["news"]["items"][number];

/** The order and names used in the /admin content list. */
export const docs: { key: DocKey; name: string; about: string; path: string }[] = [
  { key: "settings", name: "Club details", about: "Name, email, meeting schedule, venue, social links, preview note", path: "/" },
  { key: "home", name: "Homepage", about: "Headline, photos, and every section", path: "/" },
  { key: "ourClub", name: "Our Club", about: "The club’s story and links", path: "/our-club" },
  { key: "officers", name: "Officers", about: "Names, roles, and photos", path: "/our-club/officers" },
  { key: "president", name: "President’s message", about: "Message, name, and photo", path: "/our-club/presidents-message" },
  { key: "rotaract", name: "Rotaract club", about: "UB Lipa Prime", path: "/our-club/rotaract" },
  { key: "projects", name: "Projects", about: "Add, edit, and reorder projects", path: "/service#projects" },
  { key: "service", name: "Service page", about: "Introduction and focus areas", path: "/service" },
  { key: "partners", name: "Partners", about: "Partner list and how to work with the club", path: "/service/partners" },
  { key: "volunteer", name: "Volunteer", about: "Ways to help", path: "/service/volunteer" },
  { key: "events", name: "Meetings & Events page", about: "Page text and Rotary’s monthly focus", path: "/events" },
  { key: "membership", name: "Membership", about: "Reasons and steps to join", path: "/membership" },
  { key: "guide", name: "New member guide", about: "First-year plan", path: "/membership/new-member-guide" },
  { key: "news", name: "News", about: "Stories and announcements", path: "/news" },
  { key: "contact", name: "Contact", about: "Contact page and the section above the footer", path: "/contact" },
  { key: "menus", name: "Menus", about: "Main menu and footer links", path: "/" },
  { key: "pages", name: "Extra pages", about: "Privacy, terms, and any new page you add", path: "/privacy" },
];
