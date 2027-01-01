export const areas = [
  { key: "content", name: "Website content" },
  { key: "calendar", name: "Calendar and minutes" },
  { key: "insights", name: "Insights" },
] as const;

export type Area = (typeof areas)[number]["key"];
export type Level = "none" | "view" | "edit";
export type Access = Record<Area, Level>;

export type User = {
  id: string;
  name: string;
  email: string;
  owner: boolean;
  access: Access;
  age_group: string;
  gender: string;
  profession: string;
  town: string;
};

/** Insights can only be read, so it has no "edit". */
export const levelsFor = (area: Area): Level[] => (area === "insights" ? ["none", "view"] : ["none", "view", "edit"]);
export const levelNames: Record<Level, string> = { none: "No access", view: "Can view", edit: "Can edit" };

export function can(user: User | null, area: Area, level: "view" | "edit" = "view") {
  if (!user) return false;
  if (user.owner) return true;
  return user.access[area] === "edit" || (level === "view" && user.access[area] === "view");
}

export const isStaff = (user: User | null) => areas.some((area) => can(user, area.key));

export const ageGroups = ["18 to 24", "25 to 34", "35 to 44", "45 to 54", "55 to 64", "65 and over"];
export const genders = ["Woman", "Man", "Another identity"];

/** Ready-made answers to "what should this person do?", so nobody has to work out three separate settings. */
export const roles: { key: string; name: string; about: string; access: Access }[] = [
  { key: "member", name: "Member", about: "Reads meeting minutes and updates their own details.", access: { content: "none", calendar: "none", insights: "none" } },
  { key: "calendar", name: "Calendar keeper", about: "Adds meetings, topics, agendas and minutes. Good for the club secretary.", access: { content: "none", calendar: "edit", insights: "none" } },
  { key: "editor", name: "Website editor", about: "Writes news and changes the pages.", access: { content: "edit", calendar: "none", insights: "none" } },
  { key: "helper", name: "Full helper", about: "Does all of the above and sees the visitor numbers.", access: { content: "edit", calendar: "edit", insights: "view" } },
];
export const roleOf = (owner: boolean, access: Access) => (owner ? "owner" : (roles.find((role) => areas.every(({ key }) => role.access[key] === access[key]))?.key ?? "custom"));
export const roleName = (owner: boolean, access: Access) => ({ owner: "Owner", custom: "Chosen access" })[roleOf(owner, access)] ?? roles.find((role) => role.key === roleOf(owner, access))!.name;
